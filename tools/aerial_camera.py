"""Estimate the Three.js camera for the full 1371 x 928 March 1917 aerial."""

import argparse
import json

import numpy as np

from aerial import CHECK, CONTROL, ROOT


CENTER = np.array([1371, 928]) / 2
GARDEN_CROSSINGS = {("civic-street", 1), ("market-road", 1)}


def ground_points(points, axis, heights):
    """Use the same triangle split as src/world.ts."""
    x, z = np.asarray(points).T
    i, j = np.searchsorted(axis, [x, z], side="right") - 1
    u = (x - axis[i]) / (axis[i + 1] - axis[i])
    v = (z - axis[j]) / (axis[j + 1] - axis[j])
    y = np.where(
        u + v <= 1,
        heights[j, i] * (1 - u - v) + heights[j, i + 1] * u + heights[j + 1, i] * v,
        heights[j + 1, i + 1] * (u + v - 1) + heights[j, i + 1] * (1 - v) + heights[j + 1, i] * (1 - u),
    )
    return np.column_stack((x, y, z))


def project(points, camera, center=CENTER):
    """Apply inverse YXZ rotation, then project to pixels measured from top left."""
    yaw, pitch, focal, roll = camera[3:]
    x, y, z = (points - camera[:3]).T
    right = x * np.cos(yaw) - z * np.sin(yaw)
    forward = -x * np.sin(yaw) - z * np.cos(yaw)
    down = forward * np.sin(pitch) - y * np.cos(pitch)
    depth = forward * np.cos(pitch) + y * np.sin(pitch)
    c, s = np.cos(roll), np.sin(roll)
    pixels = np.column_stack((right * c - down * s, right * s + down * c))
    return center + pixels * (focal / depth[:, None])


def fit_camera(points, pixels, weights, allow_roll=True):
    """Gauss-Newton fit of position, angles in radians, and focal length in pixels."""
    camera = np.array([-1300, 430, -870, -2.41, -0.195, 3700, 0.0])
    directions = np.eye(7) if allow_roll else np.eye(7)[:6]

    def residual(params):
        return ((project(points, params) - pixels) * weights[:, None]).ravel()

    for _ in range(50):
        errors = residual(camera)
        jac = np.column_stack([(residual(camera + d * 1e-6) - errors) / 1e-6 for d in directions])
        step = np.linalg.lstsq(jac, errors, rcond=None)[0] @ directions
        candidates = (camera - factor * step for factor in (1, .5, .25, .125, 0))
        best = min(candidates, key=lambda candidate: np.linalg.norm(residual(candidate)))
        if np.linalg.norm(camera - best) < 1e-7:
            return best
        camera = best
    raise RuntimeError("Camera fit did not converge")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--no-roll", action="store_true", help="Keep the camera roll at zero")
    args = parser.parse_args()
    world = json.loads((ROOT / "public/eras/1917/world.json").read_text(encoding="utf-8"))
    axis = np.array(world["axis"])
    heights = np.fromfile(ROOT / "public/eras/1917/ground.bin", "<i2").reshape(len(axis), len(axis)) / 100
    roads = {road["id"]: road["points"] for road in world["roads"]}
    observations = CONTROL + CHECK
    points = ground_points([roads[name][i] for name, i, _, _ in observations], axis, heights)
    pixels = np.array([[u, v] for _, _, u, v in observations])
    # Prioritize the two crossings beside the garden. All checks stay out of the fit.
    weights = np.array([3 if (name, i) in GARDEN_CROSSINGS else 1 for name, i, _, _ in CONTROL])
    n = len(CONTROL)
    camera = fit_camera(points[:n], pixels[:n], weights, allow_roll=not args.no_roll)
    x, y, z, yaw, pitch, focal, roll = camera
    fov = np.degrees(2 * np.arctan(CENTER[1] / focal))
    print(f"x {x:.5f} y {y:.5f} z {z:.5f} yaw {yaw:.7f} pitch {pitch:.7f} roll {roll:.7f} fov {fov:.5f}")
    distances = np.linalg.norm(project(points, camera) - pixels, axis=1)
    for label, errors in [("control", distances[:n]), ("check", distances[n:])]:
        print(f"{len(errors)} {label} points, median {np.median(errors):.2f} px, max {max(errors):.2f} px")
    garden = next(g for g in world["gardens"] if g["id"] == "civic-garden")
    corners = ground_points(garden["points"], axis, heights)
    print("Garden corners in pixels", project(corners, camera).round(1))


if __name__ == "__main__":
    main()
