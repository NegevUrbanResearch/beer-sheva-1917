"""Check the civic cameras at native resolution. Run node tools/civic.mjs first."""

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

from palace_camera import ACROSS, ALONG, GARDEN, ROOT, WORLD, ground, project

VIEWS = {v['id']: v for v in json.loads((ROOT / 'data/cameras.json').read_text('utf8'))}
BUILDINGS = {b['id']: b for b in WORLD['buildings']}


def pixels(view, points):
    v = VIEWS[view]
    center = np.array([v['width'], v['height']]) / 2
    focal = center[1] / np.tan(np.radians(v['fov']) / 2)
    camera = np.array([*v['position'], v['yaw'], v['pitch'], focal, v['roll']])
    return project(points, camera, center)


def building(b, points):
    c, s = np.cos(b['bearing']), np.sin(b['bearing'])
    return ground([b['at']]) + np.array(points) @ [[c, 0, s], [0, 1, 0], [-s, 0, c]]


def rms(residual):
    return np.linalg.norm(residual) / np.sqrt(len(residual))


def serai():
    b = BUILDINGS['government-palace']
    scale = np.array([b['width'] / 17, 12.2 / 11.5, b['depth'] / 17])
    corners = np.array([[-4.55, 11.5, 8.5], [4.55, 11.5, 8.5], [-4.55, .3, 8.5], [4.55, .3, 8.5],
                        [8.5, 9.5, -8.5], [8.5, .25, -8.5], [-8.5, 9.5, 5.5], [-8.5, .3, 5.5]])
    observed = [[1321, 548], [1656, 537], [1321, 1008], [1656, 1024],
                [1970, 649], [1970, 948], [1208, 646], [1208, 991]]
    error = pixels('palace', building(b, corners * scale)) - observed
    print(f'Palace fit RMS {rms(error):.1f} px')
    lines = [
        (-32.7, -22, 5, [(190, 1325), (365, 1276), (500, 1235), (730, 1167)]),
        (-46, -25, 15, [(880, 1450), (1550, 1125)]),
    ]
    for u, start, end, marks in lines:
        points = ground([GARDEN + u * ALONG + v * ACROSS for v in (start, end)])
        line = np.polyfit(*pixels('palace', points).T, 1)
        x, y = np.array(marks).T
        gap = np.polyval(line, x) - y
        print(f'Edge at u={u} vertical RMS {rms(gap):.1f} px, signed gaps {gap.round(1)}')
    house = BUILDINGS['garden-house.0.0']
    w, d = house['width'] / 2, house['depth'] / 2
    roof = building(house, [[-w, 5.5, d], [w, 5.5, d], [w, 5.5, -d]])
    print('Low house roof relative to scan:', (pixels('palace', roof) - [[725, 803], [1066, 806], [1150, 802]]).round(1))
    print('Same corner in panorama:', (pixels('garden', roof[:1]) - [2146, 869]).round(1))
    print('Fountain base in palace view:', pixels('palace', ground([GARDEN])).round(1))
    print('Pole tip in palace view:', pixels('palace', building(b, [[0, 16.88, 8.23]] * scale)).round(1))
    arches = building(b, np.array([[x, 2, 8.17] for x in (-2.84, 0, 2.84)]) * scale)
    print('Arch centers in fountain view:', pixels('fountain', arches).round(1))
    print('Palace roof center in March:', pixels('aerial', building(b, [[0, 10, 0]])).round(1))


def mosque():
    points = building(BUILDINGS['great-mosque'], [
        [-10, 7, 7.5], [-10, 7, -7.5], [-7.35, 5.18, 7.7], [-2.5, 5.18, 7.7],
        [2.35, 5.18, 7.7], [7.5, 6, 6.55], [9.98, 7, 7.52], [-2.5, 8.9, 0],
        [7.43, 17.1, -5.94], [7.43, 12.81, -5.94], [21.8, 5.45, 7.5],
        [7.43, 21.86, -5.94], [-2.5, 12.13, 0], [21.8, 5.45, -7.5]])
    awm = pixels('mosque-front', points)
    controls = [[141, 248], [65, 254], [181, 272], [244, 275], [305, 277], [365, 272],
                [393, 261], [200, 226], [290, 135], [289, 187], [539, 290]]
    print(f'B02016 fit RMS {rms(awm[:11] - controls):.1f} px')
    print('Reserved tip and dome errors:', (awm[11:13] - [[294, 81], [200, 181]]).round(1))
    portrait = pixels('portrait', points[[3, 4, 5, 6, 7, 8, 9, 10, 13]])
    marks = [[155, 1051], [286, 1048], [403, 1028], [464, 1003], [235, 966],
             [564, 745], [565, 858], [905, 1028], [958, 1049]]
    print(f'Portrait fit RMS {rms(portrait - marks):.1f} px')


def may():
    garden = next(g for g in WORLD['gardens'] if g['kind'] == 'garden')
    controls = [complex(*p) for p in garden['points'][:3]] + [complex(*GARDEN)]
    image = np.array([782+449j, 888+596j, 745+688j, 766+573j])
    marks = {'palace': 600+545j, 'residence': 955+443j, 'mosque': 774+290j, 'garden-house.0.0': 570+750j}
    for omit in (None, 0, 1, 2):
        keep = [i for i in range(4) if i != omit]
        k, t = np.polyfit(image[keep], np.array(controls)[keep], 1)
        print('May, omitted corner', omit, 'control RMS (m)', round(rms(k*image[keep]+t-np.array(controls)[keep]), 2))
        for name, point in marks.items():
            b = next(b for b in BUILDINGS.values() if name in (b['kind'], b['id']))
            estimated = k * point + t
            miss = abs(estimated - complex(*b['at']))
            print(f'  {name} {estimated.real:.1f}, {estimated.imag:.1f} miss {miss:.1f} m')


def contrast(path):
    with Image.open(path) as source:
        im = source.convert('L')
    v = VIEWS['palace']
    if im.size != (v['width'], v['height'] + v['caption']):
        raise ValueError(f'Expected a full native scan or canvas, got {im.size}')
    gray = np.asarray(im, dtype=float)
    gaps = []
    for radius in (6, 12, 20):
        diff = np.asarray(im.filter(ImageFilter.GaussianBlur(radius))) - gray
        for threshold in (12, 18, 24):
            dark = diff > threshold
            windows = [(110, 1030), (110, 1145), (1850, 1150), (1850, 1265)]
            rates = np.array([dark[y:y+95, x:x+420].mean() * 100 for x, y in windows])
            means = rates.reshape(2, 2).mean(axis=1)
            gaps.append(means[0] - means[1])
            if (radius, threshold) == (12, 18):
                print(path, 'left/right windows (%)', rates.round(1), 'means', means.round(1))
    print(f'Left minus right across nine settings {min(gaps):.1f} to {max(gaps):.1f} percentage points')


if __name__ == '__main__':
    serai()
    mosque()
    may()
    contrast(ROOT / 'archives/LOC-13709-00138u.tif')
    contrast(ROOT / 'output/civic/palace-render.png')
    for extra in sys.argv[1:]:
        contrast(Path(extra))
