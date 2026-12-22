import json
import math
from pathlib import Path

import numpy as np
from pyproj import Transformer


DATA = json.loads((Path(__file__).resolve().parents[1] / "data/controls.json").read_text("utf-8"))
ITM = Transformer.from_crs(4326, 2039, always_xy=True)


def target(point: dict) -> complex:
    coordinates = [complex(*ITM.transform(lon, lat)) for lon, lat in point["lonlat"]]
    return sum(coordinates) / len(coordinates)


def fit(points: list[dict]) -> tuple[complex, complex]:
    """Fit E + iN = factor * (u - iv) + origin, preserving angles and aspect ratio."""
    pixels = [complex(u, -v) for u, v in (p["pixel"] for p in points)]
    matrix = np.column_stack((pixels, np.ones(len(points))))
    solution, _, rank, _ = np.linalg.lstsq(matrix, [target(p) for p in points], rcond=None)
    if rank < 2:
        raise ValueError("Registration requires distinct map positions")
    return complex(solution[0]), complex(solution[1])


FACTOR, ORIGIN = fit(DATA["fit"])


def baseline(u: float, v: float) -> complex:
    return FACTOR * complex(u, -v) + ORIGIN


ANCHOR = DATA["east_anchor"]
SHIFT = target(ANCHOR) - baseline(*ANCHOR["pixel"])
START, END = DATA["blend_u"]


def project(u: float, v: float) -> tuple[float, float]:
    """Return EPSG:2039 easting and northing in metres from native scan pixels."""
    fraction = min(1.0, max(0.0, (u - START) / (END - START)))
    position = baseline(u, v) + fraction * SHIFT
    return position.real, position.imag


def report() -> None:
    bar = DATA["scale_bar"]
    length = abs(baseline(*bar["zero"]) - baseline(*bar["km"]))
    print(f"Baseline {abs(FACTOR):.6f} m/px, rotation {np.angle(FACTOR, deg=True):.3f} degrees")
    print(f"Printed 1 km bar on baseline measures {length:.1f} m ({length / 10 - 100:+.2f}%)")
    print(f"Shift across columns {START} to {END}: E {SHIFT.real:+.1f} m, N {SHIFT.imag:+.1f} m")
    print(f"Horizontal scale inside blend: {abs(FACTOR + SHIFT / (END - START)):.6f} m/px")
    print("Role          Name           Target E  Target N   Final E   Final N     dE     dN  Final  Base (m)")
    errors = {}
    for role in ("fit", "west_checks", "east_anchor", "east_checks", "hypotheses"):
        errors[role] = []
        points = [ANCHOR] if role == "east_anchor" else DATA[role]
        for point in points:
            actual = target(point)
            raw = baseline(*point["pixel"])
            estimate = complex(*project(*point["pixel"]))
            delta = estimate - actual
            errors[role].append(abs(delta))
            print(f"{role:13} {point['name']:12} {actual.real:9.1f} {actual.imag:9.1f} "
                  f"{estimate.real:9.1f} {estimate.imag:9.1f} "
                  f"{delta.real:6.1f} {delta.imag:6.1f} {abs(delta):6.1f} {abs(raw - actual):6.1f}")
    errors["east_before"] = [abs(baseline(*p["pixel"]) - target(p)) for p in [ANCHOR, *DATA["east_checks"]]]
    for role in ("fit", "west_checks", "east_before", "east_checks"):
        distances = errors[role]
        rmse = math.sqrt(np.mean(np.square(distances)))
        print(f"{role}, n={len(distances)}, radial RMSE = {rmse:.1f} m")


if __name__ == "__main__":
    report()
