"""Build the mosque courtyard walls and the range opposite the portico in Blender."""

import json
import math
import random
from pathlib import Path

import bmesh
import bpy

ROOT = Path(__file__).resolve().parents[1]
plan = json.loads((ROOT / "data/annex.json").read_text())
w, d, h = plan["width"], plan["depth"], plan["height"]
front = d / 2
left, right = -w / 2, w / 2
inner = right - plan["roomWidth"]
wall = plan["wallDepth"]
rng = random.Random(1917)
vertices, faces, colors, joints = [], [], [], []
stone = (0.68, 0.545, 0.374)
rim = (0.79, 0.676, 0.49)
wood = (0.138, 0.071, 0.038)
iron = (0.065, 0.052, 0.042)
base = (0.42, 0.324, 0.207)


def prism(points, back, face, color, shade=1, coursed=False):
    # Front elevation in metres. Blender exports -Y towards the viewer at local +Z.
    start = len(vertices)
    n = len(points)
    for depth in (back, face):
        vertices.extend((x, -depth, y) for x, y in points)
    faces.append(list(range(start + n - 1, start - 1, -1)))
    faces.append(list(range(start + n, start + 2 * n)))
    for i in range(n):
        a, b = start + i, start + (i + 1) % n
        faces.append([a, b, b + n, a + n])
    joints.extend([float(coursed)] * (2 * n))
    colors.extend([tuple(c * shade for c in color) + (1,)] * (n + 2))


def box(a, b, low, high, back, face, color, shade=1, coursed=False):
    prism([(a, low), (b, low), (b, high), (a, high)], back, face, color, shade, coursed)


def course(a, b, low, high, tone):
    n = max(1, round((b - a) / rng.uniform(0.72, 1.1)))
    for i in range(n):
        end = a + (b - a) / (n - i)
        if i < n - 1:
            end += rng.uniform(-0.12, 0.12)
        box(a, end, low, high, front - 0.41, front + rng.uniform(-0.01, 0.01),
            stone, tone * rng.uniform(0.80, 1.08))
        a = end


def bay(x, radius, bottom):
    spring = 3.53
    border = 0.23
    a, b = x - radius, x + radius
    for sign in (-1, 1):
        edge = x + radius * sign
        outer = edge + border * sign
        for i in range(round((spring - bottom) / 0.34)):
            step = (spring - bottom) / round((spring - bottom) / 0.34)
            box(min(edge, outer), max(edge, outer), bottom + i * step, bottom + (i + 1) * step,
                front - 0.39, front + 0.073, rim, rng.uniform(0.89, 1.03))
        box(edge - 0.19, edge + 0.19, spring - 0.14, spring, front - 0.36, front + 0.15, rim)
    box(a - border, b + border, 0, bottom, front - 0.39, front, stone, 0.87)
    box(a - 0.32, b + 0.32, bottom - 0.14, bottom, front - 0.41, front + 0.17, rim)
    for i in range(13):
        def arc(t, r):
            angle = math.pi * (1 - t / 13)
            return x + r * math.cos(angle), spring + r * 1.28 * math.sin(angle)

        prism([arc(i, radius), arc(i + 1, radius), arc(i + 1, radius + border),
               arc(i, radius + border)], front - 0.39, front + (0.16 if i == 6 else 0.086),
              rim, rng.uniform(0.88, 1.04))
        u, v = arc(i, radius + border), arc(i + 1, radius + border)
        prism([u, v, (v[0], h - 0.44), (u[0], h - 0.44)], front - 0.39, front, stone, 0.96)
    box(a - border, b + border, bottom, spring + radius * 1.3,
        front - 0.49, front - 0.36, (0.034, 0.029, 0.02))


def south_wall():
    bays = [-3.8, 0, 3.8]
    radius = 0.61
    box(left, right, -0.52, 0, front - wall, front + 0.04, stone, 0.59)
    box(left, right, 0, h - 0.44, front - wall, front - 0.42, stone, 0.78, coursed=True)
    for row in range(14):
        step = (h - 0.44) / 14
        start = left
        for x in bays + [right + radius + 0.23]:
            course(start, x - radius - 0.23, row * step, (row + 1) * step,
                   (0.61, 0.71, 0.85)[row] if row < 3 else 1)
            start = x + radius + 0.23
    for x in bays:
        bay(x, radius, 1.28)
        for i in range(-2, 3):
            dx = i * 0.245
            rise = math.sqrt(radius ** 2 - dx ** 2) * 1.28
            box(x + dx - 0.018, x + dx + 0.018, 1.28, 3.53 + rise, front - 0.1, front - 0.059, iron)
        for y in (1.72, 2.58, 3.53):
            box(x - radius, x + radius, y, y + 0.04, front - 0.085, front - 0.045, iron)
        box(x - 0.64, x + 0.64, 1.1, 1.2, front, front + 0.115, base)
    box(left, right, 0.22, 0.38, front - 0.03, front + 0.105, base)
    for lo, hi, lip, color in [(-0.44, -0.32, 0.08, rim), (-0.32, -0.19, 0.15, stone),
                                (-0.19, 0, 0.24, rim)]:
        box(left, right + lip, h + lo, h + hi, front - wall - lip, front + lip, color)


