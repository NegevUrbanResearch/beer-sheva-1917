"""Compare the Survey of Egypt trace with the aerial, dated 1 March 1917."""

import argparse
import json
from pathlib import Path

import numpy as np
import pymupdf
from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1]

CONTROL = [
    ("civic-street", 1, 666, 805),
    ("court-street", 1, 505, 817),
    ("north-lane", 2, 335, 719),
    ("wadi-lane", 2, 937, 688),
    ("north-lane", 3, 335, 670),
    ("southern-lane", 1, 1056, 638),
    ("court-street", 6, 463, 581),
    ("market-road", 5, 737, 572),
    ("market-road", 8, 688, 478),
    ("outer-lane", 1, 1170, 636),
    ("market-road", 1, 805, 742),
    ("court-street", 5, 474, 624),
    ("market-road", 2, 777, 696),
]
CHECK = [
    ("court-street", 2, 497, 762),
    ("civic-street", 4, 616, 657),
    ("market-road", 4, 749, 610),
    ("southern-lane", 2, 1031, 591),
]


def photograph(pdf):
    image = Image.new("RGB", (1371, 928))
    with pymupdf.open(pdf) as document:
        refs = {entry[0] for entry in document[32].get_images()}
        if not {452, 451} <= refs:
            raise ValueError("Expected the aerial on page 33 of 19566.pdf")
        for top, ref in [(0, 452), (464, 451)]:
            strip = pymupdf.Pixmap(document, ref)
            if (strip.width, strip.height, strip.n) != (1371, 464, 3):
                raise ValueError("Unexpected aerial image dimensions or channels")
            image.paste(Image.frombytes("RGB", (1371, 464), strip.samples), (0, top))
    return image


def fit(roads):
    origin = np.mean([roads[name][i] for name, i, _, _ in CONTROL], axis=0)
    rows, targets = [], []
    for name, i, u, v in CONTROL:
        x, y = roads[name][i] - origin
        rows.append([x, y, 1, 0, 0, 0, -u * x, -u * y])
        rows.append([0, 0, 0, x, y, 1, -v * x, -v * y])
        targets.extend([u, v])
    coefficients, _, rank, _ = np.linalg.lstsq(rows, targets, rcond=None)
    if rank < 8:
        raise ValueError("Control points do not determine a homography")
    translation = np.eye(3)
    translation[:2, 2] = -origin
    return np.append(coefficients, 1).reshape(3, 3) @ translation


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pdf", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    image = photograph(args.pdf)
    draw = ImageDraw.Draw(image)
    town = json.loads((ROOT / "data/town.json").read_text(encoding="utf-8"))
    roads = {road["id"]: road["points"] for road in town["roads"]}
    matrix = fit(roads)

    def project(point):
        u, v, w = matrix @ [*point, 1]
        return u / w, v / w

    for points in roads.values():
        draw.line([project(p) for p in points], fill="yellow")
    for plot in town["plots"]:
        draw.polygon([project(p) for p in plot["points"]], outline="cyan")
    for label, observations, colour in [("fit", CONTROL, "lime"), ("check", CHECK, "magenta")]:
        errors = []
        for name, i, u, v in observations:
            x, y = project(roads[name][i])
            errors.append(np.hypot(x - u, y - v))
            draw.line([(x, y), (u, v)], fill=colour, width=2)
            draw.ellipse((u - 4, v - 4, u + 4, v + 4), outline=colour, width=2)
            print(f"{label} {name}[{i}] ({x:.1f}, {y:.1f}) error {errors[-1]:.1f} px")
        print(f"{label} median {np.median(errors):.1f} px, max {max(errors):.1f} px")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    image.save(args.output)


if __name__ == "__main__":
    main()
