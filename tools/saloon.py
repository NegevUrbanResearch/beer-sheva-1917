"""Original CC0 1.0 four-door 1940s saloon. All dimensions and finishes inferred.

blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/saloon.py
Build in centimetres. Export in metres with +X forward, +Y up, +Z right.
"""

import sys
from math import cos, pi, sin, tau
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from carriage import FORWARD, LEFT, SIDES, colors, ellipsoid, faces, painted_mesh, section, tube, vertices

ROOT = Path(__file__).resolve().parents[1]
PAINT = (.175, .037, .027)
WING = (.112, .021, .019)
GASKET = (.016, .012, .011)
TYRE = (.032, .029, .026)
CHROME = (.59, .59, .54)
LEATHER = (.17, .075, .036)
WHEELS = [(x, side*70.5) for x in (-133, 133) for side in SIDES]
HANDLES = (-86, -11)


def mesh(name, roughness, metal=0, alpha=1):
    obj = painted_mesh(name)
    obj['reconstruction'] = 'Inferred 1940s saloon, original CC0 1.0'
    material = obj.data.materials[0]
    material.name = name
    shader = material.node_tree.nodes['Principled BSDF']
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Metallic'].default_value = metal
    if alpha < 1:
        shader.inputs['Alpha'].default_value = alpha
        material.surface_render_method = 'DITHERED'
        material.use_transparency_overlap = False
    return obj


def loft(rings, color, caps=True):
    start = len(vertices)
    n = len(rings[0])
    for ring in rings:
        offset = len(vertices)
        vertices.extend(Vector(p) for p in ring)
        colors.extend([color]*n)
        if offset > start:
            for i in range(n):
                a, b = offset+i, offset+(i+1)%n
                faces.append((a-n, b-n, b, a))
    if caps:
        faces.append(tuple(reversed(range(start, start+n))))
        faces.append(tuple(range(offset, offset+n)))


def shell(levels, color, caps=True):
    rings = []
    for z, rear, front, w, radius in levels:
        ring = []
        for i, (x, y) in enumerate([(front-radius, w-radius), (rear+radius, w-radius),
                                     (rear+radius, radius-w), (front-radius, radius-w)]):
            for step in range(5):
                t = i*pi/2 + step*pi/8
                ring.append((x+radius*cos(t), y+radius*sin(t), z))
        rings.append(ring)
    loft(rings, color, caps)


def disc(x, y, profile, color):
    side = 1 if y > 0 else -1
    section([(x, y+side*d, 35, r, r) for d, r in profile], color, side*LEFT, 40)


def tyres():
    for x, y in WHEELS:
        disc(x, y, [(-9, 23), (-9.25, 28), (-8, 32.5), (-6, 34.6), (-4, 35),
                    (4, 35), (6, 34.6), (8, 32.5), (9.25, 28), (9, 23)], TYRE)
        disc(x, y, [(9.1, 25), (9.5, 25.4), (9.5, 26.6), (9.1, 27)], (.6, .54, .44))
    rubber = mesh('Rubber', .9)
    for x, y in WHEELS:
        assert abs(min(v.co.z for v in rubber.data.vertices
                       if abs(v.co.x-x/100) < .36 and abs(v.co.y-y/100) < .10)) < .00001


def wings(x, side):
    rings = []
    front = x > 0
    for i in range(33):
        t = -.15+(pi+.30)*i/32
        arc = sin(t)
        extension = (21 if front else 14) + (13 if cos(t) > 0 else 5)
        top = 44 + (6 if front else 0)
        inner = x+39*cos(t)
        outer = x+(39+extension)*cos(t)
        low = 35+39*arc
        high = 41+top*arc
        cross = [(inner, 54, low), (inner, 85, low), (inner, 88, low+1),
                 (.90*inner+.10*outer, 89, low+3),
                 (.5*inner+.5*outer, 88, .5*(low+high)+1),
                 (.14*inner+.86*outer, 85, high-2), (outer, 79, high+1),
                 (outer, 69, high+3), (outer, 57, high+2), (outer, 40, high-2),
                 (inner, 40, low)]
        ring = [(a, b*side, c) for a, b, c in cross]
        rings.append(ring if side < 0 else ring[::-1])
    loft(rings, WING)


def chassis():
    shell([(15, -107, 104, 49, 13), (17, -112, 110, 57, 13),
           (25, -122, 120, 59, 14), (30, -128, 127, 59, 14)], GASKET)
    for x in (-133, 133):
        tube([(x, -72, 35), (x, -50, 25), (x, 50, 25), (x, 72, 35)], 5.3, GASKET, 12)
    ellipsoid((-133, 0, 25), (14, 13, 11), GASKET, 12)
    tube([(131, -29, 32), (94, -45, 15), (-96, -45, 15), (-134, -45, 35),
          (-170, -45, 23), (-219, -46, 21)], 2.8, (.065, .057, .048), 10)


