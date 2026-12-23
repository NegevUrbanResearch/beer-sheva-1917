"""Draw epipolar lines and triangulate matched scan pixels in local world meters.

Example: python tools/epipolar.py --era 1917 --camera1 mosque --camera2 mosque-front
    --matches points.json --out output/epipolar
Supply [[x1,y1,x2,y2], ...] at native scan resolution, measured from top left.
"""

import argparse
import json
from dataclasses import dataclass
from pathlib import Path

import cv2
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation

ROOT = Path(__file__).resolve().parents[1]


@dataclass(frozen=True)
class Camera:
    center: np.ndarray
    R: np.ndarray
    K: np.ndarray
    width: int
    height: int
    caption: int
    image: str

    @classmethod
    def from_record(cls, row):
        w, h = row['width'], row['height']
        f = h / (2 * np.tan(np.deg2rad(row['fov']) / 2))
        K = np.array([[f, 0, w / 2], [0, f, h / 2], [0, 0, 1]])
        # Three.js uses intrinsic YXZ and looks down -Z. OpenCV uses +Z and Y down.
        pose = Rotation.from_euler('YXZ', [row['yaw'], row['pitch'], row['roll']])
        R = np.diag([1, -1, -1]) @ pose.as_matrix().T
        return cls(np.asarray(row['position'], float), R, K, w, h,
                   row.get('caption', 0), row.get('image', ''))

    @property
    def projection(self):
        return self.K @ self.R @ np.column_stack((np.eye(3), -self.center))

    def project(self, xyz):
        pixels = (np.asarray(xyz) - self.center) @ self.R.T @ self.K.T
        return pixels[..., :2] / pixels[..., 2:]

    def ray(self, xy):
        direction = self.R.T @ np.linalg.solve(self.K, np.r_[xy, 1])
        return direction / np.linalg.norm(direction)

    def read(self, path=None, *, mask=False):
        """Map scans and supersampled captures to the same caption-free pixel grid."""
        path = path or ROOT / 'public/photographs' / self.image
        image = cv2.imread(str(path))
        if image is None:
            raise ValueError(f'Cannot read {path}')
        h, w = image.shape[:2]
        for full in (self.height + self.caption, self.height):
            if abs(h - full * w / self.width) <= 1:
                method = cv2.INTER_NEAREST if mask else cv2.INTER_AREA
                return cv2.resize(image, (self.width, full), interpolation=method)[:self.height]
        raise ValueError(f'{path} does not match the calibrated aspect ratio')


def load_camera(era, camera_id):
    rows = json.loads((ROOT / 'data/cameras.json').read_text(encoding='utf8'))
    for row in rows:
        if row['era'] == str(era) and row['id'] == camera_id:
            return Camera.from_record(row)
    raise ValueError(f'No camera {camera_id} in {era}')


def fundamental_matrix(first, second):
    """Return F such that x2.T @ F @ x1 = 0 for homogeneous pixels."""
    rotation = second.R @ first.R.T
    x, y, z = second.R @ (first.center - second.center)
    if np.linalg.norm(first.center - second.center) < 1e-9:
        raise ValueError('The two cameras share a center')
    cross = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
    return np.linalg.inv(second.K).T @ cross @ rotation @ np.linalg.inv(first.K)


def triangulate(first, second, xy1, xy2):
    """Refine a homogeneous DLT solution by minimizing pixel reprojection error."""
    ray1, ray2 = first.ray(xy1), second.ray(xy2)
    normal = np.cross(ray1, ray2)
    sine = np.linalg.norm(normal)
    if sine < 1e-9 or np.linalg.norm(second.center - first.center) < 1e-9:
        raise ValueError('Triangulation needs distinct cameras and non-parallel rays')
    miss = abs((second.center - first.center) @ normal) / sine
    point = cv2.triangulatePoints(first.projection, second.projection,
                                  np.asarray(xy1, float).reshape(2, 1),
                                  np.asarray(xy2, float).reshape(2, 1)).ravel()
    if abs(point[3]) < 1e-12:
        raise ValueError('Match projects to infinity')

    def residual(xyz):
        return np.r_[first.project(xyz) - xy1, second.project(xyz) - xy2]

    result = least_squares(residual, point[:3] / point[3], method='lm')
    if not result.success or any(c.R[2] @ (result.x - c.center) <= 0 for c in (first, second)):
        raise ValueError('Match has no converged solution in front of both cameras')
    errors = np.linalg.norm(result.fun.reshape(2, 2), axis=1)
    return dict(xyz_m=result.x.tolist(), reprojection_px=errors.tolist(),
                ray_miss_m=float(miss), ray_angle_deg=float(np.rad2deg(np.arctan2(sine, ray1 @ ray2))))


