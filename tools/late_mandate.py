"""Register late Mandate scans to the viewer's local ITM axes and fit the album lenses."""

import json
import shutil
from pathlib import Path

import cv2
import numpy as np
import pymupdf
from scipy.optimize import least_squares

from aerial_camera import ground_points, project
from mandate_map import strips

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "output/4b1-final/registration"
PUBLIC = ROOT / "public/photographs"
ARCHIVE = ROOT / "archives/mandate"
# (Street, first node) to pixels in the original north frame.
CROSSINGS = {
    ("civic-street", 1): [(380, 728), (499, 716), (620, 704), (741, 693), (857, 681), (978, 670), (1098, 657)],
    ("market-road", 1): [(508, 837), (631, 825), (750, 815), (869, 805), (990, 793), (1108, 782)],
    ("court-street", 2): [(490, 590), (611, 578), (731, 570), (850, 560), (969, 549), (1089, 540)],
    ("north-lane", 1): [(481, 467), (601, 456), (721, 447), (840, 440), (959, 432), (1079, 422)],
}
WITHHELD = {("market-road", 2), ("civic-street", 4), ("court-street", 6), ("north-lane", 1)}


def transform(h, xy):
    return cv2.perspectiveTransform(np.array([xy], float), h)[0]


def streets(world):
    roads = {r["id"]: r["points"] for r in world["roads"]}
    rows = [(pixel, roads[name][i], (name, i) not in WITHHELD)
            for (name, start), row in CROSSINGS.items() for i, pixel in enumerate(row, start)]
    px, metres, fit = zip(*rows)
    return np.array(px, float), np.array(metres), np.array(fit)


def affine(px, metres):
    return np.vstack([np.linalg.lstsq(np.c_[px, np.ones(len(px))], metres, rcond=None)[0].T, [0, 0, 1]])


def matches(first, second, ratio):
    sift = cv2.SIFT_create(contrastThreshold=.018)
    (a, da), (b, db) = [sift.detectAndCompute(im, None) for im in (first, second)]
    pairs = cv2.BFMatcher().knnMatch(da, db, k=2)
    indices = [(i.queryIdx, i.trainIdx) for i, j in pairs if i.distance < ratio * j.distance]
    return np.float64([(a[i].pt, b[j].pt) for i, j in indices]).transpose(1, 0, 2)


def stitch():
    # Remove both viewer tabs and the entire tooltip before any feature extraction.
    north = cv2.imread(str(ARCHIVE / "mandate-vertical-north-tegart.jpg"), 0)[:, 24:1530]
    south = cv2.imread(str(ARCHIVE / "mandate-vertical-south-tegart.jpg"), 0)[90:]
    cv2.imwrite(str(OUT / "south-cropped.png"), south)
    a, b = matches(south, north, .70)
    h, mask = cv2.findHomography(a, b, cv2.RANSAC, 2)
    if mask.sum() < 500:
        raise ValueError("Insufficient overlap")
    mosaic = cv2.warpPerspective(south, h, (north.shape[1], 1600))
    coverage = cv2.warpPerspective(np.ones(south.shape, np.float32), h, mosaic.shape[::-1])
    if np.any(coverage[950:] < 1):
        raise ValueError("Incomplete coverage")
    mosaic[:950] = north[:950]
    cv2.imwrite(str(OUT / "stitched.png"), mosaic)
    return mosaic, dict(inliers=int(mask.sum()), matches=len(a), croppedSouthToMosaic=h.tolist(),
                        medianPx=float(np.median(np.linalg.norm(transform(h, a) - b, axis=1))))


# Ground controls read on enlarged, grid-aligned prints. Undo this display rotation
# before solving for the lens on the unaltered scan.
FRAME_5093 = [
    [(290, 612), (393, 609), (494, 606), (592, 603), (690, 601), (789, 598), (887, 595)],
    [(393, 713), (493, 710), (591, 706), (690, 703), (789, 700), (887, 698)],
    [(394, 504), (494, 501), (593, 499), (692, 497), (791, 495), (888, 493)],
    [(395, 404), (495, 402), (594, 401), (692, 399), (792, 397), (891, 395)],
]
WIDE = [
    [(225, 535), (312, 532), (399, 528), (483, 525), (568, 522), (654, 519), (738, 515)],
    [(315, 616), (400, 612), (485, 608), (570, 605), (655, 601), (743, 597)],
    [(309, 445), (396, 441), (480, 438), (565, 436), (650, 434), (736, 432)],
    [(306, 357), (392, 355), (478, 354), (563, 354), (648, 353), (736, 351)],
]


def original(rows, center, rotation, scale):
    m = cv2.getRotationMatrix2D(center, rotation, scale)
    m[:, 2] += np.array([350, 650]) - center
    return cv2.transform(np.array([sum(rows, [])], float), cv2.invertAffineTransform(m))[0]