def doors():
    shell([(27, -187, 185, 52, 22), (29, -199, 196, 58, 23),
           (38, -211, 201, 59, 25), (61, -210, 200, 59, 28),
           (73, -202, 192, 59, 30), (80, -197, 172, 58, 32)], WING)
    shell([(74, -202, -125, 57, 30), (78, -202, -125, 69, 27), (85, -196, -125, 73, 27)], PAINT)
    shell([(28, -91, 89, 68, 10), (32, -94, 92, 74, 12), (45, -95, 95, 76, 10),
           (56, -99, 95, 76, 11), (66, -107, 95, 76, 13), (73, -118, 95, 76, 15),
           (77, -133, 94, 76, 17), (81, -160, 93, 75.8, 20), (85, -197, 92, 75.4, 27),
           (94, -187, 90, 74, 20), (105, -167, 81, 71, 15), (109, -162, 72, 69, 16)], PAINT)
    shell([(77, 64, 208, 44, 25), (85, 54, 208, 47, 20), (95, 58, 206, 45, 18),
           (103, 61, 200, 39, 16), (108, 65, 182, 34, 17), (111, 72, 123, 13, 10)], PAINT)
    shell([(30, -102, 99, 83, 14), (33, -102, 99, 85, 15), (36, -101, 97, 84, 15)], GASKET)
    for side in SIDES:
        for x in (-133, 133):
            wings(x, side)
        for x in (-23, 66, -112):
            tube([(x, side*71.4, 104), (x, side*74.5, 94), (x, side*76.1, 77),
                  (max(x, -90), side*76.1, 45), (max(x, -89), side*74.4, 34)], .48, GASKET)
        for x in HANDLES:
            ellipsoid((x, 74.9*side, 92), (3.4, 1, 2.1), GASKET)
        for i in range(3):
            tube([(-86, (77+i*2.4)*side, 36.3), (84, (77+i*2.4)*side, 36.3)], .46, TYRE)
        for i in range(11):
            x = 94+i*4.1
            tube([(x, 46.6*side, 90), (x+2, 45*side, 95), (x+3, 43*side, 98)], .81, GASKET)
    shell([(41, 156, 201, 64, 12), (57, 155, 200, 70, 15),
           (76, 156, 198, 68, 15), (81, 161, 190, 64, 12)], WING)
    for x in (-133, 133):
        for side in SIDES:
            tube([(155*side, 42*x/133, 38), (220*side, 46*x/133, 42)], 2.7, TYRE)


def pillars(side):
    section_points = [(2.5, -2.5), (2.5, -.5), (2.2, 0), (1.8, 0),
                      (-1.8, 0), (-2.2, 0), (-2.5, -.5), (-2.5, -2.5)]
    rings = []
    for x, y, z in [(-23, 70, 108), (-24, 63, 148)]:
        ring = [(x+dx, side*(y+dy), z) for dx, dy in section_points]
        rings.append(ring if side > 0 else ring[::-1])
    loft(rings, PAINT)

    def corner(x, y, r, end, edge):
        arc = [(x+end*r*cos(i*pi/12), y+r*sin(i*pi/12)) for i in range(7)]
        profile = arc + [(edge, y+r)]
        return [(a+end, b+1) for a, b in profile] + [(a-3*end, b-3) for a, b in reversed(profile)]

    for end, bottom, top in [(1, (59, 53, 16, 56), (29, 48, 14, 26)),
                             (-1, (-145, 53, 16, -125), (-108, 48, 14, -98))]:
        rings = []
        for z, corners in [(108, bottom), (148, top)]:
            ring = [(x, y*side, z) for x, y in corner(*corners[:3], end, corners[3])]
            rings.append(ring if end*side > 0 else ring[::-1])
        loft(rings, PAINT)


def cabin():
    shell([(144, -121, 45, 62, 13), (148, -126, 44, 64, 15), (152, -123, 41, 62, 17),
           (157, -113, 35, 57, 20), (161, -98, 20, 43, 26), (162, -85, 6, 27, 22)], PAINT)
    shell([(96, -170, 79, 66, 20), (103, -164, 78, 70, 18),
           (108, -162, 74, 70, 16)], PAINT)
    shell([(106, -164, 77, 70, 16), (109, -163, 76, 70, 16), (111, -161, 74, 69, 16)], PAINT)
    for side in SIDES:
        pillars(side)
        tube([(-101, side*68, 108), (-92, side*62, 148)], 2.1, PAINT, 10)
    tube([(75, 0, 109), (43, 0, 147)], 1.25, PAINT)
    shell([(106, 39, 67, 60, 8), (113, 35, 64, 60, 9)], LEATHER)
    for x in (-114, -27):
        shell([(68, x-2, x+43, 57, 12), (77, x-4, x+43, 60, 11), (82, x-4, x+40, 56, 10)], LEATHER)
        shell([(77, x, x+14, 56, 6), (110, x-8, x+5, 58, 6), (117, x-9, x+3, 55, 5)], LEATHER)
    tube([(50, -35, 103), (21, -35, 116)], 1.55, GASKET)
    rim = [(21+6*sin(i*tau/28), -35+15*cos(i*tau/28), 116+13*sin(i*tau/28)) for i in range(29)]
    for a, b in zip(rim, rim[1:]):
        tube([a, b], 1.14, GASKET)
    for i in (0, 10, 18):
        tube([rim[i], (21, -35, 116)], .8, GASKET)
    mesh('Coachwork', .39, .1)
    shell([(109, -161, 75, 69, 16), (147, -122, 43, 62, 14)], (.24, .32, .32), caps=False)
    mesh('Glass', .21, alpha=.36)


