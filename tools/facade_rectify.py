"""Rectify a wall of a compiled building in archival and rendered views.

Example: python tools/facade_rectify.py --era 1930 --camera main-street
    --building gabled-house --photo public/photographs/LOC-matpc-03788v.jpg
    --render output/main-street/canvas.png --out output/wall

The plane is the exterior footprint edge up to the eaves, excluding the roof.
An articulated landmark or courtyard uses its envelope. Recesses, projecting
trim, trees and other occluders do not lie on that plane and will be distorted.
"""

import argparse
import json
from pathlib import Path

import cv2
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.signal import find_peaks

if __package__:
    from .epipolar import ROOT, load_camera
else:
    from epipolar import ROOT, load_camera


FACES = ('front', 'left', 'back', 'right')  # local +Z, -X, -Z, +X
# Maximum plan widths and depths in src/landmarks.ts, with eave heights in meters.
LANDMARKS = {
    'mosque': (20, 15, 6.56), 'residence': (10.6, 14.2, 8.4),
    'palace': (18, 21, 12.2), 'gabled': (18, 14, 8.05),
    'station': (24, 10, 8.18), 'railwayHouse': (24, 9, 3.98),
    'waterTower': (11.8, 5.9, 9.49),
}


def ground_height(folder, axis, at):
    """Use the same cell diagonal as terrainHeight in src/world.ts."""
    axis = np.asarray(axis)
    grid = np.fromfile(folder / 'ground.bin', '<i2').reshape(len(axis), len(axis)) / 100
    cell = np.searchsorted(axis, at, side='right') - 1
    u, v = (np.asarray(at) - axis[cell]) / (axis[cell + 1] - axis[cell])
    i, j = cell
    a, b = grid[j, i:i + 2]
    c, d = grid[j + 1, i:i + 2]
    if u + v <= 1:
        return a * (1 - u - v) + b * u + c * v
    return d * (u + v - 1) + b * (1 - v) + c * (1 - u)


def wall_height(building, scenery):
    """Match the seeded color, arch and story draws in src/structures.ts."""
    if building['kind'] == 'hospital' or building['id'] == scenery.get('gardenHouse'):
        return 5.1
    seed = scenery['seed']
    for char in building['id']:
        seed = (16777619 * (seed ^ ord(char))) & 0xffffffff

    def draw():
        nonlocal seed
        seed = (1664525 * seed + 1013904223) & 0xffffffff
        return seed / 2**32

    draw()  # stone color
    form = building.get('inferredForm')
    if form == 'shopfront':
        return 3.92 + draw() * .2
    if form == 'twoStorey':
        return 2 * (3.55 + draw() * .45)
    if form == 'courtyard':
        return 2.53 + building['court']['gate'] / 2 + .46
    if building['kind'] == 'ruin':
        return .5 + draw() * 1.3
    arched = building['kind'] == 'shop' and draw() > .56
    return (4.21 if arched else 3.55) + draw() * .94


def load_building(era, building_id):
    folder = ROOT / 'public/eras' / str(era)
    world = json.loads((folder / 'world.json').read_text(encoding='utf8'))
    scenery = world['config']['scenery']
    if building_id == 'tegart' and 'tegart' in world['config']:
        b = dict(world['config']['tegart'], kind='tegart', id='tegart')
        heights = [7.43, 6.88, 8.15, 6.88]
    elif building_id == 'well-house' and world['era'] == '1948':
        # The housing sits over a mapped well, outside the town building inventory.
        at = next(pt for pt in world['wells'] if pt == [647.88, 813.79])
        b = dict(id=building_id, at=at, width=2.4, depth=3., bearing=.12)
        heights = [2.76] * 4
    else:
        b = next((b for b in world['buildings'] if b['id'] == building_id), None)
        if b is None:
            raise ValueError(f'No building {building_id} in {era}')
        kind = 'railwayHouse' if b['id'] == scenery.get('railwayHouse') else b['kind']
        if kind in LANDMARKS:
            w, d, height = LANDMARKS[kind]
            b = dict(b, width=min(w, b['width']), depth=min(d, b['depth']))
        else:
            height = wall_height(b, scenery)
        heights = [height] * 4
    return b, ground_height(folder, world['axis'], b['at']), heights


