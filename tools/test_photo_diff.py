import unittest

import cv2
import numpy as np
from PIL import Image

from photo_diff import chamfer, edges, line_angles, overlay, peak_spacing, tiles


class PhotoDiffTest(unittest.TestCase):
    def test_scan_and_model_colors(self):
        scan = np.zeros((80, 120), np.uint8)
        scan[:, 20:60] = 255
        model = np.zeros_like(scan)
        model[:, 60:100] = 255
        diff = overlay(scan, edges(scan), edges(model))
        for x, color in [(20, [1, 0, 1]), (60, [1, 1, 1]), (100, [0, 1, 1])]:
            band = diff[:, x - 2:x + 2]
            np.testing.assert_array_equal(band.max(axis=(0, 1)) > 200, color)

    def test_distance_in_native_pixels(self):
        scan = np.zeros((60, 80), np.uint8)
        scan[:, 15] = 255
        model = np.roll(scan, 7, axis=1)
        self.assertAlmostEqual(chamfer(scan, model)['mean_px'], 7)
        self.assertIsNone(chamfer(scan, np.zeros_like(scan))['mean_px'])
        model[:, 15] = 255
        self.assertAlmostEqual(chamfer(scan, model)['mean_px'], 1.75)

    def test_tiles_reconstruct_odd_sized_scan(self):
        pixels = np.arange(103 * 251 * 3, dtype=np.uint8).reshape(103, 251, 3)
        for grid in (2, 3):
            parts = [np.asarray(tile)[24:] for _, tile in tiles(Image.fromarray(pixels), 'test', grid)]
            rows = [np.hstack(parts[i:i + grid]) for i in range(0, len(parts), grid)]
            np.testing.assert_array_equal(np.vstack(rows), pixels)

    def test_wall_slope(self):
        gray = np.zeros((100, 200), np.uint8)
        self.assertEqual(len(line_angles(gray)), 0)
        cv2.line(gray, (40, 20), (160, 80), 255, 3)
        self.assertAlmostEqual(line_angles(gray)[0, 4], 26.57, delta=0.5)

    def test_post_spacing(self):
        gray = np.zeros((80, 120), np.uint8)
        gray[:, [20, 40, 60, 100]] = 255
        peaks, gaps = peak_spacing(edges(gray).mean(axis=0))
        np.testing.assert_allclose(peaks, [20, 40, 60, 100], atol=2)
        np.testing.assert_allclose(gaps, [20, 20, 40], atol=2)
