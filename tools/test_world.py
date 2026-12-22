import json
import math
import unittest
from pathlib import Path

import numpy as np
from shapely import LineString, Point, Polygon, affinity, box, union_all

from generate import compile_world, spring_1917
from registration import DATA, project, target
from survey_1917 import preservation_points
from terrain import ORIGIN, local_metres

ROOT = Path(__file__).resolve().parents[1]


class WorldTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.world = json.loads((ROOT / "public/eras/1917/world.json").read_text("utf8"))

    def test_generated_features_match_sources(self):
        for key, value in spring_1917().items():
            self.assertEqual(self.world[key], value, key)

    def test_local_metres_and_camera_scope(self):
        east, north = ORIGIN
        start = list(local_metres(east + 13.25, north + 2))
        end = list(local_metres(east + 13.25, north - 17))
        source = dict(roads=[dict(id="lane", points=[start, end], width=4)], buildings=[], crossings=[])
        cameras = [{"era": "1917", "public": True}, {"era": "local", "public": False},
                   {"era": "local", "public": True}]
        other = compile_world("local", {}, source, cameras)
        self.assertEqual(other["roads"][0]["points"], [[13.25, -2], [13.25, 17]])
        self.assertEqual(other["cameras"], [cameras[2]])
        self.assertEqual(self.world["era"], "1917")
        self.assertEqual(len(self.world["cameras"]), 16)
        self.assertTrue(all(c["era"] == "1917" and c["public"] for c in self.world["cameras"]))

    def test_holdouts(self):
        for point in DATA["west_checks"] + DATA["east_checks"]:
            estimate = complex(*project(*point["pixel"]))
            self.assertLess(abs(estimate - target(point)), 12, point["name"])

    def test_station_and_civic_quarter(self):
        buildings = self.world["buildings"]
        for kind in ["mosque", "residence", "station"]:
            self.assertEqual(sum(b["kind"] == kind for b in buildings), 1)
        civic = next(b for b in buildings if b["kind"] == "mosque")
        station = next(b for b in buildings if b["kind"] == "station")
        distance = Point(station["at"]).distance(Point(civic["at"]))
        self.assertTrue(490 < distance < 560, distance)
        self.assertLess(Point(station["at"]).distance(LineString(self.world["tracks"]["main"])), 35)

    def test_routes(self):
        main = LineString(self.world["tracks"]["main"])
        for bridge in self.world["crossings"]:
            self.assertLess(Point(bridge["at"]).distance(main), .1)
        self.assertEqual(len(self.world["wells"]), 5)
        self.assertTrue(any(b["kind"] == "hangar" for b in self.world["buildings"]))
        for road in self.world["roads"]:
            self.assertTrue(LineString(road["points"]).is_simple, road["id"])

    def test_mosque_compound(self):
        hall = next(b for b in self.world["buildings"] if b["kind"] == "mosque")
        angle = hall["bearing"]
        self.assertGreater(math.cos(angle), 0.9, "The gate faces south")
        annex = json.loads((ROOT / "data/annex.json").read_text("utf8"))
        x, z = hall["at"]
        u, v = annex["x"], annex["z"]
        w, d = annex["width"] / 2, annex["depth"] / 2
        footprint = box(x + u - w, z + v - d, x + u + w, z + v + d)
        court = affinity.rotate(footprint, angle, origin=(x, z), use_radians=True)
        for road in self.world["roads"]:
            self.assertGreater(court.distance(LineString(road["points"])), road["width"] / 2, road["id"])
        photo = next(view for view in self.world["cameras"] if view["id"] == "mosque")
        cx, _, cz = photo["position"]
        self.assertGreater(cz, z)
        half_angle = math.atan(math.tan(math.radians(photo["fov"] / 2)) * photo["width"] / photo["height"])
        house = next(b for b in self.world["buildings"] if b["kind"] == "residence")
        dx, dz = house["at"][0] - cx, house["at"][1] - cz
        radius = math.hypot(house["width"], house["depth"]) / 2
        bearing = math.atan2(dx, -dz) + photo["yaw"]
        self.assertGreater(bearing - math.asin(radius / math.hypot(dx, dz)), half_angle,
                           "The residence falls outside the right edge of P01668.004")

    def test_palace_faces_alongside_garden(self):
        palace = next(b for b in self.world["buildings"] if b["kind"] == "palace")
        market = next(r for r in self.world["roads"] if r["id"] == "market-road")
        a, b = np.array(market["points"][:2])
        axis = (b - a) / np.linalg.norm(b - a)
        front = np.array([-math.sin(palace["bearing"]), math.cos(palace["bearing"])])
        self.assertGreater(front @ [axis[1], -axis[0]], math.cos(math.radians(3)))
        garden = np.mean(self.world["gardens"][0]["points"], axis=0)
        self.assertGreater((garden - palace["at"]) @ front, 25)
        self.assertGreater((garden - palace["at"]) @ axis, 30)
        gable = next(b for b in self.world["buildings"] if b["kind"] == "gabled")
        self.assertGreater((gable["at"] - garden) @ axis, 40)
        self.assertLess(abs((gable["at"] - garden) @ front), 8)

    def test_access(self):
        roads = union_all([LineString(r["points"]).buffer(r["width"] / 2) for r in self.world["roads"]])
        occupied = []
        for b in self.world["buildings"]:
            x, z = b["at"]
            w, d = b["width"] / 2, b["depth"] / 2
            footprint = affinity.rotate(box(x-w, z-d, x+w, z+d), b["bearing"], use_radians=True)
            self.assertLess(roads.intersection(footprint).area, 1, b["id"])
            occupied.append(footprint)
        buildings = union_all(occupied)
        trees = self.world["inferredTrees"]
        self.assertEqual({t[0] for t in trees}, {"palm", "cypress", "tamarisk"})
        for species, x, z, _ in trees:
            point = Point(x, z)
            self.assertGreater(point.distance(roads), 2, (species, x, z))
            self.assertGreater(point.distance(buildings), 2, (species, x, z))

    def test_preservation_dates_and_locations(self):
        records = json.loads((ROOT / "data/preservation.geojson").read_text("utf8"))["features"]
        self.assertEqual(len(records), 64)
        references = preservation_points()
        self.assertEqual(len(references.geoms), 63)
        east, north = self.world["origin"]
        for record in records:
            p = target({"lonlat": [record["geometry"]["coordinates"]]})
            local = Point(p.real - east, north - p.imag)
            self.assertEqual(references.intersects(local), record["properties"]["row"] != 921)

    def test_inferred_forms(self):
        buildings = self.world["buildings"]
        forms = {b["id"]: b["inferredForm"] for b in buildings if "inferredForm" in b}
        self.assertEqual(set(forms.values()), {"tiled", "twoStorey", "institution", "shopfront", "courtyard"})
        self.assertEqual(forms["shops-east.2.2"], "tiled")
        self.assertNotIn("shops-east.0.0", forms)
        for b in buildings:
            if b["kind"] not in ("block", "house", "hospital", "shop") or b["id"] in (
                    "garden-house.0.0", "garden-east.0.0"):
                self.assertNotIn(b["id"], forms)

    def test_open_courtyard_gates(self):
        for b in self.world["buildings"]:
            if b.get("inferredForm") != "courtyard":
                continue
            corridor = LineString([(0, 0), (0, b["depth"]/2 + 1)])
            self.assertEqual({part["kind"] for part in b["court"]["parts"]}, {"rear", "wing", "wall"})
            for part in b["court"]["parts"]:
                u, v = part["u"], part["v"]
                w, d = part["width"]/2, part["depth"]/2
                wall = box(u-w, v-d, u+w, v+d)
                self.assertGreater(corridor.distance(wall), 1, b["id"])
                self.assertLessEqual(abs(u) + w, b["width"]/2 + .001, b["id"])
                self.assertLessEqual(abs(v) + d, b["depth"]/2 + .001, b["id"])

    def test_evidence(self):
        plots = json.loads((ROOT / "data/town.json").read_text("utf8"))["plots"]
        occupied = [p for p in plots if p["kind"] not in ("orchard", "garden")]
        ids = {b["id"].split(".")[0] for b in self.world["buildings"]}
        for p in occupied:
            self.assertIn(p["id"], ids)
            self.assertGreater(Polygon(p["points"]).distance(Point(1980, 1780)), 45, p["id"])

    def test_elevation(self):
        n = len(self.world["axis"])
        grid = np.fromfile(ROOT / "public/eras/1917/ground.bin", "<i2").reshape(n, n) / 100 + self.world["datum"]
        self.assertTrue(100 < grid.min() < grid.max() < 550)
        self.assertGreater(grid.max() - grid.min(), 40)
        self.assertTrue(np.all(np.diff(self.world["axis"]) > 0))