def trim():
    for x, y in WHEELS:
        disc(x, y, [(8.9, 19), (9.6, 20.5), (9.6, 22.5), (8.8, 23.5)], CHROME)
        disc(x, y, [(9.6, 19.9), (10.4, 18.5), (9.8, 13.5), (9.7, 4)], PAINT)
        disc(x, y, [(10, 12), (11, 13), (13, 11.8), (14.6, 7), (15, 1)], CHROME)
        for i in range(10):
            t = i*tau/10
            ellipsoid((x+16.8*cos(t), y*1.147, 35+16.8*sin(t)), (1.2, .6, 1.2), TYRE, 6)
    for side in SIDES:
        tube([(-151, side*70, 107), (58, side*70, 107)], 1.2, CHROME)
        tube([(-110, side*63, 147), (32, side*63, 147)], 1, CHROME)
        tube([(-87, side*85, 33), (85, side*85, 33)], .77, CHROME)
        for x in HANDLES:
            tube([(x, 72*side, 92), (x, 78*side, 92)], 1.35, CHROME)
            tube([(x, 78*side, 92), (x+12, 78*side, 92)], 1.17, CHROME)
        for x in (-133, 133):
            rim = [(x+40*cos(t), 88*side, 36+40*sin(t)) for t in
                   [-.13+(pi+.26)*i/22 for i in range(23)]]
            for a, b in zip(rim, rim[1:]):
                tube([a, b], .68, CHROME)
        tube([(45, side*70, 109), (49, side*83, 121)], .95, CHROME)
        tube([(48, side*83, 121), (50, side*83, 121)], 5.2, CHROME, 18)
        tube([(75, side*32, 110), (61, side*18, 127)], .7, TYRE)
        tube([(66, side*14, 121), (55, side*24, 134)], .64, TYRE)
        for end in SIDES:
            section([(end*x, side*y, 42, h, w) for x, y, h, w in [
                (223, 0, 5, 3.8), (222, 55, 5, 3.8), (219, 72, 5, 3.8),
                (211, 81, 4.5, 3.5), (199, 82, 3, 2)]], CHROME, side*LEFT)
            ellipsoid((end*222, 47*side, 43), (5, 3, 12), CHROME)
        y = side*63
        section([(x, y, z, r, r) for x, z, r in [
            (147, 82, 8), (173, 79, 15), (189, 77, 14), (196, 77, 12)]], WING, FORWARD, 24)
        tube([(196, y, 77), (199, y, 77)], 12, CHROME, 24)
        ellipsoid((199, y, 77), (2, 10.5, 10.5), (.96, .84, .55), 20)
        ellipsoid((-202, side*44, 64), (11, 5, 8), WING)
        ellipsoid((-211, side*44, 64), (3.6, 4, 7), CHROME)
        ellipsoid((-213, side*44, 64), (3, 3.2, 6), (.53, .015, .007))
    shell([(45, 200, 208, 30, 3), (56, 200, 210, 38, 4), (83, 200, 210, 38, 4),
           (94, 201, 208, 31, 3)], GASKET)
    for i in range(10):
        z = 50+i*4.5
        width = 39-.023*(z-70)**2
        tube([(208, -width, z), (213, 0, z), (208, width, z)], .96, CHROME, 8)
    tube([(212, 0, 48), (214, 0, 84), (207, 0, 98), (198, 0, 104)], 1.8, CHROME)
    tube([(198, 0, 104), (182, 0, 108), (121, 0, 111), (74, 0, 111)], .85, CHROME)
    ellipsoid((191, 0, 108), (9, 1.6, 2.9), CHROME)
    shell([(47, -214, -209, 20, 2), (59, -214, -209, 20, 2)], TYRE)
    tube([(-208, 0, 69), (-215, 0, 69)], 3.2, CHROME, 14)
    tube([(-215, -7, 69), (-215, 7, 69)], 1.16, CHROME)
    mesh('Metal', .34, .48)


bpy.ops.wm.read_factory_settings(use_empty=True)
tyres()
chassis()
doors()
cabin()
trim()
bpy.ops.export_scene.gltf(filepath=str(ROOT/"public/models/saloon.glb"), export_format="GLB",
                          export_vertex_color="ACTIVE", export_yup=True, export_extras=True,
                          export_cameras=False, export_animations=False)
