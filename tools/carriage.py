"""Blender 5.3. Waiting carriage after LOC 13709, frame 139. Dimensions and colors inferred."""

from math import cos, sin, tau
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[1]
UP = Vector((0, 0, 1))
LEFT = Vector((0, 1, 0))
FORWARD = Vector((1, 0, 0))
SIDES = (-1, 1)
vertices, faces, colors = [], [], []
iron = (0.033, 0.031, 0.029)
leather = (0.067, 0.032, 0.018)
brass = (0.63, 0.39, 0.114)
paint = (0.033, 0.062, 0.066)
velvet = (0.20, 0.033, 0.017)
ash = (0.34, 0.178, 0.064)
hair = (0.062, 0.047, 0.039)
skin = (0.352, 0.155, 0.076)
coat = (0.085, 0.102, 0.098)
linen = (0.52, 0.39, 0.25)


def section(rows, color, axis=UP, sides=10):
    """Centres and radii in cm."""
    a = Vector(axis).normalized()
    u = (LEFT if abs(a.y) < 0.9 else UP).cross(a).normalized()
    v = a.cross(u)
    start = len(vertices)
    for x, y, z, r, w in rows:
        point = Vector((x, y, z))
        n = len(vertices)
        for i in range(sides):
            t = tau*i/sides
            vertices.append(point + u*(r*cos(t)) + v*(w*sin(t)))
            colors.append(color)
            if n > start:
                j, k = n+i, n+(i+1)%sides
                faces.append((j-sides, k-sides, k, j))
    faces.append(tuple(reversed(range(start, start+sides))))
    faces.append(tuple(range(n, n+sides)))


def tube(points, radius, color, sides=6):
    axis = Vector(points[-1]) - Vector(points[0])
    section([(*point, radius, radius) for point in points], color, axis, sides)


def ellipsoid(center, radii, color, sides=8):
    x, y, z = center
    a, b, c = radii
    section([(x, y, z+c*sin(t), a*cos(t), b*cos(t)) for t in (-1.42, -0.72, 0, 0.72, 1.42)],
            color, sides=sides)


