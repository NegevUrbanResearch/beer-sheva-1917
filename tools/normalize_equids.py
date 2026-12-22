"""blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/normalize_equids.py

Download the two CC0 originals listed in public/THIRD_PARTY.txt into archives/equids/.
Keep the glTF bind pose and weights. All tack dimensions below are inferred centimetres.
"""

import hashlib
import sys
from math import pi
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from carriage import (SIDES, brass, coachwork, colors, driver, ellipsoid, faces,
                      leather, painted_mesh, section, tube, vertices)

ROOT = Path(__file__).resolve().parents[1]
SOURCES = {
    "horse": "fae7a7ec91e0d6a33554efb896fac9c4e8c632644183bcb8cc962f673d3ce609",
    "donkey": "b3a529f300a3d2e62db7ac02f45df42327af9740146f0b27c5cae7b5d234f1d2",
}
DARK = (0.049, 0.036, 0.029)


def harness():
    for side in SIDES:
        def strap(points, radius=1.3):
            tube([(x, side*w, z) for x, w, z in points], radius, leather, 5)

        strap([(177, 0, 148), (176, 21, 140), (175, 25, 123), (174, 26, 106),
               (173, 20, 91), (173, 0, 82)], 2.15)
        strap([(214, 0, 166), (218, 17, 147), (221, 24, 126),
               (227, 21, 109), (235, 0, 101)], 2.8)
        strap([(82, 0, 142), (103, 24, 141), (141, 21, 138), (176, 21, 140)])
        strap([(103, 24, 141), (91, 29, 118), (77, 21, 106), (68, 0, 107)], 1.8)
        strap([(-15, 28, 64), (115, 31, 84), (174, 28, 96), (227, 21, 109)], 1.8)
        strap([(266, 0, 191), (263, 13, 178), (269, 15, 161), (288, 9, 147)])
        strap([(263, 13, 178), (278, 14, 184), (284, 0, 180)])
        strap([(285, 0, 141), (288, 9, 147), (291, 9, 157), (295, 0, 163)], 1.7)
        ellipsoid((270, side*14, 170), (5.7, 1.6, 6.8), leather, 6)
        for x, w, z in [(269, 15, 161), (288, 10, 147), (227, 24, 109), (174, 27, 97)]:
            ellipsoid((x, side*w, z), (2, 1.6, 2), brass, 5)


def panniers():
    madder = (0.234, 0.053, 0.026)
    flax = (0.55, 0.398, 0.22)
    section([(-21, 0, 91, 35, 22), (-21, 0, 106, 35, 22), (-21, 0, 113, 30, 15)], madder)
    for side in SIDES:
        w = side*32
        section([(-21, w, z, a, b) for z, a, b in [
            (59, 19, 8), (62, 25, 13), (80, 27, 14), (98, 26, 13),
            (103, 20, 9), (107, 7, 5), (111, 9, 6)
        ]], flax)
        for z, tint in [(71, madder), (76, madder), (98, leather), (106, leather)]:
            size = 27 if z < 100 else 9
            section([(-21, w, h, size, size*.53) for h in (z, z+2)], tint)
        for x in (-35, -7):
            tube([(x, 0, 115), (x, side*18, 113), (x, w, 105), (x, side*45, 94),
                  (x, side*46, 65), (x, side*42, 59), (x, w, 56), (x, side*19, 66)], 1.7, leather)
        tube([(57, 0, 134), (58, side*12, 120), (69, side*13, 104), (81, side*9, 99),
              (87, side*8, 106), (87, 0, 112)], 1.1, leather)
        ellipsoid((68, side*12, 105), (1.6, 1.3, 1.6), brass, 5)


