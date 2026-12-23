"""Compare archive scans with the album's live cameras at native scan scale.

python tools/photo_diff.py
python tools/photo_diff.py garden-mosque station --grid 3 --out output/before
python tools/photo_diff.py garden-mosque --out output/before --reuse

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

# Read the JSON literal directly so a palette change cannot silently desync masks.
_passes = (ROOT / 'src/capture_passes.ts').read_text(encoding='utf8')
PALETTE, _ = json.JSONDecoder().raw_decode(_passes.split('export const PALETTE = ', 1)[1])


def encode_depth(meters):
    """RGB24, most significant byte first. Zero is sky, white is saturation."""
    mm = np.floor(np.clip(np.asarray(meters) * 1000, 0, 0xffffff) + .5).astype(np.uint32)
    return (mm[..., None] >> [16, 8, 0]).astype(np.uint8)


def decode_depth(rgb):
    """Axial view-space meters. Return zero for sky and saturated pixels."""
    mm = np.asarray(rgb, dtype=np.uint32) @ np.array([65536, 256, 1], dtype=np.uint32)
    return np.where(mm == 0xffffff, 0, mm) / 1000.


def diagnostics(folder, load):
    summary = {}
    if (folder / 'semantic.png').exists():
        rgb = np.asarray(load('semantic.png', Image.Resampling.NEAREST))
        counts = {name: int(np.all(rgb == color, axis=-1).sum()) for name, color in PALETTE.items()}
        summary['class_pixels'] = counts
        summary['unclassified_pixels'] = int(rgb.shape[0] * rgb.shape[1] - sum(counts.values()))
    if (folder / 'depth.png').exists():
        meters = decode_depth(load('depth.png', Image.Resampling.NEAREST))
        values = meters[meters > 0]
        if values.size:
            low, median, high = np.percentile(values, [2, 50, 98])
            summary['depth_m'] = dict(p02=low, median=median, p98=high, pixels=values.size)
            # Near is bright. Use a log ramp so the horizon does not hide street detail.
            ramp = np.log1p(meters) / np.log1p(high)
            preview = np.where(meters > 0, 255 - 230 * ramp.clip(0, 1), 0)
            Image.fromarray(preview.astype(np.uint8)).save(folder / 'depth-preview.png')
    if summary:
        (folder / 'diagnostics.json').write_text(json.dumps(summary, indent=2) + '\n')


REGIONS = {
    'serai-review': {'arcade': (45, 235, 260, 430)},
    'mosque-assembly': {'dome-and-minaret': (501, 67, 697, 355), 'court': (244, 348, 804, 467)},
    'market-shade': {'shop-row': (160, 41, 447, 123), 'verges': (0, 10, 500, 159)},
    'watering-place': {'well-and-trough': (94, 63, 353, 190)},
    'tegart': {'police-station': (640, 548, 834, 628), 'civic-quarter': (550, 556, 1049, 722)},
    'civic': {'mosque': (19, 276, 178, 412), 'garden': (208, 383, 535, 495)},
    'vertical': {'fort': (270, 779, 480, 979), 'garden': (341, 695, 501, 852),
                 'built-grid': (382, 297, 1196, 1065)},
    'wide': {'town': (794, 615, 1237, 1134)},
    'frame-5093': {'town': (810, 430, 1216, 857)},
    'town-plan': {'civic-grid': (139, 235, 614, 636)},
    'market-1938': {'khan': (2450, 1080, 2976, 1380), 'open-ground': (1990, 1260, 2920, 1570)},
    'allenby': {'bust-and-column': (226, 110, 298, 267), 'basin': (167, 267, 362, 326)},
    'mosque-skyline': {'civic-roofs': (54, 36, 249, 91), 'approach': (92, 83, 392, 188)},
    'hebron-road': {'khan': (830, 162, 1047, 293), 'road': (59, 543, 1049, 686)},
    'market-enclosure': {'khan': (822, 430, 1154, 578), 'blocks': (242, 175, 1080, 410)},
    'main-street': {'gables': (30, 259, 244, 448), 'fence': (40, 446, 385, 656),
                    'boulevard': (387, 318, 924, 615)},
    'market-air': {'khan': (2450, 1080, 2976, 1380), 'central-grid': (1000, 815, 2175, 1160),
                   'road-fork': (520, 1075, 1000, 1400)},
    'garden-mosque': {
        'plinth': (682, 815, 1320, 930),
        'gateway': (1330, 754, 1545, 940),
        'residence': (1670, 485, 2370, 884),
        'railings': (1580, 879, 2400, 1010),
    },
    'gateway': {'stone-piers': (637, 263, 760, 354)},
    'station': {
        'gable': (557, 256, 825, 413),
        'second-gable': (869, 375, 981, 486),
        'trackside': (530, 475, 991, 692),
    },
    'bridge': {'last-arch-and-bank': (196, 196, 451, 301)},
    'trestle': {'bents': (37, 189, 595, 256), 'east-bank': (404, 183, 635, 320)},
    'wadi': {'southern-blocks': (160, 20, 410, 154)},
    'arrival': {'east-row': (42, 241, 341, 397), 'west-row': (665, 211, 973, 404)},
    'aerial': {'hospital-blocks': (195, 620, 483, 725), 'market-blocks': (603, 511, 1065, 739)},
    'market': {'left-row': (0, 83, 212, 245), 'shop-arches': (365, 118, 640, 245)},
}


def normalized(gray):
    smooth = cv2.bilateralFilter(gray, 7, 28, 4)
    contrast = cv2.createCLAHE(clipLimit=1.5, tileGridSize=(8, 8)).apply(smooth)
    return cv2.GaussianBlur(contrast, (5, 5), 1.25)


def edges(gray):
    """Canny contours from the horizontal and vertical Sobel derivatives."""
    image = normalized(gray)
    dx = cv2.Sobel(image, cv2.CV_16S, 1, 0)
    dy = cv2.Sobel(image, cv2.CV_16S, 0, 1)
    return cv2.Canny(dx, dy, 40, 100, L2gradient=True)


def overlay(photo, scan, model):
    """Magenta scan, cyan model, white overlap on a dim scan."""
    rgb = np.stack([scan, model, np.maximum(scan, model)], axis=-1)
    return np.maximum(rgb, photo[:, :, None] // 5)


def chamfer(scan, model):
    """Symmetric mean nearest-edge distance within a crop. Empty evidence is unscored."""
    counts = [int(np.count_nonzero(mask)) for mask in (scan, model)]
    result = dict(scan_edges=counts[0], model_edges=counts[1], mean_px=None)
    if all(counts):
        def distance(a, b):
            field = cv2.distanceTransform(255 - b, cv2.DIST_L2, cv2.DIST_MASK_PRECISE)
            return float(field[a != 0].mean())
        a, b = distance(scan, model), distance(model, scan)
        result.update(scan_to_model_px=a, model_to_scan_px=b, mean_px=(a + b) / 2)
    return result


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


def annotate(gray, mask, label, color):
    h, w = gray.shape
    panel = Image.new('RGB', (w, h + 48), '#17202a')
    panel.paste(Image.fromarray(gray), (0, 24))
    draw = ImageDraw.Draw(panel)
    draw.text((4, 4), label, fill=color)
    for x, y, u, v, angle in line_angles(gray, max(16, w / 20))[:10]:
        draw.line((x, y + 24, u, v + 24), fill=color, width=2)
        draw.text(((x + u) / 2, (y + v) / 2 + 24), f'{angle:.0f}°',
                  anchor='mm', stroke_width=1, stroke_fill='black')
    peaks, gaps = peak_spacing(mask.mean(axis=0), min_distance=max(15, w // 24))
    for x in peaks:
        draw.line((x, h + 17, x, h + 32), fill=color)
    for x, gap in zip(peaks, gaps):
        draw.text((x + gap / 2, h + 37), str(gap), anchor='mm')
    return np.asarray(panel)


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

    def load(filename, method=Image.Resampling.LANCZOS):
        with Image.open(folder / filename) as canvas:
            if abs(canvas.height - canvas.width * size[1] / width) > 1:
                raise ValueError(f'{name} canvas aspect differs from the scan')
            return canvas.convert('RGB').resize(size, method).crop(frame)

    render, structural = load('canvas.png'), load('structural.png')
    gray = np.asarray(photo.convert('L'))
    flat = np.asarray(structural.convert('L'))
    scan, model = edges(gray), edges(flat)
    if not model.any():
        raise ValueError(f'{name} render has no edges')
    render.save(folder / 'render.png')
    diagnostics(folder, load)
    pair = Image.new('RGB', (width * 2, height))
    pair.paste(photo)
    pair.paste(render, (width, 0))
    pair.save(folder / 'comparison.png')
    Image.blend(photo.convert('RGB'), render, 0.5).save(folder / 'blend.png')
    Image.fromarray(overlay(gray, scan, model)).save(folder / 'overlay.png')
    scores = {}
    for key, box in {'frame': frame, **REGIONS.get(name, {})}.items():
        x, y, right, bottom = box
        roi = np.s_[y:bottom, x:right]
        scores[key] = dict(box=box, **chamfer(scan[roi], model[roi]))
        panels = [annotate(gray[roi], scan[roi], 'Scan   |   gaps in px', '#ff79dc'),
                  annotate(flat[roi], model[roi], 'Model   |   gaps in px', '#34f6ff')]
        Image.fromarray(np.vstack(panels)).save(folder / f'{key}-lines.png')
    (folder / 'scores.json').write_text(json.dumps(scores, indent=2) + '\n')
    for key, tile in tiles(photo, name, grid):
        tile.save(folder / f'{grid}x{grid}-{key}.png')
    print(name, camera['date'], folder / 'overlay.png', flush=True)


def check_baseline(before, after, activity=False):
    for file in ('structural.png', 'overlay.png', 'scores.json'):
        if (before / file).read_bytes() != (after / file).read_bytes():
            raise ValueError(f'{after / file} differs from baseline')
    with Image.open(before / 'canvas.png') as a, Image.open(after / 'canvas.png') as b:
        if a.size != b.size or a.mode != b.mode:
            raise ValueError(f'{after} capture dimensions or channels changed')
        delta = np.abs(np.asarray(a, dtype=np.int16) - np.asarray(b))
    changed = np.count_nonzero(delta.any(axis=2))
    print(f'{after.name}: normal pixels changed {changed}, maximum channel delta {delta.max()}')
    if activity and delta.max() > 1:
        mask = (delta > 1).any(axis=2)
        y, x = np.where(mask)
        print(f'{after.name} pixels above noise {len(x)}, bounds {x.min()},{y.min()} to {x.max()},{y.max()}')
        Image.fromarray(mask).save(after / 'activity.png')
    elif delta.max() > 1:
        raise ValueError(f'{after} exceeds one color level of render variation')


def main():
    cameras = json.loads((ROOT / 'data/cameras.json').read_text(encoding='utf8'))

    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('ids', nargs='*', help='camera IDs (default all public views)')
    parser.add_argument('--out', type=Path, default=ROOT / 'output/photo-diff')
    parser.add_argument('--grid', type=int, choices=(2, 3), default=2)
    parser.add_argument('--reuse', action='store_true', help='reprocess canvas.png and structural.png without Chrome')
    parser.add_argument('--era', default='1917')
    parser.add_argument('--baseline', type=Path, help='check structural and normal captures against a prior run')
    parser.add_argument('--activity', action='store_true', help='map normal changes but still require identical structure')
    args = parser.parse_args()
    if args.activity and not args.baseline:
        parser.error('--activity requires --baseline')
    views = {c['id']: c for c in cameras if c['public'] and c['era'] == args.era}
    if not views:
        parser.error('no public cameras for ' + args.era)
    ids = args.ids or list(views)
    if unknown := set(ids) - views.keys():
        parser.error('unknown camera IDs: ' + ', '.join(sorted(unknown)))
    out = args.out.resolve()
    if args.baseline and args.baseline.resolve() == out:
        parser.error('choose a separate output folder')
    if not args.reuse:
        subprocess.run(['node', 'tools/photo_capture.mjs', out, '--era', args.era, *ids], cwd=ROOT, check=True)
    for name in ids:
        compare(views[name], out / name, args.grid)
        if args.baseline:
            check_baseline(args.baseline / name, out / name, args.activity)


if __name__ == '__main__':
    main()
