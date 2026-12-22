from math import copysign, cos, sin, tau
from pathlib import Path

import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[1]
X, Y, Z = (Vector(v) for v in ((1, 0, 0), (0, 1, 0), (0, 0, 1)))
points, faces, colors = [], [], []

skin = (0.39, 0.184, 0.097)
hair = (0.034, 0.021, 0.015)
shoe = (0.105, 0.052, 0.027)
linen = (0.71, 0.61, 0.435)
indigo = (0.038, 0.085, 0.144)
rust = (0.327, 0.065, 0.029)
ochre = (0.59, 0.294, 0.078)
walnut = (0.236, 0.111, 0.052)
trousers = (0.055, 0.066, 0.072)
vest = (0.23, 0.092, 0.039)


def tint(color, scale):
    return tuple(c * scale for c in color)


Section = tuple[float, float, float] | tuple[float, float, float, float, float]


def loft(base, sections_cm: list[Section], color, axis=Z, across=X, sides=16, fold=0):
    up = axis.normalized()
    back = up.cross(across).normalized()
    right = back.cross(up)
    start = len(points)
    for i, (h, w, d, *offset) in enumerate(sections_cm):
        dx, dy = offset or (0, 0)
        ring = len(points)
        for j in range(sides):
            a = tau * j / sides
            crease = fold * (sin(6*a + i*0.41) + 0.54*cos(3*a - i*1.5))
            r = 1 + crease
            rise = h + fold * sin(2*a - i*0.39) * w
            points.append(Vector(base) + up*rise + right*(dx + w*r*cos(a)) + back*(dy + d*r*sin(a)))
            colors.append(tint(color, 1 + crease*2.2))
            if i:
                b, c = ring + j, ring + (j+1) % sides
                faces.append((b-sides, c-sides, c, b))
    faces.append(tuple(reversed(range(start, start+sides))))
    faces.append(tuple(range(ring, ring+sides)))


def oval(center, size, color, axis=Z, across=X, sides=10):
    w, d, h = size
    loft(center, [(h*sin(t), w*cos(t), d*cos(t)) for t in (-1.42, -0.72, 0, 0.72, 1.42)],
         color, axis, across, sides)


def rod(a, b, radius, color, sides=7):
    delta = Vector(b) - Vector(a)
    loft(a, [(0, radius, radius), (delta.length, radius, radius)], color, delta, delta.orthogonal(), sides)


def head():
    origin = Vector((18, 17, 157))
    across = Vector((0.95, -0.312, 0)).normalized()
    crown = Vector((-0.17, -0.37, 0.913)).normalized()
    front = across.cross(crown)

    def at(x, y, z):
        return origin + across*x + front*y + crown*z

    loft(origin, [(-11, 3, 3, 0, -5), (-9, 5.3, 5.8, 0, -3.7), (-6, 6.7, 7.7, 0, -2),
                  (-3, 7.6, 9, 0, -1), (-1, 7.9, 9.6), (0.5, 7.7, 9.2),
                  (1.8, 7.7, 10), (6, 7.8, 9.8), (10, 6, 7.8)], skin, crown, across, 24)
    oval(at(0, -3, 2), (8.1, 8.4, 9.6), hair, crown, across, 16)
    loft(origin, [(-4.4, 1.1, 0.8, 0, -10.6), (-3.45, 1.67, 1.85, 0, -10.5),
                  (-2.4, 1.5, 1.8, 0, -10.3), (2, 0.95, 1.25, 0, -9)], skin, crown, across, 10)
    loft(origin, [(-12.4, 2.4, 2.2, 0, -5.5), (-11, 4.4, 4.3, 0, -4.7),
                  (-8, 6.4, 7.2, 0, -3), (-6.5, 6.9, 7.2, 0, -2.3),
                  (-4, 7.5, 4.9)], hair, crown, across, 20, 0.02)
    for s in (-1, 1):
        oval(at(7.65*s, 0, -1), (1.2, 1.6, 2.95), skin, crown, across)
        oval(at(8.4*s, 0.3, -0.8), (0.54, 1.1, 1.82), tint(skin, 0.62), crown, across)
        oval(at(7*s, 2.9, -2), (0.95, 1.7, 4.6), hair, crown, across)
        brow = across + (front*0.47 - crown*0.08)*-s
        oval(at(3.4*s, 8.85, 1.25), (2.5, 0.78, 0.52), hair, crown, brow)
        oval(at(3.38*s, 8.58, -0.32), (1.76, 0.57, 0.37), hair, crown, brow)
        oval(at(2*s, 9.59, -5.36), (2.55, 1.08, 0.9), hair, crown+across*(0.22*s), across)
    loft(origin, [(3.9, 8.35, 10.6), (4.6, 8.9, 11.1), (12.8, 7.55, 9.1, 0, 0.7),
                  (13.3, 7.1, 8.7, 0, 0.7)], tint(rust, 0.8), crown, across, 24)
    for i in range(2):
        loft(at(0, 0, 4.6+1.75*i), [(-1, 9, 11), (0, 10, 12), (1.7, 9.95, 12), (2.3, 9, 11)],
             linen, crown + across*(0.145 - 0.25*i), across, 24, 0.022)
    rod(at(0, 0, 13.6), at(7.7, -1, 13.5), 0.53, indigo)
    loft(at(8.15, -1, 13.7), [(-6.4, 1, 1.3), (-1, 0.5, 0.5), (0, 0.6, 0.6)], indigo, crown, across, 8)


