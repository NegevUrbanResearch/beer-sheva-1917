import sys
from math import cos, pi, sin, sqrt, tau
from pathlib import Path
from random import Random

import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[1]
stone = (0.66, 0.552, 0.402)
trim = (0.784, 0.69, 0.531)
base = (0.379, 0.31, 0.219)
bronze = (0.197, 0.132, 0.063)
iron = (0.065, 0.062, 0.051)
water = (0.118, 0.19, 0.168)
rng = Random(1917)
vertices, faces, colors = [], [], []


def turn(profile_cm, color, sides=16, center=(0, 0, 0), axis=(0, 0, 1)):
    start = len(vertices)
    rotate = Vector((0, 0, 1)).rotation_difference(Vector(axis))
    for height, radius in profile_cm:
        row = len(vertices)
        for i in range(sides):
            angle = tau * (i + 0.5) / sides
            point = Vector((radius * cos(angle), radius * sin(angle), height))
            vertices.append(Vector(center) + rotate @ point)
            colors.append(color)
            if row > start:
                a, b = row + i, row + (i + 1) % sides
                faces.append((a - sides, b - sides, b, a))
    faces.append(tuple(reversed(range(start, start + sides))))
    faces.append(tuple(range(row, row + sides)))


def basin():
    turn([(-26, 260), (7, 260), (10, 257), (10, 249), (14, 249)], base, 32)
    turn([(13, 246), (46, 246), (46, 220), (13, 220)], base, 32)
    for i in range(32):
        a, b = tau * (i - 0.5) / 32 + 0.001, tau * (i + 0.5) / 32 - 0.001
        for low, high, outer, inner, color in [(11, 47, 248, 219, base), (47, 57, 251, 216, trim)]:
            tone = rng.uniform(0.8, 1.04)
            start = len(vertices)
            outline = [(inner, low), (outer, low), (outer, high-1), (outer-1, high),
                       (inner+1, high), (inner, high-1)]
            for angle in (a, b):
                for radius, z in outline:
                    vertices.append(Vector((radius*cos(angle), radius*sin(angle), z)))
                    colors.append(tuple(c*tone for c in color))
            n = len(outline)
            faces.append(tuple(range(start, start+n)))
            faces.append(tuple(reversed(range(start+n, start+2*n))))
            for j in range(n):
                x, y = start+j, start+(j+1) % n
                faces.append((x, x+n, y+n, y))
    turn([(17, 221), (41, 221), (41, 212), (41, 178), (41, 136), (41, 98)], water, 32)


def pedestal():
    turn([(10, 133), (51, 133), (54, 130), (54, 122), (59, 122), (63, 119)], base, 8)
    for i in range(5):
        z = 63 + 26*i
        tint = rng.uniform(0.93, 1.04)
        turn([(z, 110), (z+0.6, 111), (z+25.4, 111), (z+26, 110)],
             tuple(c*tint for c in stone), 8)
    turn([(192, 113), (196, 113), (198, 117), (202, 117), (207, 125),
          (212, 125), (212, 130), (220, 130), (222, 128), (222, 112),
          (232, 62), (232, 52), (239, 52), (241, 49)], trim, 8)
    turn([(241, 40), (247, 40), (250, 37), (253, 37), (255, 33)], stone, 4)
    turn([(255, 33), (260, 33), (265, 30), (272, 30), (276, 29),
          (365, 26), (452, 23), (524, 20), (529, 22), (532, 22)], trim, 4)
    turn([(532, 23), (536, 23), (538, 27), (544, 27), (549, 17)], stone, 4)


def fittings():
    front = (0, -1, 0)
    turn([(36, 27), (48, 27), (50, 23), (54, 23), (58, 17), (71, 13), (92, 12),
          (98, 15), (101, 16), (106, 23), (112, 26), (121, 26), (123, 24),
          (123, 21), (119, 20), (113, 17), (111, 10)], trim, 32, (0, -139, 0))
    turn([(0, 16), (4, 16), (6, 14), (8, 13), (9, 9), (13, 7), (16, 4),
          (34, 4), (34, 5), (37, 5)], bronze, 10, (0, -101, 145), front)
    turn([(134, 4), (137, 4), (138, 3), (146, 3), (149, 2)], bronze, 10, (0, -135, 0))


def crown():
    turn([(547, 5), (553, 5), (556, 3), (592, 3), (597, 6), (602, 6),
          (606, 3), (619, 3), (622, 7), (627, 6), (630, 2), (641, 2)], iron, 12)
    for i in range(4):
        angle = i*pi/2
        points = []
        for j in range(9):
            t = 0.25*j
            r = 39 * (1-cos(t))
            points.append(Vector((r*cos(angle), r*sin(angle), 573 + 30*sin(t))))
        for start, end in zip(points, points[1:]):
            axis = end-start
            turn([(-0.35, 1.65), (axis.length+0.35, 1.65)], iron, 6, start, axis)
    for j in range(13):
        a, b = (j-6.5)*0.34, (j-5.5)*0.34
        start = Vector((10*sin(a), 0, 651-10*cos(a)))
        end = Vector((10*sin(b), 0, 651-10*cos(b)))
        turn([(-0.3, 1.6+cos(a)), ((end-start).length+0.3, 1.6+cos(b))],
             bronze, 6, start, end-start)


