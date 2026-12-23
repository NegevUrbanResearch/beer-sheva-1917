import unittest

import cv2
import numpy as np

from epipolar import Camera, fundamental_matrix, triangulate
from facade_rectify import choose_face, edge_profiles, peak_metrics, rectification
from gpu_vision import align_depth_scale_shift, compute_class_iou
from photo_diff import PALETTE, decode_depth, encode_depth


def camera(position, **changes):
    row = dict(position=position, yaw=0, pitch=0, roll=0, width=800, height=600, fov=90)
    return Camera.from_record({**row, **changes})


class EpipolarTest(unittest.TestCase):
    def test_three_projection_and_triangulation(self):
        first = camera([0, 2, 5], caption=40)
        second = camera([4, 2, 6], yaw=.19, pitch=-.08, roll=.05, width=1100, height=700, fov=52)
        points = [[1.2, 2.5, -15], [-2.5, 0, -17], [5, 4, -22]]
        # Independent Three.js Vector3.project values, translated from NDC to scan pixels.
        image2 = [[595.1602737174, 277.5297857722], [488.7039222895, 349.6548538447],
                  [721.6023431635, 247.7092577146]]
        np.testing.assert_allclose(second.project(points), image2, rtol=0, atol=1e-7)
        F = fundamental_matrix(first, second)
        self.assertEqual(np.linalg.matrix_rank(F), 2)
        for xyz, uv2 in zip(points, image2):
            x, y, z = xyz
            uv1 = [400 + 300 * x / (5 - z), 300 - 300 * (y - 2) / (5 - z)]
            self.assertAlmostEqual(np.r_[uv2, 1] @ F @ np.r_[uv1, 1], 0, places=9)
            result = triangulate(first, second, uv1, uv2)
            self.assertLess(np.linalg.norm(result['xyz_m'] - np.array(xyz)), 1e-3)
            self.assertLess(max(result['reprojection_px']), 1e-6)
            self.assertLess(result['ray_miss_m'], 1e-6)

    def test_noisy_parallel_camera_pair(self):
        first, second = camera([0, 0, 0]), camera([2, 0, 0])
        # Two pixels of vertical disagreement split evenly between equal focal lengths.
        result = triangulate(first, second, [400, 300], [340, 302])
        np.testing.assert_allclose(result['reprojection_px'], [1, 1], atol=1e-5)
        self.assertAlmostEqual(result['ray_miss_m'], 4 / np.hypot(60, 2), places=6)
        with self.assertRaises(ValueError):
            triangulate(first, second, [400, 300], [400, 300])
        with self.assertRaises(ValueError):
            fundamental_matrix(first, first)


class FacadeTest(unittest.TestCase):
    def test_metric_homography(self):
        view = camera([4, 2, 6], yaw=.22, pitch=-.05, roll=.08)
        building = dict(width=12, depth=5, at=[0, -10], bearing=0)
        face, corners = choose_face(view, building, 0, [4] * 4)
        self.assertEqual(face, 'front')
        matrix, size = rectification(view, corners, 50)
        self.assertEqual(size, (601, 201))
        points = [[-6, 4, -7.5], [-1.2, 1.4, -7.5], [6, 0, -7.5]]
        projected = view.project(points)
        metric = np.array([[0., 0.], [240., 130.], [600., 200.]])
        for source, target, transform in ((projected, metric, matrix),
                                          (metric, projected, np.linalg.inv(matrix))):
            pixels = cv2.perspectiveTransform(source[None], transform)[0]
            self.assertLess(np.linalg.norm(pixels - target, axis=1).max(), .5)

    def test_regular_vertical_bays_and_horizontal_courses(self):
        y, x = np.indices((250, 500))
        image = (40 + 100 * ((x // 100) % 2) + 80 * ((y // 50) % 2)).astype(np.uint8)
        profiles = edge_profiles(image, 40)
        for axis, spacing in [('x', 2.5), ('y', 1.25)]:
            metrics = peak_metrics(profiles[axis], 40)
            self.assertEqual(len(metrics['peaks_m']), 4)
            np.testing.assert_allclose(metrics['spacing_m'], [spacing] * 3, atol=.03)
        blank = edge_profiles(np.zeros_like(image), 40)
        self.assertIsNone(peak_metrics(blank['x'], 40)['median_spacing_m'])


class DiagnosticTest(unittest.TestCase):
    def test_legend_and_packed_depth(self):
        colors = np.array(list(PALETTE.values()))
        self.assertEqual(colors.shape, (11, 3))
        self.assertEqual(len(np.unique(colors, axis=0)), len(colors))
        self.assertTrue(((colors >= 0) & (colors <= 255)).all())
        self.assertTrue(colors.any(axis=1).all())
        distances = np.array([[0., .14, .255, .256], [65.535, 65.536, 126.7654, 9700.]])
        encoded = encode_depth(distances)
        np.testing.assert_array_equal(encoded[1, 1], [1, 0, 0])
        np.testing.assert_allclose(decode_depth(encoded), distances, atol=.0005, rtol=0)
        np.testing.assert_array_equal(encode_depth(18000.), [255, 255, 255])
        self.assertEqual(decode_depth([255, 255, 255]), 0)

    def test_class_iou(self):
        road, sky = PALETTE['road'], PALETTE['sky']
        result = compute_class_iou([[road, road, sky]], [[road, sky, sky]], PALETTE)
        self.assertEqual(result['road'], .5)
        self.assertEqual(result['sky'], .5)
        self.assertIsNone(result['water'])

    def test_depth_alignment(self):
        prediction = np.linspace(.02, .5, 100).reshape(10, 10)
        inverse = 1.8 * prediction + .03
        inverse[0, 0] = 0
        prediction[0, 1] = 250
        aligned, scale, shift = align_depth_scale_shift(prediction, inverse)
        np.testing.assert_allclose([scale, shift], [1.8, .03])
        residual = 1 / aligned[1:] - 1 / inverse[1:]
        self.assertLess(np.sqrt(np.mean(residual ** 2)), 1e-9)
        with self.assertRaises(ValueError):
            align_depth_scale_shift(prediction, np.zeros_like(inverse))


if __name__ == '__main__':
    unittest.main()
