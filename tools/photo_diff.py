"""Compare archive scans with the album's live cameras at native scan scale.

python tools/photo_diff.py
python tools/photo_diff.py garden palace --grid 3 --out output/before
python tools/photo_diff.py garden palace --out output/before --reuse

On a grayscale crop, use line_angles(crop) for wall slopes. For post spacing
use peak_spacing(edges(crop).mean(axis=0)), or axis=1 for horizontal courses.
"""

import argparse
import json
import subprocess
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw
from skimage.feature import peak_local_max

ROOT = Path(__file__).resolve().parents[1]


def normalized(gray):
    contrast = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8)).apply(gray)
    return cv2.GaussianBlur(contrast, (5, 5), 1.25)


def edges(gray):
    """Canny contours from the horizontal and vertical Sobel derivatives."""
    image = normalized(gray)
    dx = cv2.Sobel(image, cv2.CV_16S, 1, 0)
    dy = cv2.Sobel(image, cv2.CV_16S, 0, 1)
    return cv2.Canny(dx, dy, 40, 100, L2gradient=True)


def overlay(photo, render):
    """Magenta scan, cyan model, white overlap on a dim scan."""
    scan, model = edges(photo), edges(render)
    rgb = np.stack([scan, model, np.maximum(scan, model)], axis=-1)
    return np.maximum(rgb, photo[:, :, None] // 5)


def line_angles(gray, min_length=40):
    """LSD segments (x1, y1, x2, y2, degrees), longest first, clockwise in [-90, 90)."""
    lines = cv2.createLineSegmentDetector().detect(normalized(gray))[0]
    if lines is None:
        return np.empty((0, 5))
    segments = lines.reshape(-1, 4)
    dx, dy = (segments[:, 2:] - segments[:, :2]).T
    length = np.hypot(dx, dy)
    angles = (np.degrees(np.arctan2(dy, dx)) + 90) % 180 - 90
    order = np.argsort(-length)
    return np.column_stack((segments, angles))[order[length[order] >= min_length]]


def peak_spacing(profile, min_distance=8, threshold_rel=0.35):
    """Return peak positions and successive gaps in a 1D signal, in pixels."""
    peaks = peak_local_max(np.asarray(profile), min_distance=min_distance,
                           threshold_rel=threshold_rel, exclude_border=False)
    positions = np.sort(peaks[:, 0])
    return positions, np.diff(positions)


def tiles(photo, name, grid):
    """Yield labeled tiles without covering or resampling any scan pixels."""
    w, h = photo.size
    for row in range(grid):
        for col in range(grid):
            x, y = col * w // grid, row * h // grid
            crop = photo.crop((x, y, (col + 1) * w // grid, (row + 1) * h // grid))
            tile = Image.new('RGB', (crop.width, crop.height + 24))
            tile.paste(crop, (0, 24))
            key = f'r{row + 1}c{col + 1}'
            ImageDraw.Draw(tile).text((5, 5), f'{name}  {key}  x={x} y={y}', fill='white')
            yield key, tile


def compare(camera, folder, grid):
    name = camera['id']
    width, height = camera['width'], camera['height']
    size = width, height + camera['caption']
    frame = (0, 0, width, height)
    with Image.open(ROOT / 'public/photographs' / camera['image']) as scan:
        if scan.size != size:
            raise ValueError(f'{name} expected scan {size}, found {scan.size}')
        photo = scan.crop(frame)
    with Image.open(folder / 'canvas.png') as canvas:
        if abs(canvas.height - canvas.width * size[1] / width) > 1:
            raise ValueError(f'{name} canvas aspect differs from the scan')
        render = canvas.convert('RGB').resize(size, Image.Resampling.LANCZOS).crop(frame)
    diff = overlay(np.asarray(photo.convert('L')), np.asarray(render.convert('L')))
    if diff[:, :, 1].max() != 255:
        raise ValueError(f'{name} render has no edges')
    render.save(folder / 'render.png')
    Image.fromarray(diff).save(folder / 'overlay.png')
    for key, tile in tiles(photo, name, grid):
        tile.save(folder / f'{grid}x{grid}-{key}.png')
    print(name, camera['date'], folder / 'overlay.png', flush=True)


def main():
    cameras = json.loads((ROOT / 'data/cameras.json').read_text(encoding='utf8'))
    views = {c['id']: c for c in cameras if c['public']}
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('ids', nargs='*', help='camera IDs (default all public views)')
    parser.add_argument('--out', type=Path, default=ROOT / 'output/photo-diff')
    parser.add_argument('--grid', type=int, choices=(2, 3), default=2)
    parser.add_argument('--reuse', action='store_true', help='reuse existing canvas.png files without opening Chrome')
    args = parser.parse_args()
    ids = args.ids or list(views)
    if unknown := set(ids) - views.keys():
        parser.error('unknown camera IDs: ' + ', '.join(sorted(unknown)))
    out = args.out.resolve()
    if not args.reuse:
        subprocess.run(['node', 'tools/photo_capture.mjs', out, *ids], cwd=ROOT, check=True)
    for name in ids:
        compare(views[name], out / name, args.grid)


if __name__ == '__main__':
    main()