def draw_line(image, line, xy, index):
    a, b, c = line
    h, w = image.shape[:2]
    color = ((0, 240, 255), (255, 128, 32), (120, 255, 80), (220, 50, 255))[index % 4]
    if abs(a) + abs(b) > 0:
        if abs(b) >= abs(a):
            ends = [(x, round(-(a * x + c) / b)) for x in (0, w - 1)]
        else:
            ends = [(round(-(b * y + c) / a), y) for y in (0, h - 1)]
        cv2.line(image, *ends, color, 2, cv2.LINE_AA)
    x, y = np.rint(xy).astype(int)
    cv2.circle(image, (x, y), 7, color, 2, cv2.LINE_AA)
    for ink, size in [((0, 0, 0), 4), (color, 2)]:
        cv2.putText(image, str(index + 1), (x + 7, y - 7), cv2.FONT_HERSHEY_SIMPLEX,
                    .75, ink, size, cv2.LINE_AA)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--era', required=True)
    parser.add_argument('--era2', help='Defaults to the first era')
    parser.add_argument('--camera1', required=True)
    parser.add_argument('--camera2', required=True)
    parser.add_argument('--image1', type=Path, help='Defaults to the first registered scan')
    parser.add_argument('--image2', type=Path, help='Defaults to the second registered scan')
    parser.add_argument('--matches', type=Path, required=True, help='JSON array of [x1,y1,x2,y2] rows')
    parser.add_argument('--out', type=Path, required=True)
    args = parser.parse_args()
    first = load_camera(args.era, args.camera1)
    second = load_camera(args.era2 or args.era, args.camera2)
    F = fundamental_matrix(first, second)
    left, right = first.read(args.image1), second.read(args.image2)
    matches = np.asarray(json.loads(args.matches.read_text(encoding='utf-8-sig')), float)
    if matches.ndim != 2 or matches.shape[1] != 4 or not len(matches) or not np.isfinite(matches).all():
        parser.error('Expected a nonempty array of finite [x1,y1,x2,y2] rows')
    bounds = [first.width, first.height, second.width, second.height]
    if np.any(matches < 0) or np.any(matches >= bounds):
        parser.error('Correspondences must be inside the native scans, excluding captions')
    points = []
    for i, match in enumerate(matches):
        xy1, xy2 = match[:2], match[2:]
        draw_line(left, F.T @ np.r_[xy2, 1], xy1, i)
        draw_line(right, F @ np.r_[xy1, 1], xy2, i)
        try:
            result = triangulate(first, second, xy1, xy2)
        except ValueError as exc:
            result = {'error': str(exc)}
        points.append(dict(match_px=match.tolist(), **result))
    panel = np.zeros((max(first.height, second.height), first.width + second.width, 3), np.uint8)
    panel[:first.height, :first.width] = left
    panel[:second.height, first.width:] = right
    args.out.mkdir(parents=True, exist_ok=True)
    if not cv2.imwrite(str(args.out / 'epipolar_lines.png'), panel):
        raise OSError('Could not save epipolar lines')
    report = dict(camera1=[args.era, args.camera1], camera2=[args.era2 or args.era, args.camera2],
                  F=F.tolist(), points=points)
    (args.out / 'triangulation.json').write_text(json.dumps(report, indent=2, allow_nan=False) + '\n')
    if all('error' in p for p in points):
        parser.error('No valid triangulations. See triangulation.json for each rejected match.')


if __name__ == '__main__':
    main()
