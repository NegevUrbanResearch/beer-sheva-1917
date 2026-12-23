"""After late_mandate.py and generation, compare occupied grid positions on three plates."""

import json
from collections import Counter

import cv2
import numpy as np
from shapely import Point, Polygon

from generate import ROOT, footprint, read_layer

OUT = ROOT / "output/4b1-final/registration"
# E0 is the garden in docs/mandate-map.md. M and N continue beyond A toward the railway.
ROWS = "NMABCDEFGHIJK"
GARDEN_E0 = np.array([-377, 189])
PITCH = np.array([68, 69])
STEP = 112
OFFSET = np.array([4.5, ROWS.index("E") + .5])


def grid():
    angle = read_layer("eras/1948")["bearing"]
    c, s = np.cos(angle), np.sin(angle)
    return np.array([[c, s], [-s, c]]) / PITCH[:, None]


def occupied(world):
    transform = grid()
    counts = Counter()
    for building in world["buildings"]:
        if building["kind"] in ("shed", "station", "waterTower"):
            continue
        col, row = np.rint(transform @ (building["at"] - GARDEN_E0)).astype(int)
        counts[f"{ROWS[ROWS.index('E') + row]}{col}"] += 1
    return counts


def landmarks(world):
    a, b, _, d = np.array(world["gardens"][0]["points"])
    c, s = (b - a) / np.linalg.norm(b - a)
    corners = world["config"]["atlas"]["garden"]["corners"]
    garden = Polygon(np.array(corners) @ [[c, s], [-s, c]] + (b + d) / 2)
    return {"fort": footprint(world["config"]["tegart"]), "garden": garden}


def main():
    world = json.loads((ROOT / "public/eras/1948/world.json").read_text("utf8"))
    vertical = json.loads((OUT / "residuals.json").read_text("utf8"))["vertical"]
    outlines = landmarks(world)
    counts = occupied(world)
    report = {
        "method": "Assign each non-railway building centre to the nearest grid centre. "
                  "Count partly built cells once. The separately drawn fort is excluded.",
        "grid": {"originE0": GARDEN_E0.tolist(), "pitchM": PITCH.tolist(),
                 "rows": ROWS, "bearing": read_layer("eras/1948")["bearing"]},
        "occupied": len(counts), "buildings": sum(counts.values()), "byCell": dict(sorted(counts.items())),
        "observedPointToModelPerimeterM": {
            name: [round(poly.exterior.distance(Point(p)), 2) for p in vertical[name]]
            for name, poly in outlines.items()
        },
    }
    (OUT / "blocks.json").write_text(json.dumps(report, indent=2) + "\n", "utf8")
    print(report["occupied"], "occupied grid cells,", report["buildings"], "building records")
    matrix = grid() * STEP
    local_to_grid = np.column_stack((matrix, STEP * OFFSET - matrix @ GARDEN_E0))
    warp = np.vstack((local_to_grid, [0, 0, 1])) @ vertical["pixelToLocal"]

    def pixels(coords):
        return np.rint((np.array(coords) - GARDEN_E0) @ matrix.T + STEP * OFFSET).astype(np.int32)

    for key in ("vertical", "wide", "town-plan"):
        source = cv2.imread(str(OUT / f"{key}-aligned.png"))
        plate = cv2.warpPerspective(source, warp, (13 * STEP, len(ROWS) * STEP))
        if key == "vertical":
            for b in world["buildings"]:
                if b["kind"] in ("shed", "station", "waterTower"):
                    continue
                color = (115, 255, 65) if b["id"].startswith("late-") else (0, 206, 255)
                cv2.polylines(plate, [pixels(footprint(b).exterior.coords)], True, color, 1, cv2.LINE_AA)
            for name, poly in outlines.items():
                cv2.polylines(plate, [pixels(poly.exterior.coords)], True, (238, 95, 251), 2)
                for point in pixels(vertical[name]):
                    cv2.circle(plate, point, 3, (255, 255, 255), -1)
        for j, row in enumerate(ROWS):
            for i in range(13):
                x, y = i * STEP, j * STEP
                cell = f"{row}{i-4}"
                cv2.rectangle(plate, (x, y), (x+STEP, y+STEP), (170, 126, 96), 1)
                color = (255, 255, 255) if cell in counts else (165, 165, 165)
                cv2.rectangle(plate, (x+1, y+1), (x+36, y+18), (42, 30, 24), -1)
                cv2.putText(plate, cell, (x+3, y+14), cv2.FONT_HERSHEY_SIMPLEX, .42, color, 1, cv2.LINE_AA)
        plate = cv2.copyMakeBorder(plate, 50, 0, 0, 0, cv2.BORDER_CONSTANT)
        label = {"vertical": "Stitch   |   Green: infill    Gold: inherited    Magenta: fort and garden    White dots: scan",
                 "wide": "Wide survey print, flight date unverified", "town-plan": "19566 p. 40, labelled 1948 (flight day unknown)"}
        cv2.putText(plate, f"{label[key]}    |    {len(counts)} occupied cells in white", (14, 32),
                    cv2.FONT_HERSHEY_SIMPLEX, .68, (244, 244, 244), 1, cv2.LINE_AA)
        cv2.imwrite(str(OUT / f"blocks-{key}.png"), plate)


if __name__ == "__main__":
    main()
