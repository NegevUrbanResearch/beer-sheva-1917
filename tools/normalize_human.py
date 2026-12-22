"""Blender 5.3 -b --factory-startup --disable-autoexec -P tools/normalize_human.py

Save the CC0 ZIP linked in public/THIRD_PARTY.txt as archives/animated-human.zip.
Retain the source topology, skin weights and joint centers. Collapse fingers,
align the rest axes and key five in-place loops for the viewer's stride.
"""
import hashlib
import tempfile
import zipfile
from math import acos, atan2, cos, hypot, pi, sin
from pathlib import Path

import bpy
from mathutils import Quaternion, Vector

ROOT = Path(__file__).resolve().parents[1]
archive = ROOT / 'archives/animated-human.zip'
assert hashlib.sha256(archive.read_bytes()).hexdigest() == 'dcd72162b5e59495efc629fb624d9e1deb12124b68291ad4fa3ce66b4fc24db3'
with tempfile.TemporaryDirectory() as folder, zipfile.ZipFile(archive) as pack:
    path = pack.extract('Animated Human by @Quaternius/Blend/Animated Human.blend', folder)
    bpy.ops.wm.open_mainfile(filepath=path, use_scripts=False)

source = bpy.data.objects['Human_Mesh']
skeleton = bpy.data.objects['Human Armature']
points = [source.matrix_world @ v.co for v in source.data.vertices]
sole = min(v.z for v in points)
scale = 1.72 / (max(v.z for v in points) - sole)


def meters(v):
    return Vector((v.y, -v.x, v.z - sole)) * scale


names = {'Hips': 'hips', 'Spine': 'torso', 'Head': 'head'}
for side, suffix in [('Left', 'l'), ('Right', 'r')]:
    for joint, name in zip(['Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot'],
                           ['arm', 'elbow', 'hand', 'thigh', 'knee', 'foot']):
        names[side + joint] = name + '_' + suffix


def ancestor(bone):
    while bone and bone.name not in names:
        bone = bone.parent
    return names[bone.name] if bone else None


bones = {names[b.name]: (ancestor(b.parent), meters(skeleton.matrix_world @ b.head_local))
         for b in skeleton.data.bones if b.name in names}
bones['head'][1].z -= 0.021
bones['face'] = ('head', bones['head'][1] + Vector((0, -0.115, 0.072)))
groups = [ancestor(skeleton.data.bones[g.name]) for g in source.vertex_groups]
weights = []
for v in source.data.vertices:
    skin = {}
    for g in v.groups:
        joint = groups[g.group]
        skin[joint] = skin.get(joint, 0) + g.weight
    top = sorted(skin.items(), key=lambda pair: -pair[1])[:4]
    total = sum(weight for _, weight in top)
    weights.append({name: w / total for name, w in top if w})
faces = [tuple(f.vertices) for f in source.data.loop_triangles]
swatches = [round(source.data.uv_layers.active.data[f.loops[0]].uv.y, 2) for f in source.data.loop_triangles]
assert 1500 <= len(faces) <= 3000
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
mesh = bpy.data.meshes.new('Base')
vertices = [meters(p) for p in points]
for v in vertices:
    if v.z > 1.605:
        v.x *= 0.88
        v.y *= 0.85
mesh.from_pydata(vertices, [], faces)
mesh.update()
for polygon in mesh.polygons:
    polygon.use_smooth = True
body = bpy.data.objects.new('Body', mesh)
scene.collection.objects.link(body)
material = bpy.data.materials.new('Matte')
material.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.9
mesh.materials.append(material)
colors = mesh.color_attributes.new(name='Palette', type='FLOAT_COLOR', domain='CORNER')
slots = mesh.attributes.new(name='_slot', type='FLOAT', domain='CORNER')
palette = {'skin': (0.36, 0.15, 0.075), 'shirt': (0.66, 0.52, 0.35),
           'trousers': (0.12, 0.09, 0.07), 'shoes': (0.038, 0.022, 0.014),
           'hair': (0.029, 0.018, 0.012)}
