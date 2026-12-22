"""Coach and tack primitives for normalize_equids.py. LOC 13709, frame 139. Scale and colors inferred."""

from math import cos, sin, tau

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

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
                seat = r + 10 + bow / 3
                tube([(x-40, 43*side, seat), (x, 43*side, r+10+bow),
                      (x+40, 43*side, seat)], 2, iron)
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
    panel([(-105, 138), (-98, 107), (-90, 113), (-96, 139)], 0, 104, leather)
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


def painted_mesh(name):
    mesh = bpy.data.meshes.new(name)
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

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    material = bpy.data.materials.new("Painted wood and leather")
    material.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.89
    mesh.materials.append(material)
    vertices.clear()
    faces.clear()
    colors.clear()
    return obj
