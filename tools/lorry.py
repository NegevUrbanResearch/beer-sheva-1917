"""Original CC0 late-1920s commercial lorry. Dimensions and finish are inferred.

Blender 5.3: blender -b --factory-startup --disable-autoexec --python-exit-code 1
  -P tools/lorry.py -- --evidence <directory>
The GLB uses metres, +X forward, +Y up, +Z right, ground at Y=0.
No external geometry, textures, logos, or scans are used.
"""

import argparse
import hashlib
import json
import sys
from math import cos, pi, sin, tau
from pathlib import Path
from random import Random

import bmesh
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
PAINT = (0.075, 0.143, 0.132)
EDGE = (0.035, 0.055, 0.052)
IRON = (0.052, 0.053, 0.049)
STEEL = (0.32, 0.33, 0.30)
WOOD = (0.34, 0.217, 0.112)
RUBBER = (0.033, 0.032, 0.029)
RNG = Random(1930)
PARTS = {name: [[], [], []] for name in ('Coachwork', 'Metal', 'Rubber', 'Glass')}
WHEELS = [(1.67, y) for y in (-0.82, 0.82)] + [
    (-1.67, y) for y in (-0.98, -0.73, 0.73, 0.98)]


def solid(name, points, faces, color, smooth=False):
    verts, polygons, shades = PARTS[name]
    start = len(verts)
    verts.extend(points)
    polygons.extend((tuple(start+i for i in face), smooth) for face in faces)
    shades.extend([color] * len(points))


def box(center, size, color, material='Coachwork', bevel=0):
    x, y, z = center
    a, b, c = (v/2 for v in size)
    if bevel:
        bpy.ops.mesh.primitive_cube_add(size=1, location=center)
        obj = bpy.context.object
        obj.scale = size
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        modifier = obj.modifiers.new('Panel edge', 'BEVEL')
        modifier.width = bevel
        modifier.segments = 2
        bpy.ops.object.modifier_apply(modifier=modifier.name)
        solid(material, [obj.matrix_world @ v.co for v in obj.data.vertices],
              [tuple(p.vertices) for p in obj.data.polygons], color)
        bpy.data.objects.remove(obj, do_unlink=True)
        return
    solid(material, [(x+i*a, y+j*b, z+k*c) for k in (-1, 1)
                     for j in (-1, 1) for i in (-1, 1)],
          [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3),
           (0, 4, 6, 2), (1, 3, 7, 5)], color)


def tube(a, b, radius, color=IRON, material='Metal', sides=10):
    axis = Vector(b)-Vector(a)
    normal = axis.normalized()
    u = normal.orthogonal().normalized()
    v = normal.cross(u)
    points = [Vector(p)+radius*(u*cos(i*tau/sides)+v*sin(i*tau/sides))
              for p in (a, b) for i in range(sides)]
    faces = [tuple(reversed(range(sides))), tuple(range(sides, sides*2))]
    faces.extend((i, (i+1) % sides, (i+1) % sides+sides, i+sides) for i in range(sides))
    solid(material, points, faces, color, True)


def line(points, radius, color=IRON, material='Metal', sides=8):
    for a, b in zip(points, points[1:]):
        tube(a, b, radius, color, material, sides)


def profile_x(rows, color, material='Coachwork'):
    points = [(x, y*w, z) for x, w, low, high in rows for y, z in
              [(-1, low), (1, low), (1, high), (-1, high)]]
    faces = [(3, 2, 1, 0), tuple(range(len(points)-4, len(points)))]
    for j in range(len(rows)-1):
        faces.extend((4*j+i, 4*j+(i+1) % 4, 4*(j+1)+(i+1) % 4, 4*(j+1)+i)
                     for i in range(4))
    solid(material, points, faces, color)


def lathe_y(x, y, z, rows, color, material, segments=48):
    points = [(x+r*cos(tau*i/segments), y+w, z+r*sin(tau*i/segments))
              for w, r in rows for i in range(segments)]
    faces = []
    for j in range(len(rows)-1):
        faces.extend((j*segments+i, j*segments+(i+1) % segments,
                      (j+1)*segments+(i+1) % segments, (j+1)*segments+i)
                     for i in range(segments))
    solid(material, points, faces, color, True)


