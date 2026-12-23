import argparse
import hashlib
import json
import math
import random
from pathlib import Path

from shapely import LineString, MultiPoint, Point, Polygon, affinity, box, union_all

from mandate_plan import register
from survey_1917 import INFERRED_FALLOW, preservation_points, survey_1917
from terrain import generate_terrain

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public"


def read_layer(name):
    return json.loads((ROOT / f"data/{name}.json").read_text("utf8"))


def angle(a, b):
    return math.atan2(b[1] - a[1], b[0] - a[0])


def structure(identifier, kind, at, width, depth, bearing):
    return dict(id=identifier, kind=kind, at=[round(p, 2) for p in at],
                width=round(width, 2), depth=round(depth, 2), bearing=round(bearing, 5))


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


def compile_world(era, config, source, cameras, references=None):
    """All positions are [east - origin east, origin north - north] in metres."""
    world = dict(source, era=era, config=config,
                 cameras=[c for c in cameras if c["public"] and c["era"] == era])
    if source["crossings"]:
        main = LineString(source["tracks"]["main"])
        world["crossings"] = []
        for cross in source["crossings"]:
            offset = main.project(Point(cross["at"]))
            world["crossings"].append({**cross, "at": list(main.interpolate(offset).coords[0]), "offset": offset})

    plots = world.pop("plots", [])
    roads = union_all([LineString(r["points"]).buffer(r["width"] / 2) for r in world["roads"]])
    for plot in plots:
        if plot["kind"] == "gabled":
            roads = roads.union(Polygon(plot["points"]).buffer(.5))
    buildings, gardens = [], list(source.get("gardens", []))
    if references is None:
        references = MultiPoint()
    for plot in plots:
        if plot["kind"] in ("garden", "orchard"):
            gardens.append(plot)
        else:
            volumes = list(outline(plot, roads))
            if plot["kind"] in ("house", "block") and "inferredForm" in plot:
                infer_house(plot["inferredForm"], volumes, references)
            buildings.extend(volumes)
    world.update(buildings=buildings + source["buildings"], gardens=gardens)
    return world


def spring_1917():
    source = survey_1917(read_layer("town"), read_layer("approaches"))
    source["inferredTrees"] = read_layer("planting")["trees"]
    config = read_layer("eras/1917")
    config["scenery"]["annex"] = read_layer("annex")
    return compile_world("1917", config, source, read_layer("cameras"), preservation_points())


def khan(width, depth):
    gate = 3.6
    front = depth / 2 - .3
    bay = (width - gate - .8) / 2
    parts = [dict(kind="boundary", u=0, v=.3-depth/2, width=width, depth=.6)]
    for side in (-1, 1):
        parts.append(dict(kind="boundary", u=side*(width/2-.3), v=-2.7, width=.6, depth=depth-6.6))
        parts.append(dict(kind="shop", u=side*(width-bay)/2, v=depth/2-3, width=bay, depth=6))
    for u in (-2.5, 2.5):
        for v in range(-11, 7, 4):
            parts.append(dict(kind="post", u=u, v=v, width=.23, depth=.23))
    return dict(gate=gate, front=front, parts=parts, canopy=dict(width=5.8, depth=18, v=-3))


def add_plots(world, blocks, local, bearing, prefix):
    atlas = world["config"]["atlas"]
    for cell, plots in blocks.items():
        for i, (form, x, y, width, depth, turn, facade) in enumerate(plots):
            kind = "shop" if form == "shopfront" else "house"
            building = structure(f"{prefix}-{cell}-{i}", kind, local(x, y), width, depth,
                                 bearing + turn * math.pi / 2)
            building["inferredFacade"] = facade
            if form in ("courtyard", "khan"):
                layout = khan if form == "khan" else courtyard
                building.update(inferredForm="courtyard", court=layout(width, depth))
                if form == "khan":
                    atlas["labels"]["landmarks"][building["id"]] = dict(name="Khan", reach=75)
                    atlas["labels"]["buildings"][building["id"]] = dict(name="Market khan", radius=45)
            elif form == "shopfront":
                building.update(inferredForm=form, arched=facade == "round")
            elif form != "house":
                building["inferredForm"] = form
            world["buildings"].append(building)


