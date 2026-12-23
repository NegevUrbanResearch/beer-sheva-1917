import hashlib
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from pyproj import Transformer

EXTENT = 2048
DATUM = 260
ORIGIN = (180200, 572400)
SUN = (-145, 135, 160)


def local_metres(east, north):
    """Convert ITM (EPSG:2039) to the scene's east-positive X and south-positive Z."""
    return east - ORIGIN[0], ORIGIN[1] - north


def interpolate(a, x, y):
    i, j = np.floor(x).astype(int), np.floor(y).astype(int)
    dx, dy = x - i, y - j
    return ((1 - dx) * a[j, i] + dx * a[j, i + 1]) * (1 - dy) + (
        (1 - dx) * a[j + 1, i] + dx * a[j + 1, i + 1]) * dy


def regional_ground(path, x, z):
    lon, lat = Transformer.from_crs(2039, 4326, always_xy=True).transform(ORIGIN[0] + x, ORIGIN[1] - z)
    with Image.open(path) as tile:
        dx, dy, _ = tile.tag_v2[33550]
        _, _, _, west, north, _ = tile.tag_v2[33922]
        u, v = (lon - west) / dx, (north - lat) / dy
        left, top = int(u.min()) - 10, int(v.min()) - 10
        raw = np.array(tile.crop((left, top, int(u.max()) + 11, int(v.max()) + 11)))
    windows = np.lib.stride_tricks.sliding_window_view(raw, (5, 5))
    low = np.partition(windows.reshape(*windows.shape[:2], 25), 5, axis=2)[:, :, 5]
    for _ in range(3):
        low = np.lib.stride_tricks.sliding_window_view(low, (3, 3)).mean(axis=(-2, -1))
    return interpolate(low, u - left - 5, v - top - 5) - DATUM


def channel_mask(channels, x, z):
    mask = np.zeros_like(x, dtype=float)
    for line in channels:
        for (a, b, w), (c, d, h) in zip(line, line[1:]):
            r = max(w, h)
            iz, ix = np.where((x >= min(a, c) - r) & (x <= max(a, c) + r)
                              & (z >= min(b, d) - r) & (z <= max(b, d) + r))
            u, v = x[iz, ix] - a, z[iz, ix] - b
            t = np.clip((u * (c-a) + v * (d-b)) / ((c-a)**2 + (d-b)**2), 0, 1)
            radius = np.hypot(u - t * (c-a), v - t * (d-b)) / (w + (h-w) * t)
            mask[iz, ix] = np.maximum(mask[iz, ix], np.clip((.61 - radius) * 5, 0, 1))
    return mask


def runoff(elevation, slope, rng):
    dz, dx = np.gradient(elevation)
    speed = np.maximum(np.hypot(dx, dz), 1e-6)
    dx /= speed
    dz /= speed
    flow = np.zeros_like(elevation)
    z, x = np.nonzero((slope > .03) & (rng.random(slope.shape) < .15))
    u, v = x.astype(np.float32), z.astype(np.float32)
    for _ in range(28):
        u -= dx[z, x]
        v -= dz[z, x]
        i = np.rint(u).astype(int).clip(0, flow.shape[1]-1)
        j = np.rint(v).astype(int).clip(0, flow.shape[0]-1)
        downhill = elevation[j, i] < elevation[z, x]
        x, z, u, v = i[downhill], j[downhill], u[downhill], v[downhill]
        np.add.at(flow, (z, x), 1)
    return cv2.GaussianBlur(np.clip((flow-3)/12, 0, 1), (0, 0), .7)


