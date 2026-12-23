import hashlib
import json
import unittest

from shapely import LineString, STRtree

from generate import OUTPUT, footprint, mandate_1930
from mandate_plan import register


class MandateTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.world = json.loads((OUTPUT / "eras/1930/world.json").read_text("utf8"))

    def test_compiled_bundle(self):
        for key, value in mandate_1930().items():
            self.assertEqual(self.world[key], value, key)
        photos = self.world["cameras"]
        self.assertEqual({c["id"]: c["date"] for c in photos}, {
            "main-street": "1932", "market-air": "1 August 1938",
            "allenby": "1923–1930", "mosque-skyline": "About 1920–1933",
            "hebron-road": "Late 1930s", "market-enclosure": "1938",
        })
        credits = (OUTPUT / "THIRD_PARTY.txt").read_text("utf8").split("\n\n")
        for camera in photos:
            self.assertEqual(camera["era"], "1930")
            path = "photographs/" + camera["image"]
            entry, = (part for part in credits if part.startswith(path + "\n"))
            self.assertIn(camera["source"], entry)
            self.assertIn(hashlib.sha256((OUTPUT / path).read_bytes()).hexdigest(), entry)
        for place in self.world["config"]["atlas"]["places"]:
            self.assertTrue((OUTPUT / "places/1930" / (place["id"] + ".jpg")).is_file())

    def test_plan_crossings_outside_the_fit(self):
        roads = json.loads((OUTPUT / "eras/1917/world.json").read_text("utf8"))["roads"]
        for year in (1928, 1930):
            _, _, checks = register(roads, year)
            self.assertLess(max(checks), 5, year)

    def test_infill_clears_streets_and_neighbours(self):
        buildings = self.world["buildings"]
        index = STRtree([footprint(b) for b in buildings])
        streets = STRtree([LineString(r["points"]).buffer(r["width"] / 2) for r in self.world["roads"]])
        cells = set()
        for i, building in enumerate(buildings):
            name = building["id"]
            if not name.startswith("mandate-"):
                continue
            cells.add(name.split("-")[1])
            plot = footprint(building)
            self.assertEqual(list(index.query(plot, predicate="intersects")), [i], name)
            self.assertEqual(len(streets.query(plot, predicate="intersects")), 0, name)
        self.assertTrue({"A1", "A2", "A3", "B1", "B4", "C4", "B5"} <= cells)
        self.assertNotIn("A4", cells)

    def test_closed_railway_and_civic_quarter(self):
        config = self.world["config"]
        self.assertNotIn("train", config)
        self.assertTrue(config["railway"]["lifted"])
        self.assertFalse(config["scenery"]["ottomanFlag"])
        self.assertEqual(config["models"]["fountain"], "allenby.glb")
        kinds = [b["kind"] for b in self.world["buildings"]]
        self.assertNotIn("hangar", kinds)
        self.assertNotIn("aerodrome", {r["id"] for r in self.world["roads"]})
        self.assertEqual(kinds.count("station"), 1)
        self.assertEqual(kinds.count("waterTower"), 1)
        self.assertEqual({b["id"] for b in self.world["buildings"] if b["kind"] == "shed"},
                         {"shed-16", "shed-17"})