def animal(kind, coat, lane=0):
    path = ROOT / f"archives/equids/{kind}.glb"
    if hashlib.sha256(path.read_bytes()).hexdigest() != SOURCES[kind]:
        raise ValueError(f"Unexpected {kind} source. See public/THIRD_PARTY.txt")
    bpy.ops.import_scene.gltf(filepath=str(path))
    rig = next(obj for obj in bpy.context.selected_objects if obj.type == 'ARMATURE')
    source = next(obj for obj in bpy.context.selected_objects if obj.type == 'MESH')
    mesh = source.data
    palette = {
        "Main": coat, "Main_Dark": DARK, "Hair": DARK, "Muzzle": DARK,
        "Hooves": (0.08, 0.065, 0.05), "Main_Light": (0.66, 0.602, 0.477),
        "Eye_Black": (0.006, 0.004, 0.003), "Eye_Dark": (0.006, 0.004, 0.003),
        "Eye_White": (0.47, 0.409, 0.329),
    }
    height, origin = (202, 155) if kind == "horse" else (150, -20)
    upright = Matrix.Rotation(pi/2, 4, 'Z') @ source.matrix_world
    points = [upright @ v.co for v in mesh.vertices]
    bottom = min(p.z for p in points)
    scale = height / (max(p.z for p in points) - bottom)
    offset = Vector((origin, lane, -bottom*scale))
    vertices.extend(p*scale + offset for p in points)
    colors.extend([None] * len(points))
    for face in mesh.polygons:
        faces.append(tuple(face.vertices))
        color = palette[mesh.materials[face.material_index].name.split('.')[0]]
        for index in face.vertices:
            colors[index] = color
    if kind == 'horse':
        harness()
    else:
        panniers()
    for point in vertices[len(points):]:
        point.y += lane

    obj = painted_mesh(kind)
    assert 2500 <= len(obj.data.loop_triangles) <= 4000, len(obj.data.loop_triangles)
    assert abs(min(v.co.z for v in obj.data.vertices)) < 1e-5
    groups = [obj.vertex_groups.new(name=g.name) for g in source.vertex_groups]
    for vertex in mesh.vertices:
        for weight in vertex.groups:
            groups[weight.group].add([vertex.index], weight.weight, 'REPLACE')
    obj.vertex_groups["Torso"].add(list(range(len(points), len(obj.data.vertices))), 1, 'REPLACE')

    root = rig.parent
    rig.animation_data_clear()
    rig.parent = None
    rig.matrix_world = Matrix.Identity(4)
    rig.data.transform(Matrix.Scale(.01, 4) @ Matrix.Translation(offset) @ Matrix.Scale(scale, 4) @ upright)
    for bone in rig.pose.bones:
        bone.matrix_basis = Matrix.Identity(4)
    for old, new in [("Head", "head"), ("Torso", "torso")]:
        rig.data.bones[old].name = new
        obj.vertex_groups[old].name = new
    obj.parent = rig
    obj.modifiers.new("Armature", "ARMATURE").object = rig
    bpy.data.objects.remove(source, do_unlink=True)
    bpy.data.objects.remove(root, do_unlink=True)
    print(kind, len(obj.data.loop_triangles), "triangles", height/100, "m")


def export(name):
    bpy.ops.export_scene.gltf(filepath=str(ROOT / f"public/{name}.glb"), export_vertex_color="ACTIVE",
                              export_yup=True, export_cameras=False, export_animations=False)


bpy.ops.wm.read_factory_settings(use_empty=True)
for lane, grey in [(-47, (0.74, 0.687, 0.57)), (47, (0.63, 0.613, 0.565))]:
    animal("horse", grey, lane)
for lane in (-47, 47):
    for side in SIDES:
        tube([(-11, lane*0.25, 152), (74, lane+side*19, 152), (180, lane+side*22, 147),
              (216, lane+side*22, 149), (288, lane+side*9, 147)], 0.83, leather, 5)
coachwork()
driver()
painted_mesh("Open carriage")
export("carriage")

bpy.ops.wm.read_factory_settings(use_empty=True)
animal("donkey", (0.227, 0.196, 0.153))
export("donkey")