def range_and_court():
    back = -front
    end = front - wall
    box(inner, right, -0.52, h - 0.64, back, end, stone, 0.84, coursed=True)
    box(inner - 0.09, right + 0.09, -0.5, 0.35, back - 0.095, end, base)
    box(inner - 0.12, right + 0.12, h - 0.65, h - 0.47, back - 0.12, end, rim)
    box(inner, right, h - 0.47, h - 0.16, back, end, stone, 0.94)
    box(inner + 0.32, right - 0.32, h - 0.16, h - 0.15, back + 0.32, end - 0.32, base)
    for x in (inner, right):
        box(x - 0.19, x + 0.19, h - 0.22, h - 0.035, back - 0.16, end, rim)
    box(inner + 0.19, right - 0.19, h - 0.22, h - 0.035, back - 0.16, back + 0.19, rim)
    box(left, inner, -0.46, 3.12, back, back + wall, stone, 0.82, coursed=True)
    box(left, inner, 3.12, 3.31, back - 0.08, back + wall + 0.08, rim)
    for x in (left + 0.38, inner - 0.38):
        box(x - 0.34, x + 0.34, -0.36, 3.42, back - 0.11, back + wall + 0.11, stone)
    box(left, inner, -0.27, 0.085, back + wall, end, base, 0.57)
    for row in range(21):
        z = back + wall + row * (d - 2 * wall) / 21
        x = left
        while x < inner:
            edge = min(x + rng.uniform(0.81, 1.12), inner)
            if edge > inner - 0.36:
                edge = inner
            shade = min(1, 0.63 + min(x - left, inner - edge, z - back - wall, end - z - 0.66) * 0.32)
            top = len(vertices)
            vertices.extend([(x, -z, 0.092), (x, -z - 0.65, 0.092),
                             (edge - 0.012, -z - 0.65, 0.092), (edge - 0.012, -z, 0.092)])
            faces.append([top, top + 1, top + 2, top + 3])
            tone = shade * rng.uniform(0.92, 1.05)
            colors.append(tuple(c * tone for c in base) + (1,))
            joints.extend([0.] * 4)
            x = edge
    for i in range(3):
        z = back + (i + 0.5) * (end - back) / 3
        door(inner, z)
        for sign in (-1, 1):
            a = z + 1.42 * sign
            box(inner - 0.035, inner, 1.22, 2.91, a - 0.36, a + 0.36, iron, 0.55)
            box(inner - 0.17, inner, 1.08, 1.22, a - 0.48, a + 0.48, rim)
            box(inner - 0.11, inner, 2.91, 3.08, a - 0.46, a + 0.46, stone)
            for edge in (a - 0.385, a + 0.385):
                box(inner - 0.08, inner, 1.22, 2.91, edge - 0.045, edge + 0.045, rim)
            for j in range(-2, 3):
                box(inner - 0.08, inner - 0.04, 1.22, 2.91, a + j * 0.14 - 0.02, a + j * 0.14 + 0.02, wood)
    start = len(vertices)
    door(0, 0)
    for i in range(start, len(vertices)):
        x, y, z = vertices[i]
        vertices[i] = ((inner + right) / 2 - y, -back - x, z)


def door(x, z):
    box(x - 0.065, x, 0.12, 3.32, z - 0.73, z + 0.73, iron)
    for i in range(10):
        a = z - 0.7 + 0.14 * i
        box(x - 0.11, x - 0.06, 0.14, 2.79, a, a + 0.132, wood, rng.uniform(0.65, 1.25))
    for y in (0.39, 1.26, 2.53, 2.81):
        box(x - 0.13, x - 0.11, y, y + 0.073, z - 0.71, z + 0.71, iron)
    for y in (0.45, 2.55):
        box(x - 0.16, x - 0.13, y, y + 0.05, z - 0.72, z - 0.26, base)
    box(x - 0.19, x - 0.12, 1.08, 1.32, z + 0.42, z + 0.49, base)
    for sign in (-1, 1):
        a = z + 0.84 * sign
        box(x - 0.175, x, 0.09, 3.33, a - 0.11, a + 0.11, stone)
    box(x - 0.21, x, 3.32, 3.6, z - 1.04, z + 1.04, rim)
    box(x - 0.52, x, -0.3, 0.17, z - 1, z + 1, base)


bpy.ops.wm.read_factory_settings(use_empty=True)
south_wall()
range_and_court()

mesh = bpy.data.meshes.new("Limestone and timber")
mesh.from_pydata(vertices, [], faces)
mesh.attributes.new("_coursed", "FLOAT", "POINT").data.foreach_set("value", joints)
attr = mesh.color_attributes.new(name="Color", type="FLOAT_COLOR", domain="CORNER")
for face, color in zip(mesh.polygons, colors):
    for i in face.loop_indices:
        attr.data[i].color = color
bm = bmesh.new()
bm.from_mesh(mesh)
bmesh.ops.recalc_face_normals(bm, faces=[f for f in bm.faces if all(e.is_manifold for e in f.edges)])
bm.to_mesh(mesh)
bm.free()
obj = bpy.data.objects.new("Mosque annex", mesh)
bpy.context.collection.objects.link(obj)
mod = obj.modifiers.new("Dressed stone edges", "BEVEL")
mod.width, mod.segments = 0.012, 1
mesh.materials.append(bpy.data.materials.new("Sandstone"))
bpy.ops.export_scene.gltf(filepath=str(ROOT / "public/annex.glb"), export_apply=True, export_attributes=True,
                          export_vertex_color="ACTIVE", export_yup=True, export_cameras=False)
