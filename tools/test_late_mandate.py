import hashlib
import json
import unittest
from itertools import combinations

from shapely import LineString, Point, STRtree, affinity, box

from generate import OUTPUT, footprint, mandate_1948
from mandate_blocks import occupied


class LateMandateTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.world = json.loads((OUTPUT / "eras/1948/world.json").read_text("utf8"))

    def test_archival_images_and_destinations(self):
        credits = (OUTPUT / "THIRD_PARTY.txt").read_text("utf8").split("\n\n")
        views = self.world["cameras"]
        self.assertGreaterEqual(len(views), 6)
        self.assertTrue({"tegart", "civic", "vertical", "wide", "frame-5093", "town-plan"}
                        <= {view["id"] for view in views})
        for view in views:
            path = "photographs/" + view["image"]
            entry, = (part for part in credits if part.startswith(path + "\n"))
            self.assertIn(hashlib.sha256((OUTPUT / path).read_bytes()).hexdigest(), entry)
            self.assertTrue(view["date"] and view["note"])
            if view["source"].startswith("https://"):
                self.assertIn(view["source"], entry)
            else:
                self.assertEqual(view["source"], "./" + path)
        places = {p["id"] for p in self.world["config"]["atlas"]["places"]}
        self.assertTrue({"garden", "tegart", "main", "mosque", "square", "warehouses", "khan", "overview"} <= places)
        for place in places:
            self.assertTrue((OUTPUT / "places/1948" / (place + ".jpg")).is_file())

    def test_late_town(self):
        for key, value in mandate_1948().items():
            self.assertEqual(self.world[key], value, key)
        cells = occupied(self.world)
        self.assertTrue(80 <= len(cells) <= 95, len(cells))
        self.assertTrue({f"{row}{i}" for row in "ABCDEF" for i in range(1, 5)} <= cells.keys())
        self.assertTrue({"A4", "G5", "H5", "I2", "J2", "M1"} <= cells.keys())
        self.assertFalse({"A6", "B6", "E0", "H1", "I1"} & cells.keys())

    def test_infill_and_police_compound_clear_streets_and_neighbours(self):
        buildings = self.world["buildings"]
        index = STRtree([footprint(b) for b in buildings])
        roads = self.world["roads"]
        streets = STRtree([LineString(r["points"]).buffer(r["width"] / 2) for r in roads])
        for i, b in enumerate(buildings):
            if not b["id"].startswith("late-"):
                continue
            plot = footprint(b)
            self.assertEqual(list(index.query(plot, predicate="intersects")), [i], b["id"])
            self.assertEqual(len(streets.query(plot, predicate="intersects")), 0, b["id"])
        fort = footprint(self.world["config"]["tegart"])
        self.assertEqual(len(index.query(fort, predicate="intersects")), 0)
        self.assertEqual(len(streets.query(fort, predicate="intersects")), 0)
        self.assertEqual(len(index.query(Point(122, 335).buffer(36), predicate="intersects")), 0)
        paved = {r["id"] for r in roads if 0 < r.get("paved", 0) <= r["width"]}
        self.assertTrue({"civic-street", "market-road", "palace-lane", "garden-street"} <= paved)
        self.assertNotIn("yard-access", paved)

    def test_memorial_and_closed_railway(self):
        config = self.world["config"]
        self.assertNotIn("fountain", config["models"])
        self.assertEqual(len(config["atlas"]["garden"]["gates"]), 2)
        self.assertTrue(config["railway"]["lifted"])
        self.assertNotIn("train", config)
        self.assertFalse(any("train" in p for p in config["atlas"]["places"]))
        self.assertEqual({b["id"] for b in self.world["buildings"] if b["kind"] == "shed"},
                         {"shed-16", "shed-17"})
        self.assertFalse(config.get("silent"))
        self.assertTrue(config["gardenBirds"])
        for place in config["atlas"]["places"]:
            if place["id"] in {"main", "khan", "square"}:
                self.assertTrue(any(Point(place["at"]).distance(Point(v["at"])) < v["far"]
                                    for v in config["marketVoices"]), place["id"])

    def test_market_day(self):
        scenery = self.world["config"]["scenery"]
        people = [p for group in scenery["groups"] for p in group["people"]]
        self.assertTrue(80 <= len(people) <= 110)
        self.assertEqual({p["outfit"] for p in people}, set(scenery["outfits"]))
        for person in people:
            outfit = scenery["outfits"][person["outfit"]]
            if person["clip"] == "sit":
                self.assertEqual(outfit["coat"], "suit")
            if outfit.get("carry") == "jug":
                self.assertEqual(person["clip"], "idle")
        square = scenery["square"]
        self.assertGreaterEqual(sum("shade" in s for s in square["stalls"]), 2)
        self.assertTrue({"grain", "rugs", "crates", "produce", "potter"} <= {s["kind"] for s in square["stalls"]})
        animals = []
        for species, bounds in [("donkeys", (-1, -.42, .84, .42)), ("sheep", (-.53, -.22, .675, .22))]:
            for animal in square[species]:
                body = affinity.rotate(box(*bounds), animal["angle"], origin=(0, 0))
                animals.append(affinity.translate(body, *animal["at"]))
        barriers = [LineString(segment).buffer(.24) for segment in square["walls"]]
        for stall in square["stalls"]:
            area = box(-1.61, -1.12, 1.61, 1.51) if "shade" in stall else box(-1.32, -.12, 1.32, 1.15)
            barriers.append(affinity.translate(affinity.rotate(area, stall["angle"], origin=(0, 0)), *stall["at"]))
        for animal in animals:
            self.assertTrue(all(animal.disjoint(barrier) for barrier in barriers))
        for a, b in combinations(animals, 2):
            self.assertTrue(a.disjoint(b), (a, b))

    def test_vehicles_on_pavement(self):
        scenery = self.world["config"]["scenery"]
        people = [p for group in scenery["groups"] for p in group["people"]]
        roads = [LineString(r["points"]).buffer(r["paved"] / 2) for r in self.world["roads"] if r.get("paved")]
        for name, bounds in [("lorry", (-3.047, -1.14, 2.36, 1.14)), ("saloon", (-2.28, -.89, 2.28, .89))]:
            vehicle = scenery[name]
            body = affinity.rotate(box(*bounds), vehicle["angle"], origin=(0, 0))
            parked = affinity.translate(body, *vehicle["at"])
            self.assertTrue(any(road.contains(parked) for road in roads), name)
            for building in self.world["buildings"]:
                self.assertTrue(parked.disjoint(footprint(building)), building["id"])
            for person in people:
                route = LineString([person["at"], person["to"]]) if "to" in person else Point(person["at"])
                self.assertGreater(route.distance(parked), .4, person)

    def test_activity_credits(self):
        config = self.world["config"]
        scenery = config["scenery"]
        credits = (OUTPUT / "THIRD_PARTY.txt").read_text("utf8")
        for path in [config["models"]["person"], config["models"]["donkey"], scenery["square"]["sheepModel"],
                     scenery["lorry"]["model"], scenery["saloon"]["model"],
                     "sounds/garden.mp3", "sounds/market.mp3", "sounds/hooves.mp3"]:
            self.assertIn(hashlib.sha256((OUTPUT / path).read_bytes()).hexdigest(), credits, path)
