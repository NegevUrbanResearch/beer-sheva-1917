import unittest
from pathlib import Path

import numpy as np
from PIL import Image

from terrain import runoff

BUNDLE = Path(__file__).resolve().parents[1] / "public/eras/1917"


class TerrainTest(unittest.TestCase):
    def test_runoff_collects_in_a_gully_and_diverges_at_a_ridge(self):
        z, x = np.indices((96, 96), dtype=np.float32)
        for sign in (1, -1):
            elevation = sign * .3 * abs(x - 48) - .06 * z
            slope = np.hypot(*np.gradient(elevation, 2))
            flow = runoff(elevation, slope, np.random.default_rng(0))
            center = flow[:, 47:50].mean()
            if sign == 1:
                self.assertGreater(center, flow.mean())
            else:
                self.assertLess(center, flow.mean())

    def test_landforms_follow_the_wadi_and_clear_roads_and_gardens(self):
        with Image.open(BUNDLE / "landforms.png") as image:
            self.assertEqual(image.size, (2048, 2048))
            exposure, drainage, tone = map(np.asarray, image.split())
        with Image.open(BUNDLE / "surface.png") as cover:
            road, wash, garden = map(np.asarray, cover.convert("RGB").resize(image.size).split())
        bank = (wash > 64) & (wash < 192)
        bed = wash == 255
        self.assertGreater(exposure[bank].mean(), exposure[bed].mean())
        self.assertGreater(drainage[bed].mean(), drainage[bank].mean())
        self.assertGreater(tone[bank].std(), tone[wash == 0].std())
        built = (road == 255) | (garden == 255)
        for layer, neutral in [(exposure, 0), (drainage, 0), (tone, 128)]:
            np.testing.assert_array_equal(layer[built], neutral)