def wheel(x, y):
    r = 0.48
    lathe_y(x, y, r, [(-.09, .29), (-.10, .39), (-.08, .455), (-.05, r),
                     (.05, r), (.08, .455), (.10, .39), (.09, .29)], RUBBER, 'Rubber')
    lathe_y(x, y, r, [(-.092, .0), (-.092, .29), (-.085, .315), (.085, .315),
                     (.092, .29), (.092, .0)], PAINT, 'Coachwork')
    for side in (-1, 1):
        face = y + side*.096
        lathe_y(x, face, r, [(0, .27), (side*.008, .28), (side*.008, .30),
                            (0, .305)], STEEL, 'Metal')
        tube((x, face, r), (x, face+side*.055, r), .112, IRON, sides=16)
        tube((x, face+side*.056, r), (x, face+side*.064, r), .074, STEEL, sides=16)
        for i in range(6):
            t = i*tau/6
            tube((x+.155*cos(t), face, r+.155*sin(t)),
                 (x+.155*cos(t), face+side*.016, r+.155*sin(t)), .017, STEEL, sides=6)
        for i in range(8):
            t = (i+.5)*tau/8
            tube((x+.215*cos(t), face, r+.215*sin(t)),
                 (x+.215*cos(t), face+side*.003, r+.215*sin(t)), .026,
                 EDGE, 'Coachwork', 12)
    for i in range(48):
        t = tau*i/48
        a, b = t-.012, t+.012
        points = [(x+rad*cos(angle), y+w, r+rad*sin(angle)) for rad in (.476, .480)
                  for w, angle in [(-.052, a), (.052, a+.035), (.052, b+.035), (-.052, b)]]
        solid('Rubber', points, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4),
                                (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)],
              (.045, .043, .038))


def fender(x, side, width=.38):
    points = []
    n = 28
    for i in range(n):
        t = -.20+(pi+.40)*i/(n-1)
        for radius, y in [(.575, side*(.83-width/2)), (.575, side*(.83+width/2)),
                          (.605, side*(.83+width/2)), (.605, side*(.83-width/2))]:
            points.append((x+radius*cos(t), y, .48+radius*sin(t)))
    faces = [(3, 2, 1, 0), tuple(range((n-1)*4, n*4))]
    for i in range(n-1):
        faces.extend((i*4+j, i*4+(j+1) % 4, (i+1)*4+(j+1) % 4, (i+1)*4+j)
                     for j in range(4))
    solid('Coachwork', points, faces, EDGE, True)


def chassis():
    for y in (-.47, .47):
        box((-.25, y, .63), (4.95, .105, .17), IRON, 'Metal')
    for x in (-2.55, -1.67, -.65, .3, 1.67, 2.1):
        box((x, 0, .65), (.11, 1.03, .13), IRON, 'Metal')
    for x in (-1.67, 1.67):
        tube((x, -1.04, .48), (x, 1.04, .48), .065, IRON, sides=12)
        for y in (-.47, .47):
            for leaf in range(4):
                z = .61+leaf*.019
                line([(x-.53+leaf*.045, y, z+.07), (x-.28, y, z),
                      (x, y, z-.035), (x+.28, y, z), (x+.53-leaf*.045, y, z+.07)],
                     .012, STEEL, sides=6)
            for dx in (-.13, .13):
                line([(x+dx, y-.06, .44), (x+dx, y-.06, .75),
                      (x+dx, y+.06, .75), (x+dx, y+.06, .44)], .011, IRON)
    lathe_y(-1.67, 0, .48, [(-.15, .04), (-.12, .14), (0, .19), (.12, .14), (.15, .04)], IRON, 'Metal', 24)
    tube((-1.67, 0, .48), (.9, 0, .67), .043, IRON)
    tube((.7, -.34, .54), (-.70, -.34, .43), .035, STEEL)
    tube((-.7, -.34, .43), (-1.3, -.34, .43), .09, IRON)
    tube((-1.3, -.34, .43), (-2.74, -.70, .40), .035, STEEL)


