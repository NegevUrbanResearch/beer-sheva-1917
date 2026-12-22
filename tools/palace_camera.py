import json

import numpy as np
from PIL import Image

from aerial import ROOT, photograph
from aerial_camera import ground_points, project

CENTER = np.array([953, 644]) / 2
CORNERS = np.array([[514, 187], [655, 184], [514, 379], [655, 381],
                    [782, 228], [782, 355], [469, 217], [469, 374]])
WORLD = json.loads((ROOT / 'public/world.json').read_text())
AXIS = np.array(WORLD['axis'])
HEIGHTS = np.fromfile(ROOT / 'public/ground.bin', '<i2').reshape(len(AXIS), -1) / 100
A, B, _, D = np.array(next(g['points'] for g in WORLD['gardens'] if g['kind'] == 'garden'))
ALONG = (B - A) / np.linalg.norm(B - A)
ACROSS = np.array([-ALONG[1], ALONG[0]])
GARDEN = (B + D) / 2


def ground(points):
    return ground_points(points, AXIS, HEIGHTS)


def march():
    image = np.asarray(photograph(ROOT / 'archives/19566.pdf').convert('L'))
    view = next(v for v in json.loads((ROOT / 'data/cameras.json').read_text('utf8')) if v['id'] == 'aerial')
    focal = 464 / np.tan(np.radians(view['fov']) / 2)
    camera = np.array([*view['position'], view['yaw'], view['pitch'], focal, view['roll']])
    offsets = np.arange(15, 55, .1)

    def transects(start):
        grid = GARDEN + np.arange(start, start + 14)[:, None, None] * ALONG + offsets[:, None] * ACROSS
        uv = project(ground(grid.reshape(-1, 2)), camera).round().astype(int)
        return np.median(image[uv[:, 1], uv[:, 0]].reshape(grid.shape[:2]), axis=0)

    profile = transects(12)
    center = np.argmin(abs(offsets - 34))
    print(f'March gray at 34 m: market side {profile[center]}, palace side {transects(-25)[center]}')
    for threshold in (85, 95, 105):
        edges = np.flatnonzero(np.diff((profile > threshold).astype(int)))
        if profile[center] <= threshold or not (edges.size and edges[0] < center <= edges[-1]):
            raise ValueError(f'No bounded street gap at threshold {threshold}')
        left = offsets[edges[edges < center][-1]]
        right = offsets[edges[edges >= center][0]]
        print(f'March gray > {threshold}: edges {left:.1f}, {right:.1f} m, center {(left+right)/2:.1f} m, gap {right-left:.1f} m')
    return camera


def neighbor(march_camera, palace_camera):
    b = next(b for b in WORLD['buildings'] if b['id'] == 'palace-outbuilding.0.0')
    angle = b['bearing']
    basis = np.array([[np.cos(angle), np.sin(angle)], [-np.sin(angle), np.cos(angle)]])
    corners = np.array([[-1, 1], [1, 1], [1, -1], [-1, -1]])
    xz = b['at'] + (corners * [b['width'] / 2, b['depth'] / 2]) @ basis
    roof = ground(xz)
    roof[:, 1] = ground([b['at']])[0, 1] + 5.1
    print('Low neighbor roof, March:', project(roof, march_camera).round().astype(int).tolist())
    print('Low neighbor roof, Serai:', project(roof, palace_camera, CENTER).round().astype(int).tolist())
    print('Low neighbor base, Serai:', project(ground(xz), palace_camera, CENTER).round().astype(int).tolist())


