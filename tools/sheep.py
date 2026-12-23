"""Original CC0 1.0 market ewe, inferred from livestock trade, no imported assets.

blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/sheep.py
Build in centimetres. Export in metres with +X forward, +Y up, +Z right.
"""

import sys
from math import cos, sin, tau
from pathlib import Path
from random import Random

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from carriage import FORWARD, LEFT, SIDES, colors, ellipsoid, painted_mesh, section, tube, vertices

ROOT = Path(__file__).resolve().parents[1]
WOOL = (.76, .67, .50)
COAT = (.25, .092, .036)
HOOF = (.043, .026, .016)
EYE = (.014, .009, .005)


def fleece():
    profile = [(-46, 54, 5, 6), (-42, 54, 14, 13), (-35, 54, 20, 17),
               (-23, 54, 22, 19), (-8, 53, 23, 21), (8, 53, 22, 20),
               (23, 54, 21, 18), (32, 56, 19, 16), (39, 59, 14, 12), (43, 62, 6, 6)]
    sections = []
    for a, b in zip(profile, profile[1:]):
        for step in range(3):
            x, z, depth, width = [p+(q-p)*step/3 for p, q in zip(a, b)]
            sections.append((x, 0, z, depth, width))
    start = len(vertices)
    section(sections, WOOL, FORWARD, 32)
    rng = Random(1948)
    for i, vertex in enumerate(vertices[start:]):
        row, col = divmod(i, 32)
        t = tau*col/32
        tuft = rng.uniform(-.6, .65) + .42*cos(2.7*row+sin(3*t))*sin(10*t)
        vertex.z -= cos(t)*tuft
        vertex.y += sin(t)*tuft
        tint = .94 + .046*tuft + rng.uniform(-.045, .045)
        colors[start+i] = tuple(c*tint for c in WOOL)
    section([(-47, 0, 39, 2, 2), (-48, 0, 45, 5, 6), (-46, 0, 55, 6, 8),
             (-42, 0, 63, 5, 5)], WOOL)


def legs(side):
    y = 12.5*side
    for x in (-31, 31):
        for toe in SIDES:
            section([(x+1, y+toe*.98, 0, 3.3, .98), (x+1, y+toe*.98, 1.6, 3.5, 1.1),
                     (x, y+toe*.85, 4.3, 2.2, .96)], HOOF, sides=7)
        hock = x-6 if x < 0 else x+1
        cuff = (hock+x)/2
        section([(x, y, 3, 2.2, 1.8), (x-1.5, y, 7, 2.4, 2.1),
                 (hock, y, 17, 1.9, 1.8), (hock, y, 20, 2.8, 2.2),
                 (cuff, y, 24, 2.5, 2), (x, y, 28, 2.3, 1.8)], COAT, sides=8)
        section([(cuff, y, 24, 3.1, 2.6), (cuff+.3, y, 25, 3.7, 3.1),
                 (x, y, 28, 4.2, 3.8), (x+1, y, 31, 5, 4.5),
                 (x+1, y*.9, 39, 8 if x < 0 else 5, 6), (x, y*.72, 49, 10, 6),
                 (x, y*.6, 56, 7, 5)], WOOL)


def head():
    section([(24, 0, 49, 9, 9), (30, 0, 56, 12, 14), (33, 0, 62, 12.5, 14),
             (36, 0, 68, 12, 12), (40, 0, 75, 10, 10), (42, 0, 78, 8.5, 9),
             (43, 0, 82, 6, 6)], WOOL, sides=16)
    section([(37, 0, 78, 5, 6), (43, 0, 79, 9, 8), (48, 0, 79, 10, 8),
             (53, 0, 78, 9, 7), (58, 0, 75, 7, 5.7), (64, 0, 70, 4.7, 4.7),
             (66, 0, 69, 3.4, 3.5)], COAT, FORWARD, 16)
    ellipsoid((46, 0, 86), (7, 7, 3.5), WOOL)
    ellipsoid((65, 0, 70), (2.4, 4.2, 2.5), HOOF)
    for side in SIDES:
        section([(x, y*side, z, a, b) for x, y, z, a, b in [
            (44, 5, 82, 2, 2), (43, 10, 82, 3.4, 1.8), (42, 15, 79, 3.7, 1.8),
            (41, 19, 74, 2.5, 1.6), (41, 20, 71, .9, .7)]], COAT, LEFT*side)
        ellipsoid((52, 7.1*side, 80), (1.85, .86, 1.2), HOOF)
        ellipsoid((52.6, 7.7*side, 80.2), (1.1, .55, .85), EYE)
        ellipsoid((53.1, 8.1*side, 80.5), (.24, .17, .24), WOOL, 5)
        ellipsoid((66.7, 2.1*side, 70.6), (.52, .76, .67), EYE, 6)
        tube([(66, 3*side, 67.8), (63, 4.1*side, 68), (60, 4.4*side, 69.8)], .26, HOOF)


bpy.ops.wm.read_factory_settings(use_empty=True)
fleece()
head()
for s in SIDES:
    legs(s)
ewe = painted_mesh("Sheep")
ewe.data.materials[0].name = "Fleece and coat"
ewe["reconstruction"] = "Inferred market ewe, original CC0 1.0"
for x in (-.31, .31):
    for y in (-.125, .125):
        assert min(v.co.z for v in ewe.data.vertices if abs(v.co.x-x) < .05 and abs(v.co.y-y) < .03) == 0
bpy.ops.export_scene.gltf(filepath=str(ROOT/"public/models/sheep.glb"), export_format="GLB",
                          export_vertex_color="ACTIVE", export_yup=True, export_extras=True,
                          export_cameras=False, export_animations=False)