def cab():
    profile_x([(.75, .60, .84, 1.53), (1.95, .47, .85, 1.46),
               (2.07, .47, .85, 1.46)], PAINT)
    box((2.10, 0, 1.16), (.10, 1.01, .70), STEEL, 'Metal', .025)
    box((2.158, 0, 1.16), (.012, .87, .56), IRON, bevel=.015)
    for y in range(-18, 19):
        box((2.168, y*.022, 1.16), (.012, .006, .52), STEEL, 'Metal')
    tube((2.11, 0, 1.52), (2.11, 0, 1.57), .043, STEEL)
    tube((2.11, 0, 1.575), (2.11, 0, 1.588), .055, STEEL)
    line([(2.15, -.47, 1.46), (.77, -.60, 1.53)], .009, EDGE)
    line([(2.15, .47, 1.46), (.77, .60, 1.53)], .009, EDGE)
    for side in (-1, 1):
        for i in range(13):
            x = .96+i*.068
            y = side*(.60-(x-.75)*.13/1.20+.003)
            line([(x, y, 1.06), (x-.035, y, 1.34)], .006, EDGE, 'Coachwork', 6)
        box((.22, side*.706, 1.16), (1.10, .065, .70), PAINT, bevel=.025)
        box((.22, side*.744, 1.18), (.91, .008, .49), EDGE, bevel=.015)
        box((.22, side*.751, 1.19), (.88, .012, .46), PAINT, bevel=.015)
        for x in (-.23, .69):
            for z in (1.0, 1.38):
                tube((x, side*.762, z), (x, side*.772, z), .012, STEEL, sides=8)
        line([(-.28, side*.72, 1.52), (-.28, side*.72, 2.24),
              (.64, side*.72, 2.24), (.73, side*.72, 1.52)], .031, PAINT, 'Coachwork')
        box((.20, side*.72, 1.54), (1.07, .075, .065), EDGE)
        tube((-.13, side*.778, 1.45), (.04, side*.778, 1.45), .015, STEEL)
        for z in (.94, 1.43):
            box((.67, side*.77, z), (.062, .027, .09), IRON, 'Metal')
        box((.35, side*.895, .70), (1.25, .31, .07), EDGE, bevel=.025)
        for rib in range(5):
            box((.35, side*(.79+rib*.045), .742), (1.10, .013, .012), STEEL, 'Metal')
        fender(1.67, side)
        line([(.51, side*.73, 1.84), (.59, side*.92, 1.95)], .012, IRON)
        box((.60, side*.95, 1.97), (.024, .15, .12), IRON, 'Metal', .018)
        box((.616, side*.95, 1.97), (.008, .12, .09), STEEL, 'Metal', .012)
        tube((1.98, side*.57, 1.19), (1.98, side*.75, 1.19), .027, IRON)
        tube((1.98, side*.75, 1.19), (2.08, side*.75, 1.19), .104, STEEL, sides=24)
        tube((2.081, side*.75, 1.19), (2.089, side*.75, 1.19), .086,
             (.82, .73, .49), 'Coachwork', 24)
        for j in (-1, 0, 1):
            line([(2.092, side*.75+j*.022, 1.12), (2.092, side*.75+j*.022, 1.26)],
                 .002, (.54, .51, .36), 'Coachwork', 5)
    box((-.34, 0, 1.31), (.09, 1.48, .88), PAINT, bevel=.025)
    box((-.34, 0, 2.18), (.09, 1.48, .14), PAINT, bevel=.02)
    for side in (-1, 1):
        box((-.34, side*.52, 1.93), (.09, .44, .37), PAINT, bevel=.015)
    for z in (1.795, 2.105):
        box((-.392, 0, z), (.018, .64, .035), EDGE, bevel=.01)
    for y in (-.305, .305):
        box((-.392, y, 1.95), (.018, .035, .31), EDGE, bevel=.01)
    box((-.404, 0, 1.96), (.008, .57, .25), (.14, .19, .18), 'Glass')
    box((.75, 0, 1.72), (.085, 1.43, .25), PAINT, bevel=.015)
    for y in (-.70, 0, .70):
        line([(.75, y, 1.81), (.63, y, 2.27)], .026, EDGE, 'Coachwork')
    box((.64, 0, 2.27), (.07, 1.46, .065), EDGE)
    solid('Glass', [(.746, -.67, 1.83), (.746, .67, 1.83),
                    (.637, .67, 2.24), (.637, -.67, 2.24)], [(0, 1, 2, 3)], (.24, .31, .28))
    for y in (-.32, .32):
        line([(.66, y, 2.19), (.705, y-.12, 1.98)], .006, IRON)
    profile_x([(-.48, .80, 2.27, 2.35), (-.31, .82, 2.29, 2.42),
               (.47, .82, 2.29, 2.42), (.78, .80, 2.27, 2.35)], EDGE)
    box((-.04, 0, 1.17), (.55, 1.19, .21), (.12, .075, .043), bevel=.06)
    box((-.25, 0, 1.43), (.16, 1.19, .45), (.12, .075, .043), bevel=.06)
    box((.21, 0, .89), (1.06, 1.34, .09), EDGE)
    for y in (-.49, -.34, -.18):
        tube((.50, y, .95), (.43, y, 1.05), .013, STEEL)
        box((.43, y, 1.06), (.08, .065, .025), IRON, 'Metal', .005)
    box((.48, 0, 1.59), (.20, 1.25, .13), (.18, .12, .07), bevel=.025)
    for y, radius in [(-.38, .067), (-.20, .038), (-.06, .038)]:
        tube((.369, y, 1.61), (.362, y, 1.61), radius, STEEL)
        tube((.359, y, 1.61), (.353, y, 1.61), radius*.78, EDGE, 'Coachwork')
    axis = Vector((-.38, 0, .50)).normalized()
    center = Vector((.20, -.40, 1.60))
    tube((.51, -.40, 1.13), center, .024, IRON)
    u, v = Vector((0, 1, 0)), axis.cross(Vector((0, 1, 0)))
    rim = [center+.215*(u*cos(tau*i/32)+v*sin(tau*i/32)) for i in range(33)]
    line(rim, .015, (.19, .11, .05), 'Coachwork')
    for i in range(3):
        tube(center, rim[i*10], .01, STEEL)
    tube(center-axis*.015, center+axis*.015, .043, STEEL)
    line([(.19, .10, .91), (.16, .10, 1.26), (.08, .10, 1.36)], .012, STEEL)
    tube((.08, .10, 1.35), (.08, .10, 1.39), .027, EDGE, 'Coachwork')
    box((2.30, 0, .61), (.12, 1.93, .14), IRON, 'Metal', .025)
    for side in (-1, 1):
        tube((2.15, side*.44, .68), (2.31, side*.70, .61), .025, IRON)