def horse(y, stagger, grey):
    start = len(vertices)
    base = len(faces)
    section([(x, y, z, r, w) for x, z, r, w in [
        (66, 119, 9, 10), (72, 119, 20, 18), (84, 118, 28, 25), (98, 120, 30, 28),
        (120, 117, 27, 25), (143, 112, 30, 29), (167, 112, 32, 31), (185, 116, 34, 30),
        (199, 120, 32, 27), (217, 119, 23, 22), (226, 118, 15, 17), (231, 118, 7, 10)
    ]], grey, FORWARD, 16)
    section([(x, y, z, r, w) for x, z, r, w in [
        (205, 109, 19, 18), (209, 125, 26, 22), (214, 142, 28, 17), (224, 153, 23, 14),
        (234, 164, 21, 12), (242, 173, 16, 10), (251, 179, 11, 8), (254, 182, 5, 5)
    ]], grey, sides=14)
    section([(x, y, z, r, w) for x, z, r, w in [
        (287, 121, 6, 6), (287, 127, 11, 9), (285, 134, 11, 9),
        (277, 143, 11, 8), (267, 151, 15, 9), (259, 158, 18, 12),
        (258, 168, 16, 12), (257, 177, 12, 10), (254, 182, 5, 7)
    ]], grey, sides=14)
    for side in SIDES:
        for hind in (True, False):
            foot = (88 if hind else 209) + stagger*side*(1 if hind else -1)
            rows = [
                (foot, 5, 5, 4), (foot-5, 15, 4, 3.4), (foot-6, 20, 5, 4),
                (foot-5, 24, 3.8, 3.2),
            ]
            if hind:
                rows += [(81+side*stagger*0.48, 43, 4, 3.5), (80, 50, 7, 5),
                         (83, 56, 7, 5.3), (93, 70, 10, 7), (102, 80, 15, 9),
                         (99, 91, 21, 11), (95, 108, 23, 12), (95, 121, 20, 12),
                         (96, 138, 12, 8), (96, 143, 5, 5)]
            else:
                rows += [(210+side*stagger*-0.5, 42, 4, 3.6), (210, 48, 5.5, 4.5),
                         (209, 54, 5, 4), (204, 67, 6, 5), (200, 76, 9, 6.5),
                         (197, 88, 13, 9), (202, 105, 16, 11), (199, 119, 18, 12),
                         (194, 134, 15, 9), (191, 143, 6, 4)]
            section([(x, y+side*(16 if z < 103 else 15), z, r, w) for x, z, r, w in rows], grey)
    mesh = bpy.data.meshes.new("Horse")
    mesh.from_pydata(vertices[start:], [], [tuple(i-start for i in face) for face in faces[base:]])
    obj = bpy.data.objects.new("Horse", mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    mesh.remesh_voxel_size = 1.3
    bpy.ops.object.voxel_remesh()
    obj.modifiers.new("Smooth", "SMOOTH").iterations = 7
    obj.modifiers.new("Reduce", "DECIMATE").ratio = 3000 / len(mesh.polygons)
    bpy.context.view_layer.update()
    result = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    vertices[start:] = [v.co.copy() for v in result.vertices]
    faces[base:] = [tuple(i+start for i in f.vertices) for f in result.polygons]
    del colors[start:]
    for x, _, z in vertices[start:]:
        muzzle = min(1, max(0, (x-271)/16))
        legs = min(1, max(0, (48-z)/40))
        colors.append(tuple(c*(1-0.77*muzzle-0.46*legs) for c in grey))
    bpy.data.objects.remove(obj, do_unlink=True)
    for side in SIDES:
        for foot in (88+side*stagger, 209-side*stagger):
            section([(foot+2, y+side*16, 0, 7, 5.8), (foot+2, y+side*16, 2, 7, 5.8),
                     (foot-1, y+side*16, 8, 5, 4.5)], hair)
        section([(252, y+side*6, 177, 4, 3), (251, y+side*7, 185, 3.5, 2.7),
                 (253, y+side*8, 193, 0.4, 0.6)], hair)
        ellipsoid((266, y+side*10.7, 166), (2.6, 1.7, 2.0), iron)
        ellipsoid((293, y+side*6, 131), (3.3, 2.1, 2.2), hair)
        tube([(283, y+side*7.8, 124), (291, y+side*8.5, 126), (297, y+side*3, 127)], 0.6, iron)
    for k in (-1, 0, 1):
        section([(46+stagger, y+5*k, 27-3*k, 2, 2), (53, y+5*k, 48, 4, 4),
                 (59, y+3*k, 81, 5, 4), (60, y+3*k, 110, 4, 4),
                 (67, y+2*k, 132, 4, 4), (80, y, 137, 4, 4)], hair, sides=7)
    crest = [(189, 150), (199, 152), (206, 157), (216, 164), (226, 171),
             (236, 178), (244, 182), (252, 183)]
    section([(x, y, z-3, 4.5, 4) for x, z in crest], hair, FORWARD, 8)
    for i, (x, z) in enumerate(crest):
        drop = 19-i+sin(i*4)*2
        offset = 20-i
        section([(x-8, y-offset, z-drop, 1, 0.7), (x-6, y-offset+4, z-drop*0.63, 6, 2),
                 (x-2, y-8, z-6, 7, 3), (x, y-3, z-1, 6, 3), (x, y, z+1, 4, 2)],
                tuple(c*(1+0.14*sin(i)) for c in hair), sides=7)
    section([(270, y-4, 172, 2, 2), (266, y, 178, 5, 6), (260, y, 182, 5, 5),
             (256, y, 184, 3, 4)], hair, sides=7)
    harness(y)


def harness(y):
    for side in SIDES:
        def strap(points, r=1.3, color=leather):
            tube([(x, y+side*w, z) for x, w, z in points], r, color)

        strap([(184, 0, 150), (180, 21, 143), (178, 31, 126), (176, 32, 109), (176, 26, 94),
               (176, 16, 87), (176, 0, 83)], 2.2)
        strap([(220, 0, 163), (216, 16, 149), (215, 24, 133), (220, 25, 113),
               (226, 17, 103), (229, 0, 102)], 2.8)
        strap([(73, 0, 139), (93, 22, 139), (139, 20, 133), (180, 21, 143)])
        strap([(95, 23, 140), (92, 28, 123), (87, 27, 106), (68, 18, 105), (61, 0, 106)], 1.8)
        strap([(115, 33, 81), (174, 33, 95), (220, 26, 110)], 1.9)
        strap([(254, 0, 183), (252, 10, 173), (256, 13, 157), (277, 9, 132)], 1.2)
        strap([(254, 12, 171), (267, 10, 172), (274, 0, 170)])
        strap([(279, 0, 129), (279, 9, 134), (286, 9, 139), (291, 0, 140)], 1.7)
        ellipsoid((257, y+side*13, 162), (5.7, 1.6, 6.8), leather)
        for x, w, z in [(256, 15, 157), (279, 10, 133), (220, 27, 111), (177, 34, 99)]:
            ellipsoid((x, y+side*w, z), (2.1, 1.5, 2.1), brass, 6)
        tube([(-11, y*0.25, 152), (74, y+side*19, 152), (180, y+side*22, 147),
              (216, y+side*22, 148), (279, y+side*10, 133)], 0.83, leather, 5)
        tube([(-15, y+side*28, 64), (115, y+side*33, 81)], 1.9, leather)


def panel(profile, y, width, color):
    """Extrude an anticlockwise x,z outline across the coach."""
    n = len(vertices)
    steps = len(profile)
    for side in SIDES:
        for x, z in profile:
            vertices.append(Vector((x, y+side*width/2, z)))
            colors.append(color)
    faces.append(tuple(range(n, n+steps)))
    faces.append(tuple(reversed(range(n+steps, n+2*steps))))
    for i in range(steps):
        a, b = n+i, n+(i+1)%steps
        faces.append((a, a+steps, b+steps, b))


def wheel(x, y, r, side):
    for outer, thickness, width, color in [(r, 1.7, 6, iron), (r-1.6, 4.3, 5.6, ash)]:
        n = len(vertices)
        for i in range(36):
            t = tau*i/36
            for radius, w in [(outer-thickness, -width/2), (outer-thickness, width/2),
                              (outer, width/2), (outer, -width/2)]:
                vertices.append(Vector((x+radius*cos(t), y+w, r+radius*sin(t))))
                colors.append(color)
        for i in range(36):
            a, b = n+i*4, n+(i+1)%36*4
            for j in range(4):
                k = (j+1)%4
                faces.append((a+j, b+j, b+k, a+k))
    for i in range(14):
        t = tau*i/14
        tube([(x, y-2*side, r), (x+(r-5)*cos(t), y, r+(r-5)*sin(t))], 1.7, ash)
    tube([(x, y-11, r), (x, y+11, r)], 8, ash, 12)
    tube([(x, y+side*7, r), (x, y+side*12, r)], 8.3, iron, 12)
    tube([(x, y+side*12, r), (x, y+side*14, r)], 4, brass, 8)


def coachwork():
    for x, r in [(-222, 63), (-36, 47)]:
        tube([(x, -82, r), (x, 82, r)], 4.6, iron)
        for side in SIDES:
            wheel(x, 75*side, r, side)
            for bow in (-6, 6):
                tube([(x-40, 43*side, r+10), (x, 43*side, r+10+bow),
                      (x+40, 43*side, r+10)], 2.3, iron)
    tube([(-240, 0, 61), (-37, 0, 52), (205, 0, 88), (229, 0, 99)], 4, ash)
    tube([(-15, -78, 64), (-15, 78, 64)], 3, ash)
    tube([(229, -43, 99), (229, 43, 99)], 2.8, ash)
    profile = [(-276, 117), (-240, 91), (-180, 72), (-157, 52), (-143, 48),
               (-113, 48), (-86, 55), (-72, 78), (-31, 86), (-26, 94), (-31, 111),
               (-93, 111), (-99, 97), (-108, 72), (-118, 64), (-140, 64),
               (-151, 68), (-156, 82), (-160, 102), (-178, 132), (-218, 151),
               (-251, 152), (-273, 145)]
    panel([(-270, 121), (-211, 84), (-161, 54), (-105, 54), (-46, 89),
           (-57, 98), (-108, 62), (-153, 62), (-213, 94), (-271, 133)], 0, 110, paint)
    panel([(-261, 111), (-162, 76), (-161, 104), (-250, 134)], 0, 106, paint)
    panel([(-249, 125), (-170, 98), (-167, 108), (-237, 136)], 0, 101, velvet)
    panel([(-267, 134), (-249, 118), (-221, 130), (-238, 151), (-270, 153)], 0, 104, velvet)
    panel([(-96, 77), (-39, 80), (-37, 115), (-96, 115)], 0, 101, paint)
    panel([(-97, 113), (-36, 113), (-36, 121), (-40, 125), (-96, 125)], 0, 106, velvet)
    panel([(-105, 138), (-98, 107), (-90, 113), (-96, 139)], 0, 106, leather)
    panel([(-49, 76), (5, 76), (15, 109), (11, 112), (1, 81), (-49, 81)], 0, 109, paint)
    for x in range(-35, 2, 7):
        tube([(x, -53, 82), (x, 53, 82)], 1.4, ash)
    for side in SIDES:
        panel(profile, 54*side, 5, paint)
        for border in [profile[:11], profile[11:]]:
            tube([(x, 56.8*side, z) for x, z in border], 1.15, brass)
        tube([(-267, 54*side, 149), (-214, 54*side, 149), (-181, 54*side, 132),
              (-162, 54*side, 102)], 4, leather)
        tube([(-243, 46*side, 71), (-184, 46*side, 71), (-146, 46*side, 48),
              (-95, 46*side, 48), (-64, 46*side, 61), (-31, 46*side, 61)], 3.5, iron)
        for x in [-148, -112]:
            tube([(x, 52*side, 56), (x, 66*side, 30)], 1.7, iron)
        panel([(-152, 27), (-108, 27), (-108, 30), (-152, 30)], 67*side, 22, iron)
        tube([(9, 52*side, 84), (12, 52*side, 121)], 1.5, iron)
        ellipsoid((12, 52*side, 122), (3.2, 3.2, 3.2), brass)
        for lift in [0, 8, 16]:
            tube([(-165, 54*side, 112), (-193, 54*side, 137+lift),
                  (-250, 52*side, 150+lift), (-278, 42*side, 150+lift), (-282, 0, 150+lift)], 5.5, iron)
        ellipsoid((-165, 58*side, 112), (5.4, 2.5, 5.4), brass)


def driver():
    for side in SIDES:
        y = side*13
        section([(-69, y, 135, 10, 11), (-51, y, 137, 11, 11),
                 (-31, y, 137, 9, 9), (-23, y, 136, 8, 8), (-18, y, 135, 6, 6), (-16, y, 135, 3, 3)],
                linen, FORWARD)
        section([(-15, y, 93, 5, 5), (-21, y, 111, 7, 7), (-22, y, 116, 8, 7),
                 (-21, y, 121, 7, 7), (-24, y, 133, 8, 8), (-29, y, 139, 6, 6)], linen)
        section([(-9, y, 81, 13, 5), (-9, y, 85, 13, 5), (-15, y, 91, 6, 5),
                 (-17, y, 104, 7, 6)], leather)
        section([(-51, side*21, 149, 6, 6), (-56, side*20, 163, 6, 7),
                 (-59, side*18, 180, 8, 8), (-60, side*17, 185, 5, 6)], coat)
        section([(-55, side*21, 153, 5, 6), (-48, side*20, 151, 6, 7),
                 (-38, side*19, 152, 5, 6), (-21, side*14, 153, 4, 4)], coat, FORWARD)
        tube([(-24, side*15, 153), (-20, side*14, 153)], 4.3, linen)
        ellipsoid((-16, side*13, 153), (7.4, 4, 4.6), skin)
    section([(-68, 0, 124, 11, 21), (-67, 0, 130, 16, 23), (-66, 0, 143, 14, 18),
             (-64, 0, 152, 12, 16), (-60, 0, 176, 14, 21), (-60, 0, 183, 12, 20),
             (-59, 0, 187, 8, 10)], coat, sides=16)
    tube([(-60, 0, 184), (-60, 0, 189)], 8, linen, 12)
    tube([(-60, 0, 188), (-60, 0, 194)], 6, skin)
    section([(-54, 0, 189, 4, 5), (-56, 0, 194, 8, 7), (-57, 0, 200, 10, 8),
             (-57, 0, 208, 10, 8), (-58, 0, 212, 8, 7)], skin, sides=14)
    ellipsoid((-63, 0, 203), (7, 8.2, 10), hair)
    ellipsoid((-47, 0, 199), (2.2, 1.6, 3.1), skin)
    for side in SIDES:
        ellipsoid((-49, side*3.8, 201), (1, 1.5, 0.8), iron)
        ellipsoid((-58, side*8, 199), (2, 1.4, 3), skin)
        ellipsoid((-48, side*2, 196), (1.6, 3.2, 1.1), hair)
        tube([(-48, side*4, 202.9), (-51, side*6, 203)], 0.7, hair)
        tube([(-51, side*10, 185), (-49, side*8, 181), (-46, 0, 168)], 1.4, iron)
    for x, z in [(-46, 166), (-48, 160), (-51, 154), (-52, 148)]:
        ellipsoid((x, 0, z), (1.2, 1.2, 1.2), brass, 6)
    section([(-58, 0, 206, 11, 9), (-58, 0, 208, 11, 9), (-59, 0, 220, 8.5, 7.5)],
            (0.23, 0.027, 0.019), sides=16)
    tube([(-59, 0, 220), (-68, 0, 219), (-70, 0, 209)], 1.25, iron)


bpy.ops.wm.read_factory_settings(use_empty=True)
horse(-47, 6, (0.74, 0.687, 0.57))
horse(47, -5, (0.63, 0.613, 0.565))
coachwork()
driver()

mesh = bpy.data.meshes.new("Carriage")
mesh.from_pydata([v/100 for v in vertices], [], faces)
mesh.update()
for face in mesh.polygons:
    face.use_smooth = True

surface = BVHTree.FromPolygons(vertices, faces)
attr = mesh.color_attributes.new(name="Color", type="FLOAT_COLOR", domain="POINT")
for vertex, point, color, entry in zip(mesh.vertices, vertices, colors, attr.data):
    normal = vertex.normal
    tangent = normal.orthogonal().normalized()
    bitangent = normal.cross(tangent)
    shade = 1
    for j in range(12):
        angle = 2.4*j
        ray = (normal + (cos(angle)*tangent + sin(angle)*bitangent)*(0.3+j/6)).normalized()
        distance = surface.ray_cast(point + normal*0.03, ray, 32)[3]
        if distance is not None:
            shade -= 0.069*(1-distance/32)
    entry.color = (*[c*shade for c in color], 1)

obj = bpy.data.objects.new("Open carriage and pair", mesh)
bpy.context.collection.objects.link(obj)
material = bpy.data.materials.new("Painted wood and leather")
material.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.81
mesh.materials.append(material)
bpy.ops.export_scene.gltf(filepath=str(ROOT / "public/carriage.glb"), export_vertex_color="ACTIVE",
                          export_yup=True, export_cameras=False)