# At this scale a vertical photograph constrains ground scale much better than
# altitude. Fix the latter and solve for scale, position and orientation.
def fit_vertical(xyz, px, center, altitude):
    similarity = cv2.estimateAffinePartial2D(xyz[:, [0, 2]], px, ransacReprojThreshold=12)[0]
    x, z = cv2.invertAffineTransform(similarity) @ [*center, 1]
    angle = np.arctan2(similarity[1, 0], similarity[0, 0])
    focal = np.linalg.norm(similarity[:, 0]) * altitude

    def lens(params):
        east, south, roll, f = params
        return np.array([east, altitude, south, roll, -np.pi/2, f, 0])

    def error(params):
        return (project(xyz, lens(params), center) - px).ravel()

    return lens(least_squares(error, [x, z, angle, focal], loss="soft_l1", f_scale=3).x)


def fit_oblique(xyz, px, center, initial):
    def error(params):
        return (project(xyz, params, center) - px).ravel()

    return least_squares(error, initial, x_scale="jac", loss="soft_l1", f_scale=5,
                         bounds=([-2500, 40, -2500, -4, -1.55, 300, -.25],
                                 [2500, 1200, 2500, 4, -.03, 6000, .25])).x


def sample(world):
    axis = np.array(world["axis"])
    grid = ROOT / "public/eras" / world["era"] / "ground.bin"
    heights = np.fromfile(grid, "<i2").reshape(len(axis), len(axis)) / 100
    return lambda xy: ground_points(xy, axis, heights)


def inspect(im, xyz, pixels, lens, fit, name, roads, ground):
    center = np.array(im.shape[1::-1]) / 2
    predicted = project(xyz, lens, center)
    canvas = cv2.cvtColor(im, cv2.COLOR_GRAY2BGR)
    for road in roads:
        pts = np.array(road["points"])
        if np.max(abs(pts)) > 700:
            continue
        points = project(ground(pts), lens, center)
        if np.max(abs(points)) < 10000:
            cv2.polylines(canvas, [np.int32(points)], False, (200, 160, 0), 1, cv2.LINE_AA)
    for i, (p, q) in enumerate(zip(pixels, predicted)):
        color = (0, 170, 0) if fit[i] else (10, 40, 245)
        cv2.circle(canvas, tuple(np.rint(p).astype(int)), 4, color, 1)
        cv2.line(canvas, tuple(np.rint(p).astype(int)), tuple(np.rint(q).astype(int)), color, 2)
    cv2.imwrite(str(OUT / f"{name}-controls.jpg"), canvas)
    errs = np.linalg.norm(predicted-pixels, axis=1)
    print(name, "median fit / withheld px", np.median(errs[fit]).round(2), errs[~fit].round(2))
    return errs


# Local metres, image pixels.
TOWN = [
    ([-377.08, 188.66], [732, 644]), ([-384.43, 100.48], [978, 650]),
    ([-331.5, 141.34], [886, 687]), ([-445, 195], [741, 605]),
    ([-378, 140], [866, 645]), ([-327, 187], [737, 672]),
    ([-375, 239], [585, 641]), ([-276, 235], [563, 713]),
    ([-282, 138], [877, 706]), ([-230, 186], [737, 756]),
    ([-180, 233], [558, 807]), ([-131, 278], [350, 879]),
]
TOWN_CHECKS = [
    ([-225, 282], [400, 763]), ([-131, 179], [745, 870]),
]
CIVIC = [
    ([-377.08, 188.66], [376, 471]), ([-384.43, 100.48], [81, 385]),
    ([-331.5, 141.34], [307, 351]), ([-378, 140], [197, 408]),
    ([-327, 187], [451, 384]), ([-282, 138], [385, 281]),
    ([-233, 85], [342, 193]), ([-181, 133], [505, 189]),
    ([-179, 38], [302, 132]), ([-133, 81], [455, 128]),
]
CIVIC_CHECKS = [
    ([-230, 186], [564, 269]), ([-131, 179], [662, 180]),
]


def plates(world, report):
    mosaic, report["stitch"] = stitch()
    north, ground, fit = streets(world)
    px = north - [24, 0]
    yield "vertical", "mandate-vertical.png", mosaic, ground, px, fit, 1300
    with pymupdf.open(ROOT / "archives/19566.pdf") as pdf:
        p39 = np.array(strips(pdf, 498, 497, 496, 495).convert("L"))
        p40 = np.array(strips(pdf, 503, 506, 505).convert("L"))
    a, b = matches(cv2.equalizeHist(cv2.resize(mosaic, None, fx=.46, fy=.46,
                                              interpolation=cv2.INTER_AREA)), cv2.equalizeHist(p40), .8)
    to_page, mask = cv2.findHomography(a/.46, b, cv2.RANSAC, 3)
    if mask.sum() < 500:
        raise ValueError("Page 40 no longer matches the vertical")
    report["page40"] = dict(inliers=int(mask.sum()), mosaicToPrint=to_page.tolist())
    yield "town-plan", "19566-40.png", p40, ground, transform(to_page, px), fit, 1300
    yield "frame-5093", "19566-39.png", p39, ground, original(FRAME_5093, (965, 615), 37, 100/30), fit, 1300
    name = "mandate-aerial-wide-1945.jpg"
    wide = cv2.imread(str(ARCHIVE / name), 0)
    yield "wide", name, wide, ground, original(WIDE, (1040, 856), 136, 100/43), fit, 1300
    for key, name, controls, checks, initial in [
        ("tegart", "mandate-town-oblique-tegart.jpg", TOWN, TOWN_CHECKS, [310, 170, 215, 1.52, -.18, 1880, 0]),
        ("civic", "mandate-civic-oblique-garden.jpg", CIVIC, CIVIC_CHECKS, [-545, 162, 463, -.59, -.62, 1000, 0]),
    ]:
        rows = controls + checks
        metres, pixels = map(np.array, zip(*rows))
        yield key, name, cv2.imread(str(ARCHIVE / name), 0), metres, pixels, np.arange(len(rows)) < len(controls), initial


