"""Compare fixed crops from two photo_diff.py runs and optional railway profiles.

python tools/photo_report.py output/1c-before output/1c-after
"""

import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

from photo_diff import REGIONS, ROOT

FONT = ImageFont.load_default(size=17)
INK = '#f4f1e8'
BACKGROUND = '#19232b'


def crops(before, after, views, names, filename, title):
    rows = []
    for name in names:
        folders = [before / name, after / name]
        scores = [json.loads((folder / 'scores.json').read_text()) for folder in folders]
        for key, box in REGIONS[name].items():
            images = [ROOT / 'public/photographs' / views[name]['image']]
            labels = [f'{name} / {key}']
            for folder, run in zip(folders, scores):
                score = run[key]
                if tuple(score['box']) != box or score['scan_edges'] != scores[0][key]['scan_edges']:
                    raise ValueError(f'{name} / {key} requires identical scan edges and crop bounds')
                images.append(folder / filename)
                mean = score['mean_px']
                labels.append('Unscored' if mean is None else f'{mean:.2f} px')
            width = 530
            h = round(width * (box[3] - box[1]) / (box[2] - box[0]))
            row = Image.new('RGB', (1620, h + 49), BACKGROUND)
            for i, (path, label) in enumerate(zip(images, labels)):
                x = 10 + i * 540
                with Image.open(path) as image:
                    row.paste(image.crop(box).resize((width, h), Image.Resampling.LANCZOS), (x, 34))
                ImageDraw.Draw(row).text((x, 7), label, fill=INK, font=FONT)
            rows.append(row)
    sheet = Image.new('RGB', (1620, 60 + sum(row.height for row in rows)), BACKGROUND)
    draw = ImageDraw.Draw(sheet)
    for i, heading in enumerate(['Archive', 'Before', 'After']):
        draw.text((10 + i * 540, 10), heading, fill='#ffc188', font=FONT)
    draw.text((10, 35), title, fill=INK, font=FONT)
    y = 60
    for row in rows:
        sheet.paste(row, (0, y))
        y += row.height
    sheet.save(after / ('comparison-' + filename))


def ramps(before, after):
    runs = [json.loads((folder / 'ramps.json').read_text()) for folder in (before, after)]
    sheet = Image.new('RGB', (1300, 84 + 162 * len(runs[0])), BACKGROUND)
    draw = ImageDraw.Draw(sheet)
    draw.text((16, 12), 'Road centerlines    /    Mean absolute height error on both approaches, 2 to 12 m from the crossing', font=FONT)
    draw.text((16, 42), 'Terrain in gray     /     Walking height in orange     /     Rendered surface in cyan     /     Vertical scale exaggerated', font=FONT)
    for row, (old, new) in enumerate(zip(*runs, strict=True)):
        if old['road'] != new['road']:
            raise ValueError('Roads differ between runs')
        low = min(p['terrain'] for p in old['section'])
        high = max(p['mesh'] for p in old['section'] + new['section'])
        for col, run in enumerate([old, new]):
            x, y = 16 + col * 650, 84 + row * 162
            name = 'After' if col else 'Before'
            label = f"{name}   /   {run['road']}     {run['error'] * 1000:.2f} mm"
            draw.text((x, y), label, fill=INK, font=FONT)
            for key, color, width in [('terrain', '#788492', 3), ('walking', '#ffa65a', 6), ('mesh', '#3ce8f1', 2)]:
                points = [(x + 25 * (p['s'] + 12), y + 140 - (p[key] - low) * 100 / (high - low))
                          for p in run['section']]
                draw.line(points, fill=color, width=width)
    sheet.save(after / 'comparison-ramps.png')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('before', type=Path)
    parser.add_argument('after', type=Path)
    parser.add_argument('--views', nargs='+', choices=REGIONS,
                        default=['garden-mosque', 'gateway', 'station', 'trestle'])
    parser.add_argument('--era', default='1917')
    args = parser.parse_args()
    cameras = json.loads((ROOT / 'data/cameras.json').read_text('utf8'))
    views = {v['id']: v for v in cameras if v['era'] == args.era and v['public']}
    metric = 'Symmetric Chamfer distance at native scan scale. Lower is closer. Crops resized for display.'
    crops(args.before, args.after, views, args.views, 'render.png', metric)
    crops(args.before, args.after, views, args.views, 'overlay.png', metric + '   Magenta = scan. Cyan = model. White = overlap.')
    if (args.after / 'ramps.json').exists():
        ramps(args.before, args.after)


if __name__ == '__main__':
    main()