for face, swatch in zip(mesh.polygons, swatches):
    x, _, h = face.center
    arm = abs(x) > 0.175 and h > 1.1
    region = ('hair' if swatch in (0.58, 0.70) else 'skin' if h > 1.414 or abs(x) > 0.72 else 'shirt' if arm or h > 0.94
              else 'shoes' if h < 0.10 else 'trousers')
    for index in face.loop_indices:
        slots.data[index].value = list(palette).index(region)
        colors.data[index].color = (*palette[region], 1)

rig = bpy.data.objects.new('Person', bpy.data.armatures.new('Person'))
scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')
for name, (parent, center) in bones.items():
    b = rig.data.edit_bones.new(name)
    b.head = center
    b.tail = center + Vector((0, 0, 0.08))
    if parent:
        b.parent = rig.data.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
body.parent = rig
body.modifiers.new('Skin', 'ARMATURE').object = rig
for name in bones:
    group = body.vertex_groups.new(name=name)
    for i, skin in enumerate(weights):
        if name in skin:
            group.add([i], skin[name], 'REPLACE')


def rotate(name, x=0, y=0, z=0):
    bone = rig.pose.bones[name]
    bone.rotation_quaternion = Quaternion((0, 1, 0), y) @ Quaternion((1, 0, 0), x) @ Quaternion((0, 0, 1), z)
    bone.keyframe_insert('rotation_quaternion', frame=frame)


scene.render.fps = 24
rig.animation_data_create()
for clip, frames in [('idle', 120), ('walk', 24), ('talk', 84), ('sit', 96), ('work', 72)]:
    rig.animation_data.action = bpy.data.actions.new(clip)
    for frame in range(0, frames + 1, 2):
        t = frame * 2 * pi / frames
        walk = clip == 'walk'
        sit = clip == 'sit'
        work = (1 - cos(t)) / 2 if clip == 'work' else 0
        hips = rig.pose.bones['hips']
        hips.location.y = -0.354 if sit else -0.012 - 0.046 * cos(t) ** 2 if walk else 0
        hips.keyframe_insert('location', frame=frame)
        rotate('torso', 0.025 + 0.015 * sin(t) + 0.47 * work + 0.09 * sit, (0.11 if walk else 0.055) * sin(t))
        rotate('head', 0.045 * sin(2*t) + work * 0.18, 0.17 * sin(t) if not walk else 0)
        for side, suffix in [(1, '_l'), (-1, '_r')]:
            thigh, knee, motion = (-1.47, 1.48, 0) if sit else (0, 0, 0)
            if walk:
                phase = (frame / frames + (0.5 if side > 0 else 0)) % 1
                swing = max(0, 2 * phase - 1)
                reach = 0.25 - phase + swing**2 * (3 - 2*swing)
                drop = 0.769 + hips.location.y - 0.085 * sin(pi * swing)**2
                half = acos(min(1, hypot(reach, drop) / 0.77))
                thigh = -atan2(reach, drop) - half + 0.022
                knee = 2 * half - 0.095
                motion = 4 * reach
            rotate('thigh' + suffix, thigh)
            rotate('knee' + suffix, knee)
            rotate('foot' + suffix, -thigh - knee)
            gesture = (0.5 - 0.5*cos(t)) if clip in ('talk', 'sit') and side < 0 else 0
            rotate('arm' + suffix, 0.33 * motion - 0.25 * gesture - 0.37 * work - 0.28 * sit,
                   0, -side * 1.23)
            rotate('elbow' + suffix, 0, -side * (0.19 + gesture * 1.05 + 0.48 * sit + 0.38 * work))
    track = rig.animation_data.nla_tracks.new()
    track.name = clip
    track.strips.new(clip, 0, rig.animation_data.action)
    rig.animation_data.action = None

bpy.ops.export_scene.gltf(filepath=str(ROOT / 'public/person.glb'), export_vertex_color='ACTIVE',
                          export_yup=True, export_attributes=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True)
