"""Convert the 1917 survey traces to local metres before building the town."""

import json
import math
from pathlib import Path

from shapely import MultiPoint

from registration import ITM, project
from terrain import local_metres

ROOT = Path(__file__).resolve().parents[1]
INFERRED_FALLOW = [
    [(-218, 863), (-120, 816), (-47, 919), (-166, 966)],
    [(-120, 816), (-14, 793), (64, 905), (-47, 919)],
    [(-14, 793), (94, 795), (144, 877), (64, 905)],
    [(161, 675), (250, 701), (287, 669), (193, 629)],
    [(250, 701), (358, 747), (423, 681), (287, 669)],
    [(358, 747), (514, 818), (557, 710), (423, 681)],
]


def survey_point(u, v):
    return [round(value, 2) for value in local_metres(*project(u, v))]


def trace(feature):
    return {**feature, "points": [survey_point(*p) for p in feature["points"]]}


def preservation_points():
    """Modern location hints only. Even a valid 1900-1918 range extends past spring 1917."""
    records = json.loads((ROOT / "data/preservation.geojson").read_text("utf8"))
    points = []
    for record in records["features"]:
        date = record["properties"]["raw_date"].partition(" ")[0]
        if date not in ("1900-1908", "1900-1918"):
            continue
        east, north = ITM.transform(*record["geometry"]["coordinates"])
        points.append(local_metres(east, north))
    return MultiPoint(points)


def outlying_buildings(area):
    for kind, entries in [("station", [area["station"]]), ("waterTower", [area["waterTower"]]),
                          ("shed", area["sheds"]), ("airfield", area["hangars"])]:
        for i, (u, v, w, d, degrees) in enumerate(entries):
            a = math.radians(degrees)
            x, z = survey_point(u, v)
            end_x, end_z = survey_point(u + 30*math.cos(a), v + 30*math.sin(a))
            bearing = math.atan2(end_z - z, end_x - x)
            model = kind
            if kind == "airfield":
                model = "hangar" if w >= 30 else "shed"
            if kind == "station":
                bearing += math.pi
            yield dict(id=f"{kind}-{i}", kind=model, at=[x, z], width=w, depth=d, bearing=round(bearing, 5))


def survey_1917(town, area):
    return dict(
        roads=[trace(r) for r in town["roads"] + area["roads"]],
        plots=[trace(p) for p in town["plots"]],
        buildings=list(outlying_buildings(area)),
        tracks={key: [survey_point(*p) for p in pts] for key, pts in area["tracks"].items()},
        crossings=[{**c, "at": survey_point(*c["at"])} for c in area["crossings"]],
        channels=[[[*survey_point(u, v), w] for u, v, w in line] for line in area["channels"]],
        wells=[survey_point(*p) for p in area["wells"]],
        cultivation=[[survey_point(*p) for p in field] for field in area["cultivation"]],
    )