def cargo_bed():
    for i in range(12):
        tint = RNG.uniform(.88, 1.12)
        box((-1.66, (i-5.5)*.141, 1.02), (2.52, .136, .065),
            tuple(c*tint for c in WOOD), bevel=.006)
    for side in (-1, 1):
        fender(-1.67, side, .55)
        for i in range(4):
            color = tuple(c*RNG.uniform(.86, 1.1) for c in WOOD)
            box((-1.66, side*.91, 1.15+i*.15), (2.56, .055, .133), color, bevel=.005)
            for g in range(3):
                x = RNG.uniform(-2.8, -.6)
                box((x, side*.940, 1.15+i*.15+RNG.uniform(-.045, .045)),
                    (RNG.uniform(.13, .38), .002, .003), tuple(c*.69 for c in color))
        for x in (-2.88, -2.05, -1.24, -.43):
            box((x, side*.956, 1.35), (.058, .035, .72), EDGE)
            for z in (1.12, 1.28, 1.44, 1.60):
                tube((x, side*.976, z), (x, side*.985, z), .014, STEEL, sides=8)
        for x in (-2.69, -.64):
            tube((x, side*.966, 1.04), (x, side*.966, 1.16), .018, STEEL)
        box((-1.65, side*.75, .92), (2.54, .11, .14), EDGE)
        tube((-2.74, side*.93, .91), (-2.74, side*.93, .95), .042, IRON)
    for x in (-2.96, -.37):
        for i in range(4):
            box((x, 0, 1.15+i*.15), (.055, 1.82, .133), WOOD, bevel=.005)
        for y in (-.77, 0, .77):
            box((x-.036, y, 1.35), (.025, .064, .70), EDGE)
    for y in (-.67, .67):
        box((-3.00, y, 1.09), (.025, .20, .065), IRON, 'Metal')
        tube((-3.02, y-.11, 1.09), (-3.02, y+.11, 1.09), .027, STEEL)
        line([(-2.96, y, 1.58), (-2.95, y*.75, 1.20)], .009, STEEL)
    box((-2.97, 0, .77), (.09, 1.82, .14), IRON, 'Metal', .015)
    box((-3.025, -.55, .79), (.023, .13, .095), (.27, .025, .018), bevel=.018)
    box((-3.025, .30, .78), (.027, .36, .13), EDGE)


def make_meshes():
    for name, (points, faces, colors) in PARTS.items():
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(points, [], [f for f, _ in faces])
        mesh.update()
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(mesh)
        bm.free()
        color_attr = mesh.color_attributes.new(name='Color', type='FLOAT_COLOR', domain='POINT')
        for entry, color in zip(color_attr.data, colors):
            entry.color = (*color, 1)
        for face, (_, smooth) in zip(mesh.polygons, faces):
            face.use_smooth = smooth
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        obj['reconstruction'] = 'Original inferred late-1920s commercial lorry, CC0 1.0'
        material = bpy.data.materials.new(name)
        bsdf = material.node_tree.nodes['Principled BSDF']
        bsdf.inputs['Roughness'].default_value = .84
        vertex = material.node_tree.nodes.new('ShaderNodeVertexColor')
        vertex.layer_name = 'Color'
        material.node_tree.links.new(vertex.outputs['Color'], bsdf.inputs['Base Color'])
        if name == 'Metal':
            bsdf.inputs['Metallic'].default_value = .65
            bsdf.inputs['Roughness'].default_value = .46
        elif name == 'Glass':
            bsdf.inputs['Alpha'].default_value = .22
            bsdf.inputs['Roughness'].default_value = .21
            material.surface_render_method = 'DITHERED'
            material.use_transparency_overlap = False
        mesh.materials.append(material)