def body():
    for s, x, y in [(-1, 6, 30), (1, 38, 46)]:
        foot = (x, y, 0)
        across = Vector((1, s*0.245, 0))
        loft(foot, [(0, 5.3, 13.6, 0, -6), (1.6, 5.45, 13.7, 0, -6)], hair, Z, across)
        loft(foot, [(1.4, 5.4, 13.5, 0, -6), (4.1, 5.4, 13, 0, -6),
                    (6.1, 4.9, 11, 0, -4.3), (8, 4.6, 7.5, 0, -2),
                    (14, 4.4, 5.3)], shoe, Z, across)
        loft(foot, [(10, 5, 6), (12, 6.5, 7), (14, 6, 6.6), (17, 7.6, 8.2),
                    (20, 6, 7), (26, 8.3, 8.6), (36, 9, 9, -s, -2),
                    (44, 8, 9, -2*s, -3), (48, 9, 10, -2*s, -4),
                    (55, 10, 11, -3*s, -3), (70, 12, 13, -5*s, 1-3*s),
                    (78, 12, 14, -6*s, 1-4*s), (90, 10, 11, -7*s, -5*s)],
             trousers, sides=22, fold=0.077)
    hip = Vector((22, 38, 88))
    spine = Vector((-0.043, -0.21, 0.977)).normalized()
    across = Vector((1, 0.12, -0.075))
    loft(hip, [(-15, 12, 9), (-11, 18, 12), (-4, 20, 14), (10, 17, 13)],
         trousers, spine, across, 24, 0.043)
    loft(hip, [(-1, 20, 15), (1.4, 19, 14), (3, 20, 14.5), (6, 18.7, 14),
               (8, 19.7, 15), (10, 18.6, 13)], rust, spine, across, 24, 0.029)
    loft(hip, [(1, 19.6, 14.8), (2.15, 20, 15.2)], ochre, spine, across, 24)
    loft(hip, [(9, 17, 13), (15, 18, 13.9), (21, 16, 12), (27, 17, 13),
               (36, 19.8, 14), (44, 21.6, 13), (50, 22, 11.3), (54, 17, 9.4),
               (57, 8.2, 8)], vest, spine, across, 26, 0.037)
    rod((19, 26, 138), (18, 19, 154), 6.3, skin, 16)
    loft(hip, [(51.5, 10, 10.4), (55, 9, 9.5), (59, 7.6, 8.5)], linen, spine, across, 20, 0.055)
    surface = BVHTree.FromPolygons(points, faces)

    def jacket(x, h):
        return surface.ray_cast(Vector((x, 0, h)), Y)[0]

    for i in range(4):
        oval(jacket(20, 122-4*i) - Y*0.23, (0.81, 0.55, 0.81), ochre, sides=7)
    for s in (-1, 1):
        previous = jacket(20, 123)
        for i in range(1, 9):
            seam = jacket(20+i*s, 123+2*i)
            rod(previous, seam, 0.53, tint(walnut, 1.2))
            previous = seam


