import hashlib
import json
import math
import random
from pathlib import Path

from shapely import LineString, MultiPoint, Point, Polygon, affinity, box, union_all

from registration import ITM, project
from terrain import ORIGIN, generate_terrain

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public"


def local(u, v):
    e, n = project(u, v)
    return [round(e - ORIGIN[0], 2), round(ORIGIN[1] - n, 2)]


def read_layer(name):
    return json.loads((ROOT / f"data/{name}.json").read_text("utf8"))


def trace(feature):
    return {**feature, "points": [local(*p) for p in feature["points"]]}


def angle(a, b):
    return math.atan2(b[1] - a[1], b[0] - a[0])


def structure(identifier, kind, at, width, depth, bearing):
    return dict(id=identifier, kind=kind, at=[round(p, 2) for p in at],
                width=round(width, 2), depth=round(depth, 2), bearing=round(bearing, 5))


def preservation_points():
    """Modern location hints only. Even a valid 1900-1918 range extends past spring 1917."""
    records = json.loads((ROOT / "data/preservation.geojson").read_text("utf8"))
    points = []
    for record in records["features"]:
        date = record["properties"]["raw_date"].partition(" ")[0]
        if date not in ("1900-1908", "1900-1918"):
            continue
        east, north = ITM.transform(*record["geometry"]["coordinates"])
        points.append((east - ORIGIN[0], ORIGIN[1] - north))
    return MultiPoint(points)


def footprint(b):
    x, z = b["at"]
    w, d = b["width"] / 2, b["depth"] / 2
    return affinity.rotate(box(x-w, z-d, x+w, z+d), b["bearing"], use_radians=True)


def courtyard(width, depth):
    wing = round(min(4.4, .23 * width), 2)
    rear = round(min(5.8, .34 * depth), 2)
    yard, gate = round(width - 2 * wing, 2), 2.8
    panel = round((yard - gate) / 2, 3)
    front = round(depth / 2 - .24, 3)
    parts = [dict(kind="rear", u=0, v=round((rear - depth) / 2, 3), width=yard, depth=rear)]
    for sign in (-1, 1):
        parts.append(dict(kind="wing", u=round(sign * (width - wing) / 2, 3), v=0, width=wing, depth=depth))
        parts.append(dict(kind="wall", u=round(sign * (panel + gate) / 2, 4), v=front, width=panel, depth=.48))
    return dict(gate=gate, front=front, parts=parts)


def infer_house(form, buildings, references):
    candidates = [b for b in buildings if b["width"] >= 9 and b["depth"] >= 6]
    wing = max(candidates, key=lambda b: (references.intersects(footprint(b)), b["width"] * b["depth"]))
    wing["inferredForm"] = form
    if form == "courtyard":
        wing["court"] = courtyard(wing["width"], wing["depth"])


def outline(plot, roads):
    points = plot["points"]
    shape = Polygon(points)
    if not shape.is_valid:
        raise ValueError(plot["id"])
    a = angle(*points[:2])
    center = shape.centroid.coords[0]
    flat = affinity.rotate(shape, -a, origin=center, use_radians=True)
    if flat.exterior.coords[0][1] < center[1]:
        a += math.pi
    sin, cos = math.sin(a), math.cos(a)
    x0, y0, x1, y1 = flat.bounds
    w, d = x1 - x0, y1 - y0
    kind = plot["kind"]
    if kind in ("mosque", "residence", "palace", "gabled"):
        yield structure(plot["id"], kind, center, w, d, a)
        return

    space = affinity.rotate(shape.difference(roads), -a, origin=center, use_radians=True)
    rng = random.Random(plot["id"])
    grouped = kind in ("block", "shop", "hospital") and min(w, d) > 17
    for edge in range(4 if grouped else 1):
        if edge == 3 and rng.random() < .55:
            continue
        side = affinity.rotate(space, -edge * 90, origin=center)
        if side.is_empty:
            continue
        left, back, right, front = side.bounds
        length = right - left
        count = max(1, round(length / rng.uniform(11, 18))) if grouped else 1
        for i in range(count):
            if grouped and edge and count > 1 and rng.random() < .19:
                continue
            width = length / count - .35
            depth = front - back - .35
            if grouped:
                depth = min(depth * .48, rng.uniform(6.5, 10))
            x = left + (i + .5) * length / count
            y = front - depth / 2 - .15
            part = box(x-width/2, y-depth/2, x+width/2, y+depth/2)
            clipped = part.intersection(side)
            if clipped.area < 12 or clipped.geom_type != "Polygon":
                continue
            x, y = clipped.centroid.coords[0]
            left_x, back_y, right_x, front_y = clipped.bounds
            width, depth = right_x - left_x, front_y - back_y
            while min(width, depth) > 2.8:
                rect = box(x-width/2, y-depth/2, x+width/2, y+depth/2)
                if side.buffer(.02).covers(rect):
                    break
                width *= .94
                depth *= .94
            else:
                continue
            foot = affinity.rotate(rect, edge * 90, origin=center)
            space = space.difference(foot.buffer(.12))
            dx, dy = foot.centroid.x - center[0], foot.centroid.y - center[1]
            at = (center[0] + dx*cos - dy*sin, center[1] + dx*sin + dy*cos)
            building = structure(f"{plot['id']}.{edge}.{i}", kind, at, width, depth, a + edge*math.pi/2)
            if edge == 0 and width >= 9:
                if kind == "hospital":
                    building["inferredForm"] = "institution"
                elif kind == "shop" and plot.get("inferredForm") == "shopfront":
                    building.update(inferredForm="shopfront", arched=plot["arched"])
            yield building


