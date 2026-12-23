import json
from pathlib import Path

import cv2
import numpy as np
import pymupdf

from mandate_map import palestine, strips


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "output/4a1-final/plans"
CONTROLS = [
    ("civic-street", 1, (119, 746), (125, 739)),
    ("civic-street", 2, (266, 744), (261, 740)),
    ("market-road", 1, (258, 884), (255, 867)),
    ("market-road", 4, (675, 893), (655, 871)),
    ("court-street", 3, (407, 605), (397, 610)),
    ("north-lane", 1, (278, 460), (266, 483)),
    ("north-lane", 3, (556, 468), (540, 488)),
    ("north-lane", 5, (838, 478), (799, 493)),
    ("south-west-road", 0, (422, 325), (403, 347)),
    ("central-lane", 0, (565, 328), (539, 347)),
]
CHECKS = [
    ("civic-street", 4, (547, 742), (526, 742)),
    ("garden-street", 1, (275, 603), (263, 610)),
    ("cross-town", 1, (697, 473), (668, 490)),
]


def register(roads, year):
    column = {1930: 2, 1928: 3}[year]
    nodes = {r["id"]: r["points"] for r in roads}
    pixels = np.array([r[column] for r in CONTROLS + CHECKS], float)
    metres = np.array([nodes[name][i] for name, i, *_ in CONTROLS + CHECKS])
    n = len(CONTROLS)
    matrix, used = cv2.estimateAffine2D(pixels[:n], metres[:n], ransacReprojThreshold=5)
    if matrix is None or used.sum() < 8:
        raise ValueError("Insufficient common street crossings")
    residuals = np.linalg.norm(cv2.transform(pixels[None], matrix)[0] - metres, axis=1)
    return matrix, residuals[:n], residuals[n:]


def deskew(image, garden, angle, pitch):
    theta = np.deg2rad(angle)
    c, s = np.cos(theta), np.sin(theta)
    basis = np.array([[c, s], [-s, c]]) * 140 / pitch
    matrix = np.column_stack((basis, [200, 800] - basis @ garden))
    return cv2.warpAffine(np.array(image), matrix, (1320, 1080), borderValue=(255, 255, 255))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    world = json.loads((ROOT / "public/eras/1930/world.json").read_text("utf8"))
    with pymupdf.open(ROOT / "archives/19566.pdf") as pdf:
        plates = [
            deskew(palestine(pdf), (523, 370), 37, 77),
            deskew(strips(pdf, 403, 402, 401), (326, 670), 38, 69),
        ]
    roads = json.loads((ROOT / "public/eras/1917/world.json").read_text("utf8"))["roads"]
    for column, plate in enumerate(plates, 2):
        year = 1930 if column == 2 else 1928
        matrix, errors, checks = register(roads, year)
        print(year, "fit errors (m)", errors.round(2), "withheld (m)", checks.round(2))
        inverse = cv2.invertAffineTransform(matrix)

        def project(points):
            return np.rint(cv2.transform(np.array([points], float), inverse)[0]).astype(np.int32)

        for road in world["roads"]:
            cv2.polylines(plate, [project(road["points"])], False, (14, 124, 145), 1)
        for b in world["buildings"]:
            if not b["id"].startswith("mandate-"):
                continue
            corners = cv2.boxPoints((b["at"], (b["width"], b["depth"]), np.rad2deg(b["bearing"])))
            cv2.polylines(plate, [project(corners)], True, (195, 37, 30), 2)
        for row in CHECKS:
            cv2.circle(plate, row[column], 6, (35, 60, 240), 2)
        cv2.imwrite(str(OUT / f"{year}.png"), cv2.cvtColor(plate, cv2.COLOR_RGB2BGR))


if __name__ == "__main__":
    main()
