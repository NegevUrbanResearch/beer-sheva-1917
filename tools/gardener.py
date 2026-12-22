"""Blender 5.3. Staged garden work, with the bent figure in Matson 06871 as a pose reference."""

from math import cos, sin, sqrt, tau
from pathlib import Path

import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[1]
UP = Vector((0, 0, 1))
LEFT = Vector((0, 1, 0))
vertices, faces, colors = [], [], []
trousers = (0.072, 0.080, 0.084)
shirt = (0.265, 0.317, 0.313)
linen = (0.73, 0.634, 0.47)
sash = (0.244, 0.084, 0.042)
skin = (0.355, 0.164, 0.084)
hair = (0.035, 0.022, 0.016)
leather = (0.096, 0.048, 0.025)
iron = (0.094, 0.082, 0.07)
wood = (0.29, 0.152, 0.065)


def loft(base, axis, rows, color, width=LEFT, sides=16, folds=0):
    """Sections in cm along a local axis. Each row sets height, radii and center offsets."""
    z = Vector(axis).normalized()
    x = Vector(width).cross(z).normalized()
    y = z.cross(x)
    start = len(vertices)
    for i, (height, rx, ry, dx, dy) in enumerate(rows):
        a = len(vertices)
        for j in range(sides):
            t = tau * j / sides
            crease = folds * (0.65 * sin(5*t + i*0.33) + 0.45 * sin(8*t - i*0.54)
                              + 0.45 * cos(3*t + i*1.72))
            r = 1 + crease
            h = height + folds * (sin(2*t + i*0.45) + sin(t - i*0.5)) * rx * 0.76
            vertices.append(Vector(base) + x*(dx + rx*r*cos(t)) + y*(dy + ry*r*sin(t)) + z*h)
            colors.append(tuple(c * (1 + 2.9*crease) for c in color))
            if i:
                b, c = a + j, a + (j + 1) % sides
                faces.append((b - sides, c - sides, c, b))
    faces.append(tuple(reversed(range(start, start + sides))))
    faces.append(tuple(range(a, a + sides)))


def rod(start, end, radius, color, width=LEFT, sides=10):
    axis = Vector(end) - Vector(start)
    loft(start, axis, [(0, radius, radius, 0, 0), (axis.length, radius, radius, 0, 0)],
         color, width, sides)


def oval(center, radii, color, axis=UP, width=LEFT, sides=12):
    rx, ry, rz = radii
    loft(center, axis, [(rz*sin(a), rx*cos(a), ry*cos(a), 0, 0)
                        for a in (-1.47, -0.85, -0.36, 0.2, 0.76, 1.47)], color, width, sides)


bpy.ops.wm.read_factory_settings(use_empty=True)
stance = [(-1, -27, -10), (1, 10, 21)]
for side, ankle, knee in stance:
    loft((0, side*16, 0), UP, [
        (9, 5, 4.5, ankle, 0), (10, 6, 5, ankle, 0), (13, 5.6, 5.1, ankle+1, 0),
        (14, 7, 6, ankle+1, 0), (16, 6, 5.5, ankle+1, 0), (18, 8, 6, ankle+2, 0),
        (22, 8, 7, ankle+2, 0), (30, 8.7, 7.8, ankle+6, 0), (36, 7, 7, knee-5, 0),
        (40, 8.5, 7, knee-3, 0), (43, 8, 7.5, knee-1, 0), (47, 9, 8, knee, 0),
        (52, 10, 9, knee-2, 0), (57, 10.6, 9.2, knee-6-2*side, -side),
        (62, 11.6, 10, -4+side*11, -2*side), (68, 12.3, 11, -7+side*9, -4*side),
        (74, 11.8, 10.2, -10+side*5, -5*side), (79, 11, 9.4, -11+side*4, -7*side),
        (84, 8, 6, -11+side*2, -7*side)
    ], trousers, sides=28, folds=0.082)