def dry_braids(channels, rng):
    bed = np.zeros((EXTENT, EXTENT), np.float32)
    for channel in channels:
        x, z, widths = np.array(channel).T
        distance = np.r_[0, np.cumsum(np.hypot(np.diff(x), np.diff(z)))]
        along = np.arange(0, distance[-1], 2)
        center = np.column_stack([np.interp(along, distance, a) for a in (x, z)])
        width = np.interp(along, distance, widths)
        normal = np.gradient(center, axis=0)[:, ::-1] * [-.5, .5]

        def meander():
            offsets = rng.normal(0, .13, (1, len(along)//46 + 1))
            return cv2.resize(offsets, (len(along), 1), interpolation=cv2.INTER_CUBIC).ravel()

        for offset, radius in [(-.15, .017), (.04, .039), (.16, .024)]:
            path = center + normal * ((offset + meander()) * width)[:, None]
            spread = normal * (np.maximum(.004, radius + .18*meander()) * width)[:, None]
            polygon = np.vstack([path + spread, (path - spread)[::-1]])
            cv2.fillPoly(bed, [np.rint((polygon + EXTENT - 1)/2).astype(np.int32)], 1.)
    return .65*cv2.GaussianBlur(bed, (0, 0), .9) + .35*cv2.GaussianBlur(bed, (0, 0), 3.)


def inferred_fallow(plots):
    fields = np.zeros((EXTENT, EXTENT), np.float32)
    for i, plot in enumerate(plots):
        p = (np.array(plot, np.int32) + EXTENT) // 2
        cv2.fillPoly(fields, [p], -.17 if i % 2 else -.25)
        cv2.polylines(fields, [p], True, .12, 1)
    return cv2.GaussianBlur(fields, (0, 0), .6)


def landforms(ground, channels, surface, fallow):
    rng = np.random.default_rng(1917)

    def noise(metres):
        n = EXTENT*2 // metres
        samples = rng.standard_normal((n, n), dtype=np.float32)
        return cv2.resize(samples, (EXTENT, EXTENT), interpolation=cv2.INTER_CUBIC)

    z, x = np.indices((EXTENT, EXTENT), dtype=np.float32)
    u, v = (axis + 1.5*noise(35) + .6*noise(12) for axis in (x, z))
    dem = cv2.remap(ground.astype(np.float32), (u+.5)/4, (v+.5)/4,
                    cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    dem = cv2.GaussianBlur(dem, (0, 0), 1.35)
    slope = np.hypot(*np.gradient(dem, 2))
    curvature = dem - cv2.GaussianBlur(dem, (0, 0), 5.)
    clods = cv2.remap(noise(7), u, v, cv2.INTER_LINEAR)
    patches = cv2.remap(noise(42), u, v, cv2.INTER_LINEAR)
    exposure = np.clip((slope-.033)*5.2, 0, 1) * (.75+.16*clods+.16*patches)
    rills = runoff(dem + .13*noise(16) + .04*clods, slope, rng)
    bed = cv2.remap(dry_braids(channels, rng), u, v, cv2.INTER_LINEAR)
    masks = surface.convert("RGB").resize((EXTENT, EXTENT))
    road, wash, garden = np.moveaxis(np.asarray(masks, np.float32), -1, 0) / 255
    open_ground = 1 - np.maximum(road, garden)
    rills *= (.78 + .19*clods) * (1 - .65*wash)
    drainage = np.maximum(rills, bed*wash*(.58+.25*patches+.15*clods+.13*noise(14)))
    fields = inferred_fallow(fallow) * (1 - wash) * (.93 + .09*clods)
    tone = .07*noise(167) + .05*patches + .035*clods + fields
    tone += .19*np.tanh(2*curvature) - .17*drainage
    rgb = np.stack([exposure, drainage, tone], axis=2) * open_ground[:, :, None]
    rgb[:, :, 2] += .5
    return Image.fromarray(np.uint8(np.clip(np.rint(rgb*64)*4, 0, 255)))


def shadow_volumes(building):
    form = building.get("inferredForm")
    if form == "courtyard":
        for part in building["court"]["parts"]:
            u, v = part["u"], part["v"]
            w, d = part["width"] / 2, part["depth"] / 2
            yield u-w, v-d, u+w, v+d, 2.25 if part["kind"] in ("wall", "boundary") else 4
        if canopy := building["court"].get("canopy"):
            w, d = canopy["width"] / 2, canopy["depth"] / 2
            yield -w, canopy["v"]-d, w, canopy["v"]+d, 3.4
    else:
        w, d = building["width"] / 2, building["depth"] / 2
        heights = {"station": 8, "waterTower": 10, "mosque": 7, "residence": 8, "gabled": 8,
                   "palace": 12, "ruin": 1, "twoStorey": 7.6, "institution": 5.1, "tiled": 5}
        yield -w, -d, w, d, heights.get(form or building["kind"], 4)


def grade_goods_yard(buildings, x, z, ground):
    sheds = [b for b in buildings if b["kind"] == "shed"]
    center = np.mean([b["at"] for b in sheds], axis=0)
    bearing = sheds[0]["bearing"]
    c, s = np.cos(bearing), np.sin(bearing)
    u, v = x - center[0], z - center[1]
    along, across = u*c + v*s, v*c - u*s
    edge = np.maximum(abs(along) - 36, abs(across) - 14)
    level = ground[edge < 0].mean() + .16 - .006*along - .004*across
    ground += (level - ground) * np.clip(1 - edge/10, 0, 1)
    apron = np.array([[-39, -8], [-32, -15], [-6, -16], [29, -15], [37, -9],
                      [36, 8], [28, 13], [-12, 13], [-39, 10]])
    return apron @ [[c, s], [-s, c]] + center


def generate_terrain(tile, world, output, fallow):
    half = np.r_[np.arange(0, EXTENT, 8), np.arange(EXTENT, 8193, 48)]
    axis = np.r_[-half[:0:-1], half]
    x, z = np.meshgrid(axis, axis)
    ground = regional_ground(tile, x, z)
    mask = channel_mask(world["channels"], x, z)
    ground -= mask * 4.8
    yard = grade_goods_yard(world["buildings"], x, z, ground) if world["config"]["railway"].get("lifted") else None
    np.rint(ground * 100).astype("<i2").tofile(output / "ground.bin")
    world.update(axis=axis.tolist(), datum=DATUM, origin=ORIGIN, extent=EXTENT, sun=SUN)

    def pixel(p):
        return round(p[0] + EXTENT), round(p[1] + EXTENT)

    surface = Image.new("L", (EXTENT * 2,) * 2)
    draw = ImageDraw.Draw(surface)
    if yard is not None:
        draw.polygon([pixel(p) for p in yard], fill=153)
    for line in world["roads"]:
        pts = [pixel(p) for p in line["points"]]
        draw.line(pts, fill=255, width=round(line["width"]), joint="curve")
        if line["width"] >= 6:
            for a, b in zip(line["points"], line["points"][1:]):
                dx, dz = np.subtract(b, a)
                normal = np.array([-dz, dx]) / np.hypot(dx, dz)
                for offset in (-.8, .8):
                    draw.line([pixel(a+normal*offset), pixel(b+normal*offset)], fill=182, width=1)
    grove = Image.new("L", surface.size)
    for plot in world["gardens"]:
        ImageDraw.Draw(grove).polygon([pixel(p) for p in plot["points"]], fill=255)
        if plot["kind"] == "garden":
            corners = np.array(plot["points"])
            x0, z0 = pixel(corners.mean(axis=0))
            beds = ImageDraw.Draw(grove)
            ring = 5 if "tegart" in world["config"] else 15
            beds.ellipse((x0-ring, z0-ring, x0+ring, z0+ring), outline=0, width=2)
            for i in range(2):
                beds.line([pixel((corners[j]+corners[(j+1)%4])/2) for j in (i, i+2)], fill=0, width=3)
    beds = ImageDraw.Draw(grove)
    for field in world["cultivation"]:
        a, b, c, d = np.array(field)
        beds.polygon([pixel(p) for p in field], fill=203)
        for t in np.arange(.025, 1, .05):
            beds.line([pixel(a+t*(b-a)), pixel(d+t*(c-d))], fill=140, width=1)
        for t in (1/3, 2/3):
            beds.line([pixel(a+t*(d-a)), pixel(b+t*(c-b))], fill=0, width=3)
        beds.line([pixel((a+b)/2), pixel((c+d)/2)], fill=0, width=3)
    center = len(axis) // 2
    radius = EXTENT // 8
    area = slice(center - radius, center + radius + 1)
    wash = Image.fromarray(np.uint8(mask[area, area] * 255))
    wash = wash.resize((2 * EXTENT + 8,) * 2, Image.Resampling.BILINEAR).crop((4, 4, 4100, 4100))
    shade = Image.new("L", surface.size, 255)
    shadow = ImageDraw.Draw(shade)
    offset = -np.array([SUN[0], SUN[2]]) / SUN[1]
    for building in world["buildings"]:
        a = building["bearing"]
        basis = np.array([[np.cos(a), np.sin(a)], [-np.sin(a), np.cos(a)]])
        for u, v, right, front, height in shadow_volumes(building):
            corners = np.array([[u, v], [right, v], [right, front], [u, front]]) @ basis + building["at"]
            for t in np.arange(0, height, .75):
                shadow.polygon([pixel(p + t * offset) for p in corners], fill=118)
    shade = shade.filter(ImageFilter.GaussianBlur(1.35))
    cover = Image.merge("RGBA", (surface.filter(ImageFilter.GaussianBlur(.8)), wash,
                                 grove.filter(ImageFilter.GaussianBlur(.55)), shade))
    cover.save(output / "surface.png")
    landforms(ground[area, area], world["channels"], cover, fallow).save(output / "landforms.png")


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    tile = root / "archives/Copernicus_DSM_COG_10_N31_00_E034_00_DEM.tif"
    if hashlib.sha256(tile.read_bytes()).hexdigest() not in (root / "data/manifest.tsv").read_text():
        raise ValueError("Unrecognized elevation tile")
    inner, outer = 8000, 19200
    distance = np.arange(inner, outer + 1, 200)[:, None]
    theta = np.linspace(0, 2 * np.pi, 513)
    x, z = distance * np.cos(theta), -distance * np.sin(theta)
    curvature = distance**2 / (2 * 6371000)
    h = regional_ground(tile, x, z) - curvature
    horizon = dict(inner=inner, outer=outer, heights=np.rint(h).astype(int).tolist())
    (root / "data/horizon.json").write_text(json.dumps(horizon, separators=(",", ":")) + "\n")