def arm(shoulder, elbow, grip, side):
    upper = elbow - shoulder
    d = upper.length
    loft(shoulder, [(-6.9, 3, 3), (-4.7, 6.8, 6.7), (0, 8, 8.7), (6, 8.2, 8.4),
                    (15, 7.4, 7.5), (20, 8, 8.1), (23, 7.2, 7),
                    (d-1, 7.5, 7), (d+3, 6.3, 6.7), (d+5, 4.8, 5), (d+6, 3, 3)],
         linen, upper, X, 20, 0.074)
    grip = grip - X*side*1.4
    wrist = grip + Vector((side*2, 8, -2.5))
    lower = wrist - elbow
    forearm = len(points)
    loft(elbow, [(-4, 5, 5), (1, 7, 7), (5, 7.4, 7.5), (8, 6.6, 6.8),
                 (9, 7.3, 7.4), (11.5, 7.2, 7), (12.2, 6, 6.2),
                 (13, 6.5, 6.6), (14, 6.2, 6.4)], linen, lower, X, 20, 0.052)
    loft(elbow, [(11, 4.6, 5), (15, 4.5, 4.7), (lower.length-3, 3.3, 2.7),
                 (lower.length+1.8, 3.1, 2.6)], skin, lower, X, 14)
    oval(grip + Vector((side*0.65, 4.9, 0)), (4.1, 2.5, 5.6), skin, grip-wrist, X, 14)
    for i in range(4):
        knuckle = grip + Vector((side*(i-1.5)*1.86, 0, 1.5-0.35*i))
        oval(knuckle + Y*0.8, (1.06, 2.95, 1.15), skin, sides=8)
        oval(knuckle - Y*1.17 - Z*1.8, (0.98, 1.05, 2.7-0.24*i), skin, Z-Y*0.25, sides=8)
    oval(grip + Vector((-2.48*side, 4.13, -1.38)), (1.92, 2.06, 3.23), skin,
         Vector((side*0.33, 1, 0.52)))
    oval(grip + Vector((-2.08*side, 1.74, -2.91)), (1.28, 2.15, 2.6), skin)
    return range(forearm, len(points))


def board(center, dims, tone):
    x, y, z = (v*0.5 for v in dims)
    ring = [(x-0.45, -y), (x, -y+0.45), (x, y-0.45), (x-0.45, y),
            (-x+0.45, y), (-x, y-0.45), (-x, -y+0.45), (-x+0.45, -y)]
    start = len(points)
    for h, scale in [(-z, 0.77), (z, 1.13)]:
        for dx, dy in ring:
            points.append(Vector(center)+Vector((dx, dy, h)))
            colors.append(tint(walnut, tone * scale))
    for j in range(8):
        b, c = start+j, start+(j+1)%8
        faces.append((b, c, c+8, b+8))
    faces.append(tuple(reversed(range(start, start+8))))
    faces.append(tuple(range(start+8, start+16)))


def counter():
    for i, tone in enumerate((1, 0.91, 1.1)):
        board((0, -15-20*i, 77), (166, 19.8, 4), tone)
    for x in (-73, 73):
        for y in (-13, -57):
            board((x, y, 37.5), (7.4, 7.4, 75), 0.77)
        board((x, -35, 22), (4, 40, 7), 0.7)
        board((x, -35, 69), (5, 42, 12), 0.77)
    board((0, -35, 22), (156, 4, 5), 0.61)
    for y in (-13, -57):
        board((0, y, 69), (141, 5, 12), 0.84)
    return len(faces)


def pegs():
    for x in (-73, 73):
        for y in (-13, -57):
            for h in (21, 66, 71):
                rod((x, y-4.1, h), (x, y+4.1, h), 0.79, shoe)