hip = Vector((-10, 0, 84))
spine = Vector((0.805, 0, 0.593)).normalized()
shoulders = (0.24, 1, -0.24)
loft(hip, spine, [
    (-16, 6, 8, 0, 0), (-12, 10, 14, 0, 0), (-8, 12, 17.6, 0, 0),
    (-2, 14, 19, 1, 0),
    (5, 15, 19, 1, 0), (12, 12, 16, 0, 0), (16, 11, 15, 0, 0)
], trousers, sides=24, folds=0.045)

trouser_mesh = bpy.data.meshes.new("Trouser folds")
trouser_mesh.from_pydata(vertices, [], faces)
trouser_obj = bpy.data.objects.new("Trousers", trouser_mesh)
bpy.context.collection.objects.link(trouser_obj)
bpy.context.view_layer.objects.active = trouser_obj
trouser_mesh.remesh_voxel_size = 0.85
bpy.ops.object.voxel_remesh()
smooth = trouser_obj.modifiers.new("Soften folds", "SMOOTH")
smooth.iterations = 8
reduce = trouser_obj.modifiers.new("Simplify folds", "DECIMATE")
reduce.ratio = 1800 / len(trouser_mesh.polygons)
bpy.context.view_layer.update()
result = trouser_obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
vertices = [v.co.copy() for v in result.vertices]
colors = [trousers] * len(vertices)
faces = [tuple(face.vertices) for face in result.polygons]
bpy.data.objects.remove(trouser_obj, do_unlink=True)

for side, ankle, knee in stance:
    foot = (ankle, side*16, 0)
    outward = (-side*0.29, 1, 0)
    loft(foot, UP, [(0, 12.6, 4.7, 6, 0), (0.5, 13.4, 5.1, 6, 0),
                    (1.7, 13.5, 5.3, 6, 0)], hair, outward)
    loft(foot, UP, [(1.4, 13.3, 5.1, 6, 0), (4, 13.2, 5.4, 6, 0),
                    (6, 11.8, 5.1, 5, 0), (7, 9, 4.8, 2.6, 0),
                    (10, 6, 4.5, 0, 0), (14, 5, 4, 0, 0)], leather, outward)

torso_start = len(vertices)
loft(hip, spine, [
    (10, 11, 15, 0, 0), (16, 11.5, 15, 0, 0), (18, 13, 17, 0, 0),
    (21, 14.4, 18, 0, 0), (23, 13, 17, 0, 0), (27, 13.6, 17, 0, 0),
    (31, 13, 16, 0, 0), (38, 14, 18, 0, 0), (43, 14, 19, 0, 0),
    (50, 13, 21, 0, 0), (55, 11, 21, 0, 0), (58, 9.5, 18, 0, 0),
    (61, 8.2, 10, 0, 0), (62, 7, 7, 0, 0)
], shirt, shoulders, 32, 0.092)
loft(hip, spine, [
    (6, 16.1, 20.5, 0, 0), (8, 15.7, 19.9, 0, 0), (10, 14, 18.8, 0, 0),
    (12, 14.2, 18, 0, 0), (14, 13.5, 17, 0, 0), (17, 13.8, 17, 0, 0)
], sash, sides=28, folds=0.032)
loft(hip, spine, [(8.4, 16.1, 20.5, 0, 0), (9.2, 15.9, 20.3, 0, 0)],
     (0.45, 0.22, 0.075), sides=28, folds=0.028)

rod((36, 0, 117), (51, 0, 120), 6.6, skin)
loft(hip, spine, [(59, 9.3, 10, 0, 0), (60, 9.6, 10, 0, 0),
                  (64, 7.9, 8.6, 0, 0)], shirt, shoulders, 24, 0.045)