def allenby():
    stonework = (0.57, 0.48, 0.355)
    shadow = (0.28, 0.215, 0.15)
    turn([(547, 23), (550, 32), (554, 32), (557, 39), (563, 39),
          (565, 36), (567, 28), (571, 28)], trim, 4)
    start_bust = len(vertices)

    def sculpt(rows, color=stonework, x=0):
        start = len(vertices)
        turn([(z, width) for z, width, depth, y in rows], color, 20)
        for i in range(start, len(vertices)):
            _, w, d, y = rows[(i-start)//20]
            vertices[i].x += x
            vertices[i].y = vertices[i].y * d/w + y

    sculpt([(569, 25, 18, 0), (580, 35, 23, 0), (590, 46, 26, 1),
            (597, 44, 23, 2), (605, 28, 18, 3), (609, 15, 12, 2)])
    sculpt([(602, 15, 14, 0), (613, 14, 13, 0), (618, 10, 11, 0)], base)
    sculpt([(610, 10, 10, 0), (617, 9, 11, -1), (621, 8, 12, -5),
            (627, 12, 15, -3), (636, 14, 16, -2), (643, 13, 16, -1),
            (651, 14, 17, -1), (659, 12, 14, 0)])
    sculpt([(633, 3, 2, -18), (636, 3.5, 5, -19), (648, 2, 2, -17)])
    sculpt([(649, 15, 18, -1), (655, 16, 19, -1)], base)
    sculpt([(648, 11, 7, -21), (650, 14, 9, -19), (652, 13, 6, -16)], shadow)
    sculpt([(654, 16, 19, -1), (663, 21, 23, -2), (667, 22, 24, -3),
            (670, 18, 21, -4), (672, 8, 9, -4)])
    for side in (-1, 1):
        sculpt([(630, 1, 2, -1), (636, 2, 4, -1), (642, 1, 3, 0)], x=side*14)
        sculpt([(642, 2, 1, -16), (644, 4, 1, -16), (645, 3, 1, -16)], shadow, side*6)
        sculpt([(645, 4, 2, -16), (648, 5, 2.4, -16), (650, 2, 1, -15)], x=side*6)
        sculpt([(628, 3, 1, -18), (631, 5, 2, -18), (634, 4, 1, -18)], base, side*4)
        sculpt([(581, 1, 1, -22), (598, 5, 3, -18), (609, 4, 2, -10)], trim, side*13)
        sculpt([(597, 8, 6, 1), (601, 10, 6, 1), (603, 6, 4, 1)], trim, side*32)
    for point in vertices[start_bust:]:
        point.z = 569 + (point.z - 569) * .76


def bake(mesh):
    tree = BVHTree.FromPolygons(vertices, faces)
    attr = mesh.color_attributes.new(name="Color", type="FLOAT_COLOR", domain="CORNER")
    for face in mesh.polygons:
        if colors[face.vertices[0]] == water:
            for loop in face.loop_indices:
                attr.data[loop].color = (*water, 1)
            continue
        n = face.normal
        u = n.orthogonal().normalized()
        v = n.cross(u)
        origin = face.center*100
        rays = []
        for j in range(24):
            t = (j+0.5)/24
            rays.append(n*sqrt(1-t) + (u*cos(2.4*j) + v*sin(2.4*j))*sqrt(t))
        for loop in face.loop_indices:
            i = mesh.loops[loop].vertex_index
            point = vertices[i].lerp(origin, 0.035) + n*0.05
            shade = 1
            for ray in rays:
                hit = tree.ray_cast(point, ray, 47)[3]
                if hit is not None:
                    shade -= (1-hit/47)*0.78/len(rays)
            attr.data[loop].color = (*[c*shade for c in colors[i]], 1)


bpy.ops.wm.read_factory_settings(use_empty=True)
mandate = "--allenby" in sys.argv
basin()
pedestal()
if mandate:
    turn([(49, 148), (54, 148), (57, 145), (59, 127)], trim, 8)
    turn([(172, 110), (188, 110), (192, 113)], stone, 8)
    turn([(532, 23), (536, 32), (540, 36), (544, 36), (547, 30)], trim, 4)
if not mandate:
    turn([(0, 14), (3, 14), (5, 12), (6, 10)], bronze, 20, (0, -14, 481), (0, -1, 0))
    turn([(0, 9), (1, 9)], iron, 20, (0, -20, 481), (0, -1, 0))
for i in range(4):
    start = len(vertices)
    fittings()
    rotation = Matrix.Rotation(i*pi/2, 3, 'Z')
    vertices[start:] = [rotation @ v for v in vertices[start:]]
if mandate:
    allenby()
else:
    crown()

mesh = bpy.data.meshes.new("Garden fountain")
mesh.from_pydata([v/100 for v in vertices], [], faces)
mesh.update()
bake(mesh)
obj = bpy.data.objects.new("Garden fountain", mesh)
bpy.context.collection.objects.link(obj)
material = bpy.data.materials.new("Limestone and metal")
material.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.84
mesh.materials.append(material)
bpy.ops.export_scene.gltf(filepath=str(ROOT / "public" / ("allenby.glb" if mandate else "fountain.glb")), export_vertex_color="ACTIVE",
                          export_yup=True, export_cameras=False)