def folded_stock():
    for i, color in enumerate((indigo, ochre, rust)):
        for layer in (-1, 1):
            base = Vector((-53+i, -35+i, 82.5+7*i+1.7*layer))
            angle = (0.021, -0.045, 0.088)[i] + 0.011*layer
            axis = Vector((1, angle, 0)).normalized()
            across = Z.cross(axis)
            end = 24-i
            start = len(points)
            for u in (-end, 1-end, -17.4, -17, -16, -15.6, -2, 14.6, 15, 16, 16.4, end-1, end):
                ring = len(points)
                lip = 0.8 if abs(u) == end else 0
                for j in range(16):
                    t = tau*j/16
                    width = (18.5+0.63*sin(0.3*u+i*layer)-lip) * copysign(abs(cos(t))**0.47, cos(t))
                    height = (1.93-lip)*copysign(abs(sin(t))**0.63, sin(t)) + 0.32*sin(0.48*u+i+j)
                    points.append(base + axis*u + across*width + Z*height)
                    dye = linen if u in (-17, -16, 15, 16) and i == 2 else color
                    colors.append(tint(dye, 0.93+0.1*cos(u+j)))
                    if ring != start:
                        b, c = ring+j, ring+(j+1)%16
                        faces.append((b-16, c-16, c, b))
            faces.append(tuple(reversed(range(start, start+16))))
            faces.append(tuple(range(ring, ring+16)))


def drape(left, right, pull):
    section = [0, 0.13, 0.28, 0.49, 0.7, 0.85, 1]
    stripes = [(0, indigo), (0.026, ochre), (0.042, indigo), (0.08, linen),
               (0.19, indigo), (0.211, linen), (0.224, indigo), (0.321, linen),
               (0.424, indigo), (0.441, linen), (0.453, indigo), (0.547, linen),
               (0.559, indigo), (0.576, linen), (0.679, indigo), (0.776, linen),
               (0.789, indigo), (0.81, linen), (0.92, indigo), (0.958, ochre),
               (0.974, indigo), (1, indigo)]
    warp = []
    for (a, color), (b, _) in zip(stripes, stripes[1:]):
        count = max(1, round((b-a)*55))
        for j in range(count):
            warp.append((a+(b-a)*j/count, color))
        warp.append((b, color))
    previous = None
    edge = []
    offsets = []
    for u, color in warp:
        grip = left.lerp(right, u)
        tension = 4*u*(1-u)
        wave = sin(tau*4.4*u) + 0.64*sin(tau*7.7*u+1.45)
        hang = 0.45 * (1+0.6*wave)**2
        bend = grip.z - 13*tension
        x = grip.x + sin(5*u)*1.8
        path = []
        for v in section:
            y = grip.y - (21+grip.y)*v + wave*(tension + 2.2*sin(v*tau/2))
            h = (1-v)*bend + v*84 + 1.9*sin(4*tau*u-3*v)*tension*sin(v*3.14)
            path.append((grip.x*(1-v)+x*v, y, h))
        path.extend([(x, -22+wave, 81+hang), (x, -25, 79.06+hang),
                     (x, -32, 79.07+2*hang), (x+1, -43, 79.06+hang),
                     (x+1.7, -52, 79.08+hang*2), (x+2, -62, 79.06+hang),
                     (x+2, -65.1, 79.15+hang), (x+2, -66.2-hang, 77.7)])
        for t in (0.12, 0.29, 0.52, 0.75, 0.84, 0.86, 0.89, 0.91, 0.98, 1):
            path.append((x+2+sin(6*u)*t, -66.5-hang-t*(2+1.16*wave), 77.7-t*(24+9*u+3*sin(tau*u))))
        start = len(points)
        stride = len(path)
        for j, p in enumerate(path):
            points.append(Vector(p))
            if j < len(section):
                offsets.append(pull * (u * (1-section[j])))
            else:
                slide = min(1, max(0, (77.7-p[2])/17))
                offsets.append(Z * (u * slide * pull.z))
            dye = ochre if j in (stride-5, stride-4) else color
            colors.append(tint(dye, 0.94+0.07*wave+0.04*sin(610*u+2*j)))
            if j and previous is not None and previous != u:
                k = start+j
                faces.append((k-stride-1, k-stride, k, k-1))
        if previous != u:
            edge.append((points[-1], color, offsets[-1]))
        previous = u
    for j, (p, color, offset) in enumerate(edge[::2]):
        start = len(points)
        rod(p, p+Vector((sin(4*j)*0.64, 0.35*cos(j), -3.4-1.3*sin(j))), 0.25, color, 5)
        offsets.extend([offset] * (len(points)-start))
    return offsets