def mandate_1930():
    world = spring_1917()
    changes = read_layer("eras/1930")
    world["era"] = "1930"
    world["cameras"] = [c for c in read_layer("cameras") if c["public"] and c["era"] == "1930"]
    config = world["config"]
    del config["train"]
    config["gardenBirds"] = changes["gardenBirds"]
    config["marketVoices"] = changes["marketVoices"]
    config["railway"]["lifted"] = True
    config["models"]["fountain"] = "allenby.glb"
    del config["models"]["gardener"], config["models"]["cloth"]
    scenery = config["scenery"]
    for key in ("carriage", "donkey", "clothShop", "railwayHouse"):
        del scenery[key]
    del scenery["garden"]["gardener"]
    scenery.update(changes["scenery"], ottomanFlag=False)
    for row in scenery["treeRows"]:
        row["height"] += 1.6
    scenery["treeRows"].extend(changes["treeRows"])
    atlas = config["atlas"]
    atlas["garden"].update(changes["garden"])
    atlas["places"] = changes["places"]
    atlas["labels"].update(garden="Allenby Garden", crossings="Former railway crossing")
    atlas["labels"]["buildings"]["station"]["name"] = "Former station"
    del atlas["labels"]["buildings"]["hangar"]
    world["buildings"] = [b for b in world["buildings"] if b["kind"] not in ("hangar", "shed", "ruin")
                          or b["id"] in changes["warehouses"]]
    roads = world["roads"]
    matrix, _, _ = register(roads, 1930)

    def local(x, y):
        return (matrix @ [x, y, 1]).round(2).tolist()

    bearing = math.atan2(matrix[1, 0], matrix[0, 0])
    add_plots(world, changes["planBlocks"], local, bearing, "mandate")
    roads[:] = [r for r in roads if r["id"] != "aerodrome"]
    for road in roads:
        if road["id"] == "cross-town":
            road["points"][0] = local(706, 337)
        if road["id"] == "railside":
            road["points"] = road["points"][:4]
        if road["id"] == "cemetery-road":
            road["points"] = [local(*p) for p in changes["cemeteryRoad"]]
    roads.extend(dict(id=name, width=width, points=[local(*p) for p in points])
                 for name, width, points in changes["roads"])
    roads.append(dict(id="yard-access", width=6, points=changes["inferredYardAccess"]))
    world["inferredTrees"].extend(changes["trees"])
    return world


def mandate_1948():
    world = mandate_1930()
    changes = read_layer("eras/1948")
    world["era"] = "1948"
    world["cameras"] = [c for c in read_layer("cameras") if c["public"] and c["era"] == "1948"]
    config = world["config"]
    config.update(tegart=changes["tegart"], marketVoices=changes["marketVoices"])
    del config["models"]["fountain"]
    scenery = config["scenery"]
    del scenery["gardenHouse"]
    activity = changes["scenery"]
    scenery["outfits"].update(activity["outfits"])
    scenery["lorry"].update(activity["lorry"])
    for key in ("groups", "square", "saloon"):
        scenery[key] = activity[key]
    scenery["treeRows"] = [row for row in scenery["treeRows"] if row["road"] != "market-road"]
    scenery["treeRows"].extend(changes["marketTreeRows"])
    atlas = config["atlas"]
    atlas.update(garden=changes["garden"], places=changes["places"])
    atlas["labels"]["garden"] = "Memorial garden"
    del atlas["labels"]["landmarks"]["government-palace"], atlas["labels"]["buildings"]["palace"]
    config["ground"]["town"] = [-800, -200, 1120]
    world["buildings"] = [b for b in world["buildings"] if b["id"] not in changes["remove"]]
    world["gardens"] = [g for g in world["gardens"] if g["kind"] == "garden"]
    garden = Polygon(world["gardens"][0]["points"])
    world["inferredTrees"] = [t for t in world["inferredTrees"] if not garden.contains(Point(t[1:3]))]
    world["inferredTrees"].extend(changes["trees"])
    world["cultivation"] = changes["cultivation"]
    world["roads"].extend(dict(id=name, width=width, points=points)
                          for name, width, points in changes["roads"])
    for road in world["roads"]:
        road.update(changes["roadChanges"].get(road["id"], {}))
    add_plots(world, changes["inferredBlocks"], lambda x, z: [x, z], changes["bearing"], "late")
    return world


def write_bundle(world, tile, output, *, fallow=()):
    folder = output / "eras" / world["era"]
    folder.mkdir(parents=True, exist_ok=True)
    generate_terrain(tile, world, folder, fallow)
    (folder / "world.json").write_text(json.dumps(world, separators=(",", ":")) + "\n", "utf8")


if __name__ == "__main__":
    tif = ROOT / "archives/Copernicus_DSM_COG_10_N31_00_E034_00_DEM.tif"
    if hashlib.sha256(tif.read_bytes()).hexdigest() not in (ROOT / "data/manifest.tsv").read_text():
        raise ValueError("Unrecognized elevation tile")
    builders = {"1917": spring_1917, "1930": mandate_1930, "1948": mandate_1948}
    parser = argparse.ArgumentParser()
    parser.add_argument("--era", choices=builders, help="Write only this era's bundle")
    era = parser.parse_args().era
    for build in ([builders[era]] if era else builders.values()):
        world = build()
        write_bundle(world, tif, OUTPUT, fallow=INFERRED_FALLOW)
        print(world["era"], len(world["buildings"]), "volumes,", len(world["roads"]), "roads")