def borders(image):
    traces = []
    for edge, start, end, slope, intercept in [('dark rim', 5, 200, -.30, 526), ('soil', 345, 610, -.48, 732)]:
        x = np.arange(start, end)
        y = np.rint(x * slope + intercept).astype(int)
        strip = image[y + np.arange(-20, 21)[:, None], x].astype(float)
        contrast = (strip[:-6] + strip[6:]) / 2 - strip[3:-3] if edge == 'dark rim' else strip[:-6] - strip[6:]
        peaks = contrast.argmax(axis=0)
        keep = contrast.max(axis=0) > 20
        y += peaks - 17
        for _ in range(3):
            line = np.polyfit(x[keep], y[keep], 1)
            keep &= np.abs(y - np.polyval(line, x)) < 6
        traces.append(np.array([[i, np.polyval(line, i)] for i in [start, end]]))
        print(f'Edge x={start}..{end}: {keep.sum()} columns, slope {line[0]:.3f}, intercept {line[1]:.1f}')
    return np.array(traces)


def fit(angle, origin, symmetric, traces):
    right = np.array([np.cos(angle), np.sin(angle)])
    front = np.array([-right[1], right[0]])
    shift = 0 if symmetric else 1.95
    half = 8.5 if symmetric else 6.5
    controls = [(-4.55 + shift, 11.5, 8.5), (4.55 + shift, 11.5, 8.5),
                (-4.55 + shift, .3, 8.5), (4.55 + shift, .3, 8.5),
                (half, 9.5, -8.5), (half, .25, -8.5), (-half, 9.5, 5.5), (-half, .3, 5.5)]
    def point(x, y, z):
        dx, dz = right * x + front * z
        return origin + [dx, y, dz]

    facade = np.array([point(*pt) for pt in controls])
    edges = ground([GARDEN + ALONG * s + ACROSS * v for v in (45.5, 24.4) for s in (-25, -12)])

    def errors(c):
        points = project(facade, c, CENTER) - CORNERS
        lines = project(edges, c, CENTER).reshape(2, 2, 2)
        dx, dy = (lines[:, 1] - lines[:, 0]).T
        gap = traces - lines[:, :1]
        return points, gap[:, :, 1] - (dy / dx)[:, None] * gap[:, :, 0]

    def loss(c):
        points, gap = errors(c)
        return np.r_[points.ravel(), gap.ravel() * .33, (c[1] - origin[1] - 7) * 8]

    start = origin[[0, 2]] + 24 * right + 75 * front
    camera = np.array([start[0], origin[1] + 7, start[1], .44 - angle + 2*np.pi, -.05, 1200, 0.])
    for _ in range(45):
        e = loss(camera)
        jac = np.column_stack([(loss(camera + d * 1e-6) - e) / 1e-6 for d in np.eye(7)[:6]])
        step = np.r_[np.linalg.lstsq(jac, e, rcond=None)[0], 0.]
        candidates = (camera - k * step for k in (1, .5, .25, .125, 0))
        best = min(candidates, key=lambda c: np.linalg.norm(loss(c)))
        if np.linalg.norm(camera - best) < 1e-6:
            break
        camera = best
    points, gap = errors(camera)
    x, y, z, yaw, pitch, focal, _ = camera
    print(f'Corners RMS {np.sqrt(np.mean(np.sum(points**2, axis=1))):.1f} px, road edges RMS {np.sqrt(np.mean(gap**2)):.1f} px')
    print(f'[{x:.4f},{y:.4f},{z:.4f}], yaw {yaw:.6f}, pitch {pitch:.6f}, fov {2*np.degrees(np.arctan(322/focal)):.5f}')
    if symmetric:
        print('Right wing check at 725,214:', project([point(half, 9.5, 5.5)], camera, CENTER).round(1))
    return camera


if __name__ == '__main__':
    march_camera = march()
    with Image.open(ROOT / 'archives/Beersheba_in_1917_03.jpg') as scan:
        traces = borders(np.asarray(scan.convert('L')))
    for site, angle, at in [('Original', 5.46057, [-436.08, 174.69]), ('c4f27f8', 5.45959, [-439.31, 178.2])]:
        for symmetric in (False, True):
            print(site, 'site,', 'two wings' if symmetric else 'one wing')
            camera = fit(angle, ground([at])[0], symmetric, traces)
    print('Fountain in old crop:', project(ground([GARDEN]), camera, CENTER).round(1))
    neighbor(march_camera, camera)