head = Vector((53, 0, 120))
crown = Vector((0.86, 0, 0.51)).normalized()
gaze = LEFT.cross(crown)
loft(head, crown, [
    (-11, 3, 3, 5, 0), (-9, 6, 5.6, 3, 0), (-6, 7, 6.5, 2, 0),
    (-3, 8.9, 7.4, 1, 0), (-1, 9.7, 7.6, 0, 0), (1, 9.4, 7.6, 0, 0),
    (2, 10, 7.7, 0, 0), (6, 9.6, 7.8, 0, 0), (10, 6.6, 6, 0, 0)
], skin, sides=24)
oval(head - gaze*3 + crown*2, (8, 8, 9.6), hair, crown)
oval(head + gaze*9.7 - crown*2, (2.1, 1.65, 2.8), skin, crown)
for s in (-1, 1):
    oval(head + LEFT*(7.4*s) - crown*1.2, (1.65, 1.1, 2.9), skin, crown)
    oval(head + LEFT*(3.5*s) + gaze*8.7 + crown*1.5, (0.95, 2.4, 0.62), hair, crown)
    oval(head + LEFT*(3.5*s) + gaze*8.6, (0.79, 1.65, 0.36), hair, crown)
    oval(head + LEFT*(1.9*s) + gaze*9.5 - crown*5, (1.05, 2.4, 1), hair, crown)
loft(head, crown, [(-12.2, 2, 3, 5, 0), (-10, 5.6, 5.6, 3.8, 0),
                   (-7, 7.6, 6.7, 2.4, 0), (-5, 6.5, 7, 1, 0)], hair, sides=20)
loft(head, crown, [
    (2.7, 10.1, 8.4, 0, 0), (4, 11.6, 9.5, 0, 0), (6, 12, 10, 0, 0),
    (10, 10.4, 8.9, -0.6, 0), (13, 8.8, 7.6, -1, 0), (14, 6, 5, -1, 0),
    (14.3, 3, 3, -1, 0)
], linen, sides=28, folds=0.05)
for i, tilt in enumerate((0.13, -0.1, 0.08)):
    loft(head + crown*(4 + i*1.95), crown + LEFT*tilt, [
        (-1, 11.4, 9.5, 0, 0), (0, 12.1, 10, 0, 0), (1.7, 11.9, 9.8, 0, 0),
        (2.6, 10.8, 9, 0, 0)
    ], linen, sides=28, folds=0.032)

torso = range(torso_start, len(vertices))
tool_start = len(vertices)
grip = Vector((36, -19, 87))
shaft = Vector((23, 24, -27)).normalized()
across = UP.cross(shaft).normalized()
socket = grip + shaft*119
rod(grip - shaft*21, socket + shaft*3, 1.75, wood, across, 16)
rod(socket - shaft*4, socket + shaft*2, 2.5, iron, across, 16)
blade = Vector((-0.6, -0.63, -1))
length = socket.z * blade.length
loft(socket, blade, [
    (0, 1.3, 2, 0, 0), (3, 1, 3.6, 0, 0), (6, 0.6, 6, 0, 0),
    (length, 0.24, 7.2, 0, 0)
], iron, across)