def inspect_export(path, evidence):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(path))
    objects = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    points = [o.matrix_world @ v.co for o in objects for v in o.data.vertices]
    bounds = [[min(p[i] for p in points), max(p[i] for p in points)] for i in range(3)]
    # Import converts glTF Y-up back to Blender Z-up.
    rubber = next(o for o in objects if o.name == 'Rubber')
    tire_points = [rubber.matrix_world @ v.co for v in rubber.data.vertices]
    measurements = []
    for x, y in WHEELS:
        near = [p for p in tire_points if abs(p.x-x) < .485 and abs(p.y-y) < .105]
        low = min(p.z for p in near)
        assert abs(low) < .0011, (x, y, low)
        measurements.append({'contact_gltf': [x, 0, -y], 'minimum_height_m': low})
    for o in objects:
        o.data.calc_loop_triangles()
    metrics = {
        'asset': 'public/models/lorry.glb', 'sha256': hashlib.sha256(path.read_bytes()).hexdigest(),
        'bytes': path.stat().st_size, 'axis': '+X forward, +Y up, +Z right',
        'dimensions_gltf_m': [bounds[0][1]-bounds[0][0], bounds[2][1]-bounds[2][0], bounds[1][1]-bounds[1][0]],
        'bounds_blender_m': bounds, 'wheel_contacts': measurements,
        'mesh_count': len(objects), 'material_count': len({m.name for o in objects for m in o.data.materials}),
        'triangles': sum(len(o.data.loop_triangles) for o in objects),
        'vertices': sum(len(o.data.vertices) for o in objects),
        'method': 'Original procedural reconstruction, all dimensions inferred, CC0 1.0',
    }
    assert metrics['triangles'] < 50000
    assert metrics['mesh_count'] == 4
    assert abs(bounds[2][0]) < .0011
    (evidence/'geometry.json').write_text(json.dumps(metrics, indent=2)+'\n')
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 32
    scene.world = bpy.data.worlds.new('Inspection sky')
    scene.world.color = (.48, .48, .48)
    scene.render.resolution_x = 1400
    scene.render.resolution_y = 950
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = 'AgX'
    bpy.ops.mesh.primitive_plane_add(size=200)
    ground = bpy.context.object
    mat = bpy.data.materials.new('Inspection ground')
    mat.diffuse_color = (.43, .35, .25, 1)
    ground.data.materials.append(mat)
    bpy.ops.object.light_add(type='AREA', location=(3, -5, 8))
    light = bpy.context.object
    light.data.energy = 1400
    light.data.shape = 'DISK'
    light.data.size = 6
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    for name, position, target, scale in [
        ('front-quarter', (7, -8, 5.3), (-.3, 0, 1.1), 7.2),
        ('rear-quarter', (-7, 7, 4.3), (-.3, 0, 1.1), 7.2),
        ('wheel-level', (4.8, -7, .72), (0, 0, .68), 6.5),
        ('cab-detail', (3.9, -4, 2.9), (.45, -.1, 1.52), 3.6),
    ]:
        camera.location = position
        camera.rotation_euler = (Vector(target)-camera.location).to_track_quat('-Z', 'Y').to_euler()
        camera.data.type = 'ORTHO'
        camera.data.ortho_scale = scale
        scene.render.filepath = str(evidence/f'{name}.png')
        bpy.ops.render.render(write_still=True)
    print(json.dumps(metrics, indent=2))


parser = argparse.ArgumentParser()
parser.add_argument('--evidence', type=Path, required=True)
args = parser.parse_args(sys.argv[sys.argv.index('--')+1:])
args.evidence.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
chassis()
for wx, wy in WHEELS:
    wheel(wx, wy)
cab()
cargo_bed()
make_meshes()
destination = ROOT/'public/models/lorry.glb'
destination.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(destination), export_format='GLB', export_yup=True,
                          export_vertex_color='ACTIVE', export_cameras=False,
                          export_animations=False, export_extras=True)
inspect_export(destination, args.evidence)