def facade_corners(building, base, height, face):
    """Return top-left, top-right, bottom-right and bottom-left world coordinates."""
    side = FACES.index(face)
    angle = building['bearing'] + side * np.pi / 2
    width, depth = building['width'], building['depth']
    if side % 2:
        width, depth = depth, width
    x, z = building['at']
    along = np.array([np.cos(angle), 0, np.sin(angle)])
    outward = np.array([-np.sin(angle), 0, np.cos(angle)])
    center = np.array([x, base, z]) + outward * depth / 2
    left, right = center - along * width / 2, center + along * width / 2
    return np.array([left + [0, height, 0], right + [0, height, 0], right, left])


def choose_face(camera, building, base, heights, face=None):
    """Choose by projected area inside the scan. Occlusion requires visual inspection."""
    frame = np.float32([[0, 0], [camera.width, 0], [camera.width, camera.height], [0, camera.height]])
    best_area, best = 0, None
    for name, height in zip(FACES, heights):
        if face and name != face:
            continue
        corners = facade_corners(building, base, height, name)
        if np.min((corners - camera.center) @ camera.R[2]) <= 0:
            continue
        pixels = camera.project(corners).astype(np.float32)
        if cv2.contourArea(pixels, oriented=True) <= 0:
            continue
        area, _ = cv2.intersectConvexConvex(pixels, frame)
        if area > best_area:
            best_area, best = area, (name, corners)
    if best is None:
        raise ValueError('No front-facing wall in frame with all four corners ahead of the camera')
    return best


def rectification(camera, corners, px_per_m):
    """Return a scan-to-wall homography and OpenCV output size."""
    width, height = np.linalg.norm(corners[[1, 3]] - corners[0], axis=1) * px_per_m
    target = np.float32([[0, 0], [width, 0], [width, height], [0, height]])
    matrix = cv2.getPerspectiveTransform(camera.project(corners).astype(np.float32), target)
    return matrix, (round(width) + 1, round(height) + 1)


def edge_profiles(image, px_per_m, valid=None):
    """Mean unsigned Sobel energy along x (bays) and y (courses), in image order."""
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY) if image.ndim == 3 else image
    if valid is None:
        valid = np.ones(gray.shape, np.uint8)
    valid = cv2.erode(valid, np.ones((5, 5), np.uint8)).astype(bool)
    profiles = {}
    for axis, name in enumerate(('x', 'y')):
        grad = np.abs(cv2.Sobel(gray, cv2.CV_32F, 1 - axis, axis))
        energy = (grad * valid).sum(axis=axis) / np.maximum(1, valid.sum(axis=axis))
        profiles[name] = gaussian_filter1d(energy, max(.5, .045 * px_per_m))
    return profiles


def peak_metrics(energy, px_per_m):
    peaks, _ = find_peaks(energy, distance=max(1, .35 * px_per_m), prominence=energy.max() * .18)
    gaps = np.diff(peaks) / px_per_m
    return {'peaks_m': (peaks / px_per_m).tolist(), 'spacing_m': gaps.tolist(),
            'median_spacing_m': float(np.median(gaps)) if len(gaps) else None}