tool = range(tool_start, len(vertices))
arms = []
for side, shoulder, elbow, hand in [
    (-1, (29, -18, 119), (7, -29, 98), grip),
    (1, (41, 18, 114), (49, 23, 85), grip + shaft*43)
]:
    elbow = Vector(elbow)
    shoulder = Vector(shoulder)
    upper = elbow - shoulder
    forearm = (hand - elbow).normalized()
    d = upper.length
    sleeve_start = len(vertices)
    loft(shoulder, upper, [
        (-7, 3, 3, 0, 0), (-4, 7, 7, 0, 0), (0, 8, 8, 0, 0),
        (6, 8.6, 8, 0, 0), (12, 8, 7.4, 0, 0), (18, 7, 7, 0, 0),
        (21, 7.8, 7.6, 0, 0), (24, 7, 7, 0, 0), (d-3, 7.3, 7.6, 0, 0),
        (d+1, 7.4, 7, 0, 0), (d+4, 5.4, 5, 0, 0), (d+6, 3, 3, 0, 0)
    ], shirt, sides=24, folds=0.085)
    wrist_start = len(vertices)
    loft(elbow, forearm, [
        (-4, 4, 4, 0, 0), (0, 6, 6, 0, 0), (4, 7, 7, 0, 0),
        (7, 6.4, 6.5, 0, 0), (8, 7.2, 7.3, 0, 0), (11, 7, 7, 0, 0),
        (12, 6.3, 6.5, 0, 0), (13, 6.7, 6.8, 0, 0), (14, 6.2, 6.3, 0, 0)
    ], shirt, sides=24, folds=0.066)
    loft(elbow, forearm, [
        (8, 4.8, 5, 0, 0), (14, 4.5, 4.6, 0, 0),
        (20, 3.4, 3.8, 0, 0), ((hand-elbow).length-6, 2.6, 3.2, 0, 0),
        ((hand-elbow).length-1, 3, 3.4, 0, 0)
    ], skin)
    palm_start = len(vertices)
    palm = (shaft*forearm.dot(shaft) - forearm).normalized()
    knuckles = shaft.cross(palm)
    oval(hand + palm*2.3 - forearm*1.6, (2.7, 4, 5.4), skin, shaft, knuckles)
    for index in range(4):
        center = hand + shaft*(index-1.5)*2
        oval(center + knuckles*2.21, (3.35, 1.6, 1.15), skin, shaft, knuckles)
        oval(center - palm*2, (1.4, 2.25, 1.08), skin, shaft, knuckles)
    oval(hand - knuckles*2.5 + shaft*side*2.1, (3.5, 1.5, 1.7), skin, shaft, knuckles)
    arms.append((shoulder, elbow, hand, range(sleeve_start, wrist_start),
                 range(wrist_start, palm_start), range(palm_start, len(vertices))))


def stroke(obj, name, lean, shift, tilt):
    pose = obj.shape_key_add(name=name, from_mix=False)
    back = Matrix.Rotation(lean, 3, LEFT)
    blade = Matrix.Rotation(tilt, 3, across)
    handle = grip + Vector(shift)

    def move(indices, origin, target, rotation):
        for i in indices:
            pose.data[i].co = (target + rotation @ (vertices[i] - origin)) / 100

    move(torso, hip, hip, back)
    move(tool, grip, handle, blade)
    for shoulder, elbow, hand, sleeve, wrist, fingers in arms:
        start = hip + back @ (shoulder - hip)
        end = handle + blade @ (hand - grip)
        axis = (end - start).normalized()
        upper = elbow - shoulder
        lower = hand - elbow
        distance = (end - start).length
        along = (upper.length_squared - lower.length_squared + distance**2) / (2 * distance)
        bend = (upper - axis * upper.dot(axis)).normalized()
        joint = start + axis * along + bend * sqrt(upper.length_squared - along**2)
        move(sleeve, shoulder, start, upper.rotation_difference(joint - start))
        move(wrist, elbow, joint, lower.rotation_difference(end - joint))
        move(fingers, grip, handle, blade)

mesh = bpy.data.meshes.new("Gardener and hoe")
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
    for j in range(16):
        angle = 2.4*j
        ray = (normal + (cos(angle)*tangent + sin(angle)*bitangent)*(0.3+j/8)).normalized()
        distance = surface.ray_cast(point + normal*0.03, ray, 26)[3]
        if distance is not None:
            shade -= 0.054*(1-distance/26)
    entry.color = (*[c*shade for c in color], 1)

obj = bpy.data.objects.new("Gardener", mesh)
bpy.context.collection.objects.link(obj)
obj.shape_key_add(name="Basis")
stroke(obj, "Draw", -0.07, (-10, -8, 0), 0)
stroke(obj, "Raise", -0.15, (-4, -3, 9), -0.08)
material = bpy.data.materials.new("Work clothes and tool")
material.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.92
mesh.materials.append(material)
bpy.ops.export_scene.gltf(filepath=str(ROOT / "public/gardener.glb"), export_vertex_color="ACTIVE",
                          export_yup=True, export_cameras=False, export_morph_normal=False)