def routes(area, town):
    paths = [trace(r) for r in town["roads"] + area["roads"]]
    tracks = {key: [local(*p) for p in pts] for key, pts in area["tracks"].items()}
    main = LineString(tracks["main"])
    crossings = []
    for cross in area["crossings"]:
        offset = main.project(Point(local(*cross["at"])))
        crossings.append({**cross, "at": list(main.interpolate(offset).coords[0]), "offset": offset})
    return dict(roads=paths, tracks=tracks, crossings=crossings,
                channels=[[[*local(u, v), w] for u, v, w in line] for line in area["channels"]],
                wells=[local(*p) for p in area["wells"]])


def compile_world():
    area, town = read_layer("approaches"), read_layer("town")
    world = routes(area, town)
    roads = union_all([LineString(r["points"]).buffer(r["width"] / 2) for r in world["roads"]])
    buildings, gardens = [], []
    references = preservation_points()
    plots = [trace(feature) for feature in town["plots"]]
    gable = next(p for p in plots if p["kind"] == "gabled")
    reserved = roads.union(Polygon(gable["points"]).buffer(.5))
    for plot in plots:
        if plot["kind"] in ("garden", "orchard"):
            gardens.append(plot)
        else:
            volumes = list(outline(plot, reserved))
            if plot["kind"] in ("house", "block") and "inferredForm" in plot:
                infer_house(plot["inferredForm"], volumes, references)
            buildings.extend(volumes)
    for kind, entries in [("station", [area["station"]]), ("waterTower", [area["waterTower"]]),
                          ("shed", area["sheds"]),
                          ("airfield", area["hangars"])]:
        for i, (u, v, w, d, degrees) in enumerate(entries):
            a = math.radians(degrees)
            at = local(u, v)
            b = angle(at, local(u+30*math.cos(a), v+30*math.sin(a)))
            model = kind
            if kind == "airfield":
                model = "hangar" if w >= 30 else "shed"
            if kind == "station":
                b += math.pi
            buildings.append(structure(f"{kind}-{i}", model, at, w, d, b))
    world.update(buildings=buildings, gardens=gardens,
                 inferredTrees=read_layer("planting")["trees"],
                 cultivation=[[local(*p) for p in field] for field in area["cultivation"]])
    return world


if __name__ == "__main__":
    world = compile_world()
    OUTPUT.mkdir(exist_ok=True)
    tif = ROOT / "archives/Copernicus_DSM_COG_10_N31_00_E034_00_DEM.tif"
    if hashlib.sha256(tif.read_bytes()).hexdigest() not in (ROOT / "data/manifest.tsv").read_text():
        raise ValueError("Unrecognized elevation tile")
    generate_terrain(tif, world, OUTPUT)
    (OUTPUT / "world.json").write_text(json.dumps(world, separators=(",", ":")) + "\n", "utf8")
    print(f"{len(world['buildings'])} volumes, {len(world['roads'])} roads, {len(world['wells'])} wells")