def profile_chart(profiles, px_per_m):
    chart = np.full((490, 1000, 3), 250, np.uint8)
    for i, (name, axes) in enumerate(profiles.items()):
        color = [(160, 70, 25), (20, 100, 210)][i]
        cv2.putText(chart, name, (55 + i * 150, 27), cv2.FONT_HERSHEY_SIMPLEX, .66, color, 2)
        for j, (axis, values) in enumerate(axes.items()):
            bottom = 218 + j * 220
            span = (len(values) - 1) / px_per_m
            label = 'from left' if axis == 'x' else 'from top'
            if i == 0:
                cv2.putText(chart, f'{axis}  /  meters {label}  /  normalized Sobel energy',
                            (55, bottom - 153), cv2.FONT_HERSHEY_SIMPLEX, .56, (50, 50, 50), 1, cv2.LINE_AA)
                for x, m in zip(range(55, 956, 150), np.linspace(0, span, 7)):
                    cv2.line(chart, (x, bottom - 140), (x, bottom), (220, 220, 220))
                    cv2.putText(chart, f'{m:.1f}', (x - 14, bottom + 24),
                                cv2.FONT_HERSHEY_SIMPLEX, .5, (50, 50, 50), 1, cv2.LINE_AA)
            line = np.column_stack((np.linspace(55, 955, len(values)),
                                    bottom - 140 * values / max(values.max(), 1e-9)))
            cv2.polylines(chart, [np.rint(line).astype(np.int32)], False, color, 2, cv2.LINE_AA)
    return chart


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--era', required=True)
    parser.add_argument('--camera', required=True)
    parser.add_argument('--building', required=True, help='Compiled building ID, or tegart / well-house in 1948')
    parser.add_argument('--face', choices=FACES, help='Default is largest projected visible face. Front is local +Z.')
    parser.add_argument('--height-m', type=float, help='Override wall height, measured from building base')
    parser.add_argument('--px-per-m', '--px_per_m', type=float, default=50)
    parser.add_argument('--photo', type=Path, required=True)
    parser.add_argument('--render', type=Path)
    parser.add_argument('--semantic', type=Path)
    parser.add_argument('--out', type=Path, required=True)
    args = parser.parse_args()
    if args.px_per_m <= 0 or (args.height_m is not None and args.height_m <= 0):
        parser.error('Wall height and pixel density must be positive')
    camera = load_camera(args.era, args.camera)
    building, base, heights = load_building(args.era, args.building)
    if args.height_m:
        heights = [args.height_m] * 4
    face, corners = choose_face(camera, building, base, heights, args.face)
    H, size = rectification(camera, corners, args.px_per_m)
    args.out.mkdir(parents=True, exist_ok=True)

    def save(name, image):
        if not cv2.imwrite(str(args.out / f'{name}.png'), image):
            raise OSError(f'Cannot save {name}.png')

    valid = cv2.warpPerspective(np.ones((camera.height, camera.width), np.uint8),
                                H, size, flags=cv2.INTER_NEAREST)
    width, height = np.linalg.norm(corners[[1, 3]] - corners[0], axis=1)
    report = dict(era=args.era, camera=args.camera, building=args.building, face=face,
                  width_m=width, height_m=height, px_per_m=args.px_per_m,
                  corners_m=corners.tolist(), corners_px=camera.project(corners).tolist(),
                  homography=H.tolist(), in_frame_fraction=valid.mean())
    images, profiles = {}, {}
    for name, path in [('photo', args.photo), ('render', args.render), ('semantic', args.semantic)]:
        if path is None:
            continue
        mask = name == 'semantic'
        frame = camera.read(path, mask=mask)
        wall = cv2.warpPerspective(frame, H, size, flags=cv2.INTER_NEAREST if mask else cv2.INTER_LINEAR)
        save('rectified_' + name, wall)
        if not mask:
            images[name] = wall
            profiles[name] = edge_profiles(wall, args.px_per_m, valid)
            report[name] = {axis: peak_metrics(values, args.px_per_m) for axis, values in profiles[name].items()}
    if args.render:
        photo, render = images['photo'], images['render']
        save('comparison', np.hstack((photo, render, cv2.addWeighted(photo, .5, render, .5, 0))))
        grays = [cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)[valid > 0] for img in (photo, render)]
        report['correlation'] = float(np.corrcoef(grays)[0, 1]) if all(g.std() for g in grays) else None
    save('edge_profiles', profile_chart(profiles, args.px_per_m))
    (args.out / 'metrics.json').write_text(json.dumps(report, indent=2, allow_nan=False) + '\n')


if __name__ == '__main__':
    main()