def rotated_pose(obj, name, vertices, pivot, rotation):
    pose = obj.shape_key_add(name=name, from_mix=False)
    pose.value = 0
    for i in vertices:
        pose.data[i].co = (pivot + rotation @ (points[i]-pivot))/100
    return pose


def export(boards_end, head_vertices, forearm, elbow, lift, offsets):
    mesh = bpy.data.meshes.new("Cloth shop")
    mesh.from_pydata([p/100 for p in points], [], faces)
    mesh.update()
    for face in mesh.polygons:
        face.use_smooth = face.index >= boards_end
    surface = BVHTree.FromPolygons(points, faces)
    attr = mesh.color_attributes.new(name="Color", type="FLOAT_COLOR", domain="POINT")
    for vertex, p, color, entry in zip(mesh.vertices, points, colors, attr.data):
        normal = vertex.normal
        tangent = normal.orthogonal().normalized()
        bitangent = normal.cross(tangent)
        shade = 1
        for j in range(16):
            ray = normal + (cos(2.4*j)*tangent + sin(2.4*j)*bitangent)*(0.3+j/8)
            dist = surface.ray_cast(p+normal*0.03, ray.normalized(), 26)[3]
            if dist is not None:
                shade -= 0.054*(1-dist/26)
        entry.color = (*tint(color, shade), 1)
    obj = bpy.data.objects.new("Handling cloth", mesh)
    bpy.context.collection.objects.link(obj)
    obj.shape_key_add(name="Basis")
    nod = Matrix.Rotation(-0.24, 3, 'X') @ Matrix.Rotation(0.54, 3, 'Z')
    rotated_pose(obj, "Look", head_vertices, Vector((18, 21, 151)), nod)
    raised = rotated_pose(obj, "Lift", forearm, elbow, lift)
    breeze = obj.shape_key_add(name="Breeze", from_mix=False)
    breeze.value = 0
    for i, offset in enumerate(offsets, len(points)-len(offsets)):
        raised.data[i].co += offset/100
        p = points[i]
        if p.z < 77.7:
            t = min(1, (77.7-p.z)/34)
            rise = t*t*(6.8 + 1.9*sin(p.x*0.116))
            breeze.data[i].co += Vector((0.48*rise, -rise, 0.18*rise))/100
    material = bpy.data.materials.new("Wool, clothes and timber")
    material.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.94
    mesh.materials.append(material)
    bpy.ops.export_scene.gltf(filepath=str(ROOT/"public/cloth.glb"), export_vertex_color="ACTIVE",
                              export_yup=True, export_cameras=False, export_morph_normal=False)


bpy.ops.wm.read_factory_settings(use_empty=True)
boards_end = counter()
pegs()
folded_stock()
body()
head_start = len(points)
head()
head_vertices = range(head_start, len(points))
left = Vector((-16, -12, 134))
right = Vector((56, -14, 115))
arm(Vector((1, 25, 138)), Vector((-12, 19, 113)), left, -1)
elbow = Vector((53, 18, 109))
forearm = arm(Vector((39, 30, 135)), elbow, right, 1)
lift = Matrix.Rotation(-0.55, 3, 'X')
pull = lift @ (right-elbow) - (right-elbow)
offsets = drape(left, right, pull)
export(boards_end, head_vertices, forearm, elbow, lift, offsets)
