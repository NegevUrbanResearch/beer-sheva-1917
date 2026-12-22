"""Generate the low range at the right of AWM P01668.004 in Blender 5.3."""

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
rng = random.Random(1917)
vertices, faces, colors = [], [], []
stone = (0.68, 0.545, 0.374)
rim = (0.79, 0.676, 0.49)
wood = (0.138, 0.071, 0.038)
iron = (0.065, 0.052, 0.042)


def prism(points, back, face, color, shade=1):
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
    colors.extend([tuple(c * shade for c in color) + (1,)] * (n + 2))


def box(a, b, low, high, back, face, color, shade=1):
    prism([(a, low), (b, low), (b, high), (a, high)], back, face, color, shade)


def course(a, b, low, high, tone):
    n = max(1, round((b - a) / rng.uniform(0.72, 1.1)))
    for i in range(n):
        end = a + (b - a) / (n - i)
        if i < n - 1:
            end += rng.uniform(-0.12, 0.12)
        box(a, end, low, high, front - 0.41, front + rng.uniform(-0.01, 0.01),
            stone, tone * rng.uniform(0.88, 1.06))
        a = end


def bay(x, radius, bottom):
    spring = 3.53
    border = 0.23
    door = bottom == 0
    a, b = x - radius, x + radius
    for sign in (-1, 1):
        edge = x + radius * sign
        outer = edge + border * sign
        for i in range(round((spring - bottom) / 0.34)):
            step = (spring - bottom) / round((spring - bottom) / 0.34)
            box(min(edge, outer), max(edge, outer), bottom + i * step, bottom + (i + 1) * step,
                front - 0.39, front + 0.073, rim, rng.uniform(0.89, 1.03))
        box(edge - 0.19, edge + 0.19, spring - 0.14, spring, front - 0.36, front + 0.15, rim)
    if not door:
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
    for i in range(10 if door else 5):
        dx = radius * (2 * i + 1) / (10 if door else 5)
        if door:
            box(a + dx - radius * 0.098, a + dx + radius * 0.098, 0, spring - 0.05,
                front - 0.36, front - 0.28, wood, rng.uniform(0.71, 1.21))
        else:
            box(a + dx - 0.019, a + dx + 0.019, bottom, spring + 0.32,
                front - 0.105, front - 0.07, iron)
    for y in (bottom + 0.41, spring - 0.51, spring):
        box(a, b, y, y + (0.093 if door else 0.042), front - 0.27, front - 0.055, iron)


bpy.ops.wm.read_factory_settings(use_empty=True)
bays = [(-3.41, 0.76, 0), (0.21, 0.54, 1.36), (3.31, 0.54, 1.36)]
box(-w / 2, w / 2, -1.1, h - 0.44, -front, front - 0.42, stone, 0.91)
box(-w / 2, w / 2, -1.1, 0, front - 0.42, front + 0.03, stone, 0.72)
for row in range(14):
    start = -w / 2
    for x, r, base in bays + [(w / 2 + 0.23, 0, 0)]:
        step = (h - 0.44) / 14
        course(start, x - r - 0.23, row * step, (row + 1) * step, 0.78 if row < 2 else 1)
        start = x + r + 0.23
for args in bays:
    bay(*args)
for lower, upper, lip, material in [(-0.44, -0.32, 0.08, rim), (-0.32, -0.19, 0.15, stone),
                                    (-0.19, 0, 0.24, rim)]:
    box(-w / 2 - lip, w / 2 + lip, h + lower, h + upper, -front - lip, front + lip, material)

mesh = bpy.data.meshes.new("Limestone and timber")
mesh.from_pydata(vertices, [], faces)
attr = mesh.color_attributes.new(name="Color", type="FLOAT_COLOR", domain="CORNER")
for face, color in zip(mesh.polygons, colors):
    for i in face.loop_indices:
        attr.data[i].color = color
bm = bmesh.new()
bm.from_mesh(mesh)
bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
bm.to_mesh(mesh)
bm.free()
obj = bpy.data.objects.new("Mosque annex", mesh)
bpy.context.collection.objects.link(obj)
mod = obj.modifiers.new("Dressed stone edges", "BEVEL")
mod.width, mod.segments = 0.012, 2
mesh.materials.append(bpy.data.materials.new("Sandstone"))
bpy.ops.export_scene.gltf(filepath=str(ROOT / "public/annex.glb"), export_apply=True,
                          export_vertex_color="ACTIVE", export_yup=True, export_cameras=False)