def check_grid():
    # Street pitch repeats. An entire block of translation can pass a junction
    # test. Match roof patterns against frame 5093 in the common mosaic grid.
    wide, frame, vertical = [cv2.imread(str(OUT / f"{key}-aligned.png"), 0)
                             for key in ("wide", "frame-5093", "vertical")]
    offsets = []
    for x, y in [(130, 330), (630, 350), (740, 635), (160, 630), (320, 700), (640, 975)]:
        tile = cv2.GaussianBlur(frame[y:y+245, x:x+245], (13, 13), 4)
        corr = cv2.matchTemplate(wide, tile, cv2.TM_CCOEFF_NORMED)
        _, score, _, (u, v) = cv2.minMaxLoc(corr)
        offsets.append([u-x, v-y, round(score, 3)])
        if score < .6 or np.hypot(u-x, v-y) > 30:
            raise ValueError(f"Wide aerial displaced near {x}, {y}")
    cv2.imwrite(str(OUT / "registration-check.jpg"),
                np.hstack([im[500:1060, 185:720] for im in (wide, frame, vertical)]))
    return offsets


def main():
    OUT.mkdir(exist_ok=True, parents=True)
    world = json.loads((ROOT / "public/eras/1930/world.json").read_text("utf8"))
    ground = sample(world)
    report = {"localMetres": "x = ITM E - 180200, z = 572400 - ITM N"}
    poses = {}
    for key, name, im, xy, px, fit, initial in plates(world, report):
        center = np.array(im.shape[1::-1]) / 2
        xyz = ground(xy)
        if isinstance(initial, int):
            h = affine(px[fit], xy[fit])
            lens = fit_vertical(xyz[fit], px[fit], center, initial)
        else:
            h = cv2.findHomography(px[fit], xy[fit])[0]
            lens = fit_oblique(xyz[fit], px[fit], center, initial)
        errors = np.linalg.norm(transform(h, px) - xy, axis=1)
        reprojection = inspect(im, xyz, px, lens, fit, key, world["roads"], ground)
        print("  withheld metres", errors[~fit].round(2))
        report[key] = dict(pixelToLocal=h.tolist(), observedPx=px.round(3).tolist(), localMetres=xy.tolist(),
                           withheld=np.flatnonzero(~fit).tolist(), errorsM=errors.round(3).tolist(),
                           cameraErrorsPx=reprojection.round(3).tolist())
        if key == "vertical":
            if max(errors[~fit]) > 5:
                raise ValueError("Street registration exceeds 5 m at a check crossing")
            for label, corners in {
                "fort": [[316, 830], [407, 820], [415, 917], [324, 925]],
                "garden": [[382, 743], [468, 734], [495, 751], [502, 814], [430, 822], [391, 787]],
            }.items():
                report[key][label] = transform(h, np.array(corners) - [24, 0]).round(2).tolist()
        to_grid = np.linalg.inv(report["vertical"]["pixelToLocal"]) @ h
        aligned = cv2.warpPerspective(im, to_grid, (1506, 1600))
        cv2.imwrite(str(OUT / f"{key}-aligned.png"), cv2.createCLAHE(2, (6, 6)).apply(aligned))
        if name.endswith(".jpg"):
            shutil.copyfile(ARCHIVE / name, PUBLIC / name)
        elif not cv2.imwrite(str(PUBLIC / name), im):
            raise OSError(name)
        x, y, z, yaw, pitch, focal, roll = lens
        poses[key] = dict(image=name, width=im.shape[1], height=im.shape[0], caption=0,
                          position=lens[:3].round(5).tolist(), yaw=round(yaw, 8), pitch=round(pitch, 8),
                          roll=round(roll, 8), fov=round(np.degrees(2*np.arctan(center[1]/focal)), 6))
    report["wide"]["patchDxDyPxCorrelation"] = check_grid()
    for name, data in [("residuals", report), ("poses", poses)]:
        (OUT / f"{name}.json").write_text(json.dumps(data, indent=2) + "\n", "utf8")


if __name__ == "__main__":
    main()
