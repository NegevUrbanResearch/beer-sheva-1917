import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from pyproj import Transformer

EXTENT = 2048
DATUM = 260
ORIGIN = (180200, 572400)
SUN = (-145, 135, 160)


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


def shadow_volumes(building):
    form = building.get("inferredForm")
    if form == "courtyard":
        for part in building["court"]["parts"]:
            u, v = part["u"], part["v"]
            w, d = part["width"] / 2, part["depth"] / 2
            yield u-w, v-d, u+w, v+d, 2.25 if part["kind"] == "wall" else 4
    else:
        w, d = building["width"] / 2, building["depth"] / 2
        heights = {"station": 8, "waterTower": 10, "mosque": 7, "residence": 8, "gabled": 8,
                   "palace": 12, "ruin": 1, "twoStorey": 7.6, "institution": 5.1, "tiled": 5}
        yield -w, -d, w, d, heights.get(form or building["kind"], 4)


def generate_terrain(tile, world, output):
    half = np.r_[np.arange(0, EXTENT, 8), np.arange(EXTENT, 8193, 48)]
    axis = np.r_[-half[:0:-1], half]
    x, z = np.meshgrid(axis, axis)
    ground = regional_ground(tile, x, z)
    mask = channel_mask(world["channels"], x, z)
    ground -= mask * 4.8
    np.rint(ground * 100).astype("<i2").tofile(output / "ground.bin")
    world.update(axis=axis.tolist(), datum=DATUM, origin=ORIGIN, extent=EXTENT, sun=SUN)

    def pixel(p):
        return round(p[0] + EXTENT), round(p[1] + EXTENT)

    surface = Image.new("L", (EXTENT * 2,) * 2)
    draw = ImageDraw.Draw(surface)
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
            beds.ellipse((x0-15, z0-15, x0+15, z0+15), outline=0, width=2)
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
    Image.merge("RGBA", (surface.filter(ImageFilter.GaussianBlur(.8)), wash,
                        grove.filter(ImageFilter.GaussianBlur(.55)), shade)).save(output / "surface.png")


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
