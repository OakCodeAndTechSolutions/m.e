"""Model the switchboard: a Clipsal MAX9 flush enclosure, its modules and dressed conductors.

Shapes follow Clipsal's published photographs and dimensions of the MX9SB113F enclosure, the
MX9R31xx slim RCBO, the MAX9 single-pole main switch and the MAXBAR comb.

Everything is authored in the millimetre frame described in layout.py. `build` returns
the named parts; the film parents them to empties and the browser export bakes them.
"""
import random
from math import cos, exp, pi, radians, sin, sqrt, tan

import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.noise import noise

from .layout import *

CACHE = ROOT / '.cache/switchboard'
MM = .001
DETAIL = 1.0  # curve resolution; the browser export lowers it


def b(p):
    """Board millimetres to Blender metres."""
    return Vector((p[0] * MM, -p[2] * MM, p[1] * MM))


# ---------------------------------------------------------------- materials

def linear(value):
    rgb = [int(value[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return (*[v / 12.92 if v < .04045 else ((v + .055) / 1.055) ** 2.4 for v in rgb], 1)


class Finish:
    """Physical finishes. `film` adds texture that would cost the browser a map each."""

    def __init__(self, film):
        self.film = film
        sheet = CACHE / ('prints-film.png' if film else 'prints-web.png')
        self.prints_image = bpy.data.images.load(str(sheet), check_existing=True)
        f = self.solid
        self.white = f('Signal white moulding', '#eceeec', .29, bump=(.42, .013), sss=.055, gloss_range=(.23, .38))
        self.inner = f('White tub moulding', '#dcdedc', .46, bump=(.6, .012))
        self.smoke = f('Smoked latch turn', '#60676a', .14, metal=.32)
        self.zinc = f('Galvanised DIN rail', '#b4b8b8', .33, metal=1, bump=(.25, .004))
        self.screw = f('Nickel plated screws', '#b4b5b3', .25, metal=1)
        self.brass = f('Machined brass', '#d8ad62', .27, metal=1, bump=(.18, .003))
        self.copper = f('Comb copper', '#c57a4c', .25, metal=1)
        self.case = f('Device moulding', '#efefed', .29, bump=(.22, .008), sss=.07)
        self.dark = f('Device recess', '#26292a', .6)
        self.well = f('Screw well', '#afb3b3' if film else '#969999', .47)
        self.rivet = f('Case rivet', '#8d9291', .42)
        self.yellow = f('Yellow DIN clip', '#e6c017', .40)
        self.green = f('Clipsal green grip', '#3b9955', .31, bump=(.13, .007))
        self.red_grip = f('Isolator red grip', '#d62228', .31, bump=(.13, .007))
        self.black = f('Black polyamide', '#1b1d1e', .46, bump=(.3, .006))
        self.red = f('Active insulation', '#b21914', .32, bump=(.32, .008), sss=.05)
        self.neutral = f('Neutral insulation', '#19191b', .34, bump=(.32, .008))
        self.sheath = f('White sheath', '#dfdfda', .47, bump=(1.2, .012), sss=.06)
        self.print = self.printed()
        self.earth = self.striped()

    def solid(self, name, color, rough, metal=0, bump=None, sss=0, gloss_range=None):
        # The exported walkthrough may still hold a material with this name. Its
        # baked vertex colour input is absent on the newly built Cycles geometry.
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        n, l = m.node_tree.nodes, m.node_tree.links
        s = n.get('Principled BSDF')
        s.inputs['Base Color'].default_value = m.diffuse_color = linear(color)
        s.inputs['Roughness'].default_value = rough
        s.inputs['Metallic'].default_value = metal
        if not self.film:
            return m
        coord = n.new('ShaderNodeTexCoord')
        if sss:
            s.inputs['Subsurface Weight'].default_value = sss
            s.inputs['Subsurface Radius'].default_value = (.6, .4, .3)
            s.inputs['Subsurface Scale'].default_value = .0008
        if bump:
            size, height = bump  # millimetres
            grain = n.new('ShaderNodeTexNoise')
            grain.inputs['Scale'].default_value = 1000 / size
            grain.inputs['Detail'].default_value = 3
            relief = n.new('ShaderNodeBump')
            relief.inputs['Distance'].default_value = height * MM
            relief.inputs['Strength'].default_value = .55
            l.new(coord.outputs['Object'], grain.inputs['Vector'])
            l.new(grain.outputs['Fac'], relief.inputs['Height'])
            l.new(relief.outputs['Normal'], s.inputs['Normal'])
        # Handling and dust vary the gloss of every surface at the scale of a palm.
        wear = n.new('ShaderNodeTexNoise')
        wear.inputs['Scale'].default_value = 34
        wear.inputs['Detail'].default_value = 6
        wear.inputs['Roughness'].default_value = .62
        span = n.new('ShaderNodeMapRange')
        span.inputs['From Min'].default_value, span.inputs['From Max'].default_value = .3, .7
        low, high = gloss_range or (rough * .92, min(1, rough * 1.1))
        span.inputs['To Min'].default_value = low
        span.inputs['To Max'].default_value = high
        l.new(coord.outputs['Object'], wear.inputs['Vector'])
        l.new(wear.outputs['Fac'], span.inputs['Value'])
        l.new(span.outputs['Result'], s.inputs['Roughness'])
        return m

    def printed(self):
        m = bpy.data.materials.new('Printed surfaces')
        m.use_nodes = True
        n, l = m.node_tree.nodes, m.node_tree.links
        s = n.get('Principled BSDF')
        image = n.new('ShaderNodeTexImage')
        image.image = self.prints_image
        image.interpolation = 'Cubic' if self.film else 'Linear'
        self.map_prints(n, l, image)
        l.new(image.outputs['Color'], s.inputs['Base Color'])
        l.new(image.outputs['Alpha'], s.inputs['Alpha'])
        s.inputs['Roughness'].default_value = .5
        return m

    def striped(self):
        m = self.solid('Earth insulation', '#2c7a3b', .34)
        n, l = m.node_tree.nodes, m.node_tree.links
        image = n.new('ShaderNodeTexImage')
        image.image = self.prints_image
        self.map_prints(n, l, image)
        l.new(image.outputs['Color'], n.get('Principled BSDF').inputs['Base Color'])
        return m

    @staticmethod
    def map_prints(nodes, links, image):
        # Joining a printed plane to an unmapped moulding leaves no layer marked for rendering.
        layer = nodes.new('ShaderNodeUVMap')
        layer.uv_map = 'UV'
        links.new(layer.outputs['UV'], image.inputs['Vector'])


# ---------------------------------------------------------------- geometry

def link(obj, material=None, smooth=True):
    bpy.context.scene.collection.objects.link(obj)
    if material:
        obj.data.materials.append(material)
    if smooth:
        for poly in obj.data.polygons:
            poly.use_smooth = True
    return obj


def from_faces(name, vertices, faces, material=None, smooth=True):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([b(v) for v in vertices], [], faces)
    obj = link(bpy.data.objects.new(name, mesh), material, smooth)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    if smooth:
        sharp(obj)
    return obj


def sharp(obj, angle=32):
    obj.data.set_sharp_from_angle(angle=radians(angle))


def apply(obj, modifier):
    with bpy.context.temp_override(object=obj, active_object=obj, selected_objects=[obj]):
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=modifier.name)


def bevel(obj, width, segments=2, angle=28):
    mod = obj.modifiers.new('Edge radius', 'BEVEL')
    mod.width, mod.segments = width * MM, max(1, round(segments * DETAIL))
    mod.limit_method, mod.angle_limit = 'ANGLE', radians(angle)
    mod.harden_normals = False
    mod.use_clamp_overlap = True
    apply(obj, mod)
    for poly in obj.data.polygons:
        poly.use_smooth = True
    sharp(obj, 50)
    normals = obj.modifiers.new('Face weighted', 'WEIGHTED_NORMAL')
    normals.keep_sharp = True
    apply(obj, normals)
    return obj


def box(name, centre, size, material=None, radius=0., segments=2):
    x, y, z = centre
    w, h, d = (s / 2 for s in size)
    v = [(x + sx * w, y + sy * h, z + sz * d) for sz in (-1, 1) for sy in (-1, 1) for sx in (-1, 1)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    obj = from_faces(name, v, f, material)
    return bevel(obj, radius, segments) if radius else obj


AXES = {'x': ((0, 1, 0), (0, 0, 1), (1, 0, 0)), 'y': ((0, 0, 1), (1, 0, 0), (0, 1, 0)),
        'z': ((1, 0, 0), (0, 1, 0), (0, 0, 1))}


def lathe(name, centre, rings, material=None, axis='z', sides=32, cap=(True, True)):
    """Turn (radius, distance along axis) stations into a solid of revolution."""
    sides = sides if sides <= 8 else max(10, round(sides * DETAIL / 2) * 2)
    u, v, w = (Vector(a) for a in AXES[axis])
    c = Vector(centre)
    vertices = [c + u * (r * cos(2 * pi * i / sides)) + v * (r * sin(2 * pi * i / sides)) + w * t
                for r, t in rings for i in range(sides)]
    faces = [(j * sides + i, j * sides + (i + 1) % sides, (j + 1) * sides + (i + 1) % sides, (j + 1) * sides + i)
             for j in range(len(rings) - 1) for i in range(sides)]
    if cap[0]:
        faces.append(tuple(range(sides)))
    if cap[1]:
        faces.append(tuple(range((len(rings) - 1) * sides, len(rings) * sides)))
    return from_faces(name, vertices, faces, material)


def cylinder(name, centre, radius, depth, material=None, axis='z', sides=32, edge=0.):
    e = edge
    rings = [(radius - e, -depth / 2), (radius, -depth / 2 + e), (radius, depth / 2 - e), (radius - e, depth / 2)] \
        if e else [(radius, -depth / 2), (radius, depth / 2)]
    return lathe(name, centre, rings, material, axis, sides)


def rounded_rectangle(w, h, r, steps=6):
    steps = max(2, round(steps * DETAIL))
    points = []
    for sx, sy, start in ((1, 1, 0), (-1, 1, pi / 2), (-1, -1, pi), (1, -1, 3 * pi / 2)):
        for i in range(steps + 1):
            a = start + pi / 2 * i / steps
            points.append((sx * (w / 2 - r) + r * cos(a), sy * (h / 2 - r) + r * sin(a)))
    return points


def loft(name, rings, material=None, cap=(False, False), smooth=True):
    """Join closed rings of (x, y, z) with equal counts."""
    n = len(rings[0])
    vertices = [p for ring in rings for p in ring]
    faces = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i)
             for j in range(len(rings) - 1) for i in range(n)]
    if cap[0]:
        faces.append(tuple(range(n)))
    if cap[1]:
        faces.append(tuple(range((len(rings) - 1) * n, len(rings) * n)))
    return from_faces(name, vertices, faces, material, smooth)


def cut(obj, *tools):
    for tool in tools:
        mod = obj.modifiers.new('Tool', 'BOOLEAN')
        mod.operation, mod.object, mod.solver = 'DIFFERENCE', tool, 'EXACT'
        apply(obj, mod)
        bpy.data.objects.remove(tool, do_unlink=True)
    # A tool without a finish leaves an empty slot; its cut faces belong to the part.
    while None in list(obj.data.materials):
        slot = list(obj.data.materials).index(None)
        for poly in obj.data.polygons:
            if poly.material_index == slot:
                poly.material_index = 0
        obj.data.materials.pop(index=slot)
    return obj


def join(name, objects):
    objects = [o for o in objects if o]
    if len(objects) > 1:
        with bpy.context.temp_override(active_object=objects[0], object=objects[0], selected_objects=objects,
                                       selected_editable_objects=objects):
            bpy.ops.object.join()
    objects[0].name = name
    return objects[0]


def print_plane(name, print_name, centre, finish, scale=1., yaw=0., size=None, upright=False):
    """A printed rectangle facing +z (or turned about y), mapped to its area of the sheet."""
    w, h = size or PRINTS[print_name][1]
    w, h = w * scale, h * scale
    u0, v0, u1, v1 = uv_rect(print_name)
    x, y, z = centre
    c, s = cos(yaw), sin(yaw)
    corners = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]
    mesh = bpy.data.meshes.new(name)
    # `upright` runs the lettering from bottom to top.
    turn = (lambda px, py: (-py, px)) if upright else (lambda px, py: (px, py))
    mesh.from_pydata([b((x + qx * c, y + qy, z - qx * s)) for qx, qy in (turn(*q) for q in corners)], [], [(0, 1, 2, 3)])
    obj = link(bpy.data.objects.new(name, mesh), finish.print, False)
    uv = mesh.uv_layers.new(name='UV')
    for loop in mesh.loops:
        px, py = corners[loop.vertex_index]
        uv.data[loop.index].uv = (u0 if px < 0 else u1, v0 if py < 0 else v1)
    return obj


def screw(name, centre, radius, finish, angle=0., depth=2.6, axis='z', pozi=True):
    """Pan screw with a real crossed recess, its axis along the named direction."""
    head = lathe(name, centre, [(radius, -depth), (radius, -.35), (radius * .93, -.08), (radius * .78, 0)],
                 finish.screw, axis, 28)
    u, v, w = (Vector(a) for a in AXES[axis])
    c = Vector(centre)
    tools = []
    for i, (long, wide) in enumerate(((radius * 1.62, radius * .27), (radius * 1.22 if pozi else 0, radius * .25))):
        if not long:
            continue
        a = angle + i * pi / 2
        du, dv = u * cos(a) + v * sin(a), v * cos(a) - u * sin(a)
        corners = [c + du * (sx * long / 2) + dv * (sy * wide / 2) + w * t
                   for t in (-depth * .62, 1) for sy in (-1, 1) for sx in (-1, 1)]
        tools.append(from_faces('Drive', corners, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6),
                                                   (0, 2, 6, 4), (1, 5, 7, 3)]))
    cut(head, *tools)
    sharp(head)
    return head


# ---------------------------------------------------------------- enclosure

def frame_loft(name, stations, material):
    """Sweep rounded rectangles (w, h, r, z) through a folded section."""
    return loft(name, [[(x, y, z) for x, y in rounded_rectangle(w, h, r, 8)] for w, h, r, z in stations], material)


def panel(name, origin, du, dv, nu, nv, material):
    """Subdivided wall: baked occlusion needs vertices to fall off across."""
    o, du, dv = Vector(origin), Vector(du), Vector(dv)
    vertices = [o + du * (i / nu) + dv * (j / nv) for j in range(nv + 1) for i in range(nu + 1)]
    faces = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i)
             for j in range(nv) for i in range(nu)]
    return from_faces(name, vertices, faces, material)


def enclosure(fin):
    """White moulded surround with the raised plinth the door closes on, and its tub."""
    w, h = BOX['tubWidth'], BOX['tubHeight']
    fw, fh = BOX['flangeWidth'], BOX['flangeHeight']
    dw, dh = BOX['doorWidth'], BOX['doorHeight']
    aw, ah = BOX['apertureWidth'], BOX['apertureHeight']
    f = FRONT
    parts = [frame_loft('Flush surround', [
        (fw - 2, fh - 2, 8, f - 9), (fw, fh, 9, f - 9), (fw, fh, 9, f - 2.4), (fw - .7, fh - .7, 8.7, f - 1),
        (fw - 2.2, fh - 2.2, 8, f - .2), (fw - 4.6, fh - 4.6, 7, f), (dw + 15, dh + 15, 8, f + .35),
        (dw + 12.4, dh + 12.4, 7, f + .9), (dw + 10.6, dh + 10.6, 6.2, f + 2.2), (dw + 8.4, dh + 8.4, 5.4, f + 2.8),
        (aw + 4, ah + 4, 4, f + 2.8), (aw + 1, ah + 1, 3.4, f + 2.2), (aw, ah, 3, f + 1),
        (aw - 1, ah - 1, 3, COVER_BACK - 1.2), (aw - 2.2, ah - 2.2, 2.6, COVER_BACK - 1.9),
        (aw - 14, ah - 10, 2.4, COVER_BACK - 1.9), (aw - 14.6, ah - 10.6, 2.4, COVER_BACK - 3.6)], fin.white)]

    z0, z1 = BACK + 1.2, COVER_BACK - 2
    x, y, d = w / 2 - 1.2, h / 2 - 1.2, z1 - z0
    parts += [panel('Tub back', (-x, -y, z0), (2 * x, 0, 0), (0, 2 * y, 0), 44, 40, fin.inner),
              panel('Tub floor', (-x, -y, z0), (2 * x, 0, 0), (0, 0, d), 44, 9, fin.inner),
              panel('Tub left', (-x, -y, z0), (0, 2 * y, 0), (0, 0, d), 40, 9, fin.inner),
              panel('Tub right', (x, -y, z0), (0, 2 * y, 0), (0, 0, d), 40, 9, fin.inner),
              panel('Tub top', (-x, y, z0), (2 * x, 0, 0), (0, 0, d), 44, 9, fin.inner)]
    # Outer skin seen between the studs.
    parts.append(loft('Tub outside', [[(px, py, z) for px, py in rounded_rectangle(w, h, 3, 4)]
                                      for z in (BACK, f - 8)], fin.inner, (True, False)))
    # Moulded knockouts in the floor and sides, drain bosses and oblong fixings in the back.
    for kx in (-120, -72, -24, 24, 72, 120):
        parts.append(lathe('Knockout', (kx, -y + .02, 8), [(12.6, .0), (12.3, .5), (11.7, .5), (11.4, .05)],
                           fin.inner, 'y', 40, (False, False)))
    for side in (-1, 1):
        for ky in (-92, 8):
            parts.append(lathe('Knockout', (side * (x - .3), ky, 8),
                               [(12.6, 0), (12.3, side * -.5), (11.7, side * -.5), (11.4, 0)],
                               fin.inner, 'x', 40, (False, False)))
        for ky, kx in ((-128, 92), (-128, 0)):
            if kx or side > 0:
                parts += [lathe('Fixing boss', (side * kx, ky, z0), [(9.5, 0), (9, 2.2), (8.2, 2.6), (5, 2.6), (4.6, 2)],
                                fin.inner, 'z', 36, (False, False)),
                          cylinder('Fixing hole', (side * kx, ky, z0 + 1.8), 4.8, .4, fin.dark)]
    # Rubber grommets seat each sheath in the gland plate.
    for circuit in ENTRIES:
        sw, st = SHEATH[KIND[circuit]]

        def ring(grow, yy):
            return [(entry_x(circuit) + px, yy, ENTRY_Z + pz) for px, pz in
                    rounded_rectangle(sw + grow, st + grow, (st + grow) / 2 - .01, 8)]
        parts.append(loft('Entry grommet', [ring(.2, y + 3.4), ring(3.4, y + 3.4), ring(3.8, y + 2.6), ring(3.8, y - 1.8),
                                            ring(3.2, y - 2.6), ring(.2, y - 2.6)], fin.black))
    for sx in (-1, 1):
        for sy in (-1, 1):
            parts.append(screw('Tub fixing', (sx * 152, sy * 138, z0 + 3), 4.2, fin, sx * .7 + sy * .4, 2.8))
    # The fasteners on the removable plate land on these sockets. Leave the
    # openings visible when the plate is lifted away from the tub.
    for sx in (-1, 1):
        for sy in (-1, 1):
            seat = (sx * (aw / 2 - 12), sy * (ah / 2 - 12), COVER_BACK)
            parts += [box('Corner bridge', (seat[0] + sx * 3, seat[1] + sy * 3, COVER_BACK - 6),
                          (19, 18, 5), fin.inner, 1.5),
                      lathe('Fastener socket', seat, [(7, -4), (6.4, -.7), (5.9, -.3), (3.6, -.3), (3, -.9), (3, -4)],
                            fin.inner, sides=32, cap=(False, False)),
                      cylinder('Socket insert', (*seat[:2], COVER_BACK - 3), 3.1, 1.2, fin.dark, sides=24, edge=.2)]
    # Bonding stud: lug, shakeproof washer and nut.
    sx, sy = 138, 132
    parts += [cylinder('Bond stud', (sx, sy, z0 + 7), 2.4, 14, fin.screw, sides=20, edge=.4),
              cylinder('Bond washer', (sx, sy, z0 + 2.4), 5.4, .9, fin.screw, edge=.2),
              lathe('Bond nut', (sx, sy, z0 + 4.9), [(4.2, -1.8), (4.6, -1.5), (4.6, 1.5), (4.2, 1.8)], fin.screw, 'z', 6),
              cylinder('Ring lug', (sx, sy, z0 + 3.1), 4.6, .8, fin.copper, edge=.15)]
    return parts


FLUTES = tuple(s * (BOX['doorWidth'] / 2 - d) for s in (-1, 1) for d in (5.8, 21.8, 37.8))


def door_height(x, y):
    """The broad crown, small return at the ends and six rolled flutes of the MX9SB113F."""
    u, v = 2 * x / BOX['doorWidth'], 2 * y / BOX['doorHeight']
    # The long channels stiffen the sides of the thin injection moulding. A slight
    # bow between them catches the window differently at the top and bottom.
    crown = (1 - u * u) * (3.4 - .78 * v * v)
    return 11.8 + crown - sum(1.15 * exp(-((x - g) / 1.04) ** 2) for g in FLUTES)


def latch(fin, x, y, z):
    """Open finger wells and the crossed, polished hub in Clipsal's product photograph."""
    # Sweep around the two openings so the recessed flute is visible through
    # both ends of the handle. The arch projects furthest at the centre.
    count = 64 if fin.film else 40

    def oval(rx, ry, height):
        angles = (2 * pi * i / count for i in range(count))
        return [(x + rx * cos(a), y + ry * sin(a), z + height * (1 - .45 * sin(a) ** 2)) for a in angles]

    hood = loft('Latch surround', [oval(15.4, 43.7, -3), oval(15.4, 43.7, 1), oval(15.1, 43.4, 2.2),
                                  oval(14.3, 42.5, 3.5), oval(12.8, 39, 5), oval(11.9, 30, 6.3),
                                  oval(11.5, 28, 6), oval(11.2, 27, 5.1), oval(11.1, 26.5, -3)], fin.white)
    sharp(hood, 60)
    c = (x, y, z)
    parts = [hood,
             lathe('Latch hub', c, [(9, -2), (10.6, 1), (10.6, 7.1), (10.1, 8), (9.6, 8.3),
                                    (8.2, 8.3), (7.6, 7.8), (7.6, 6.7)], fin.smoke, sides=48),
             lathe('Latch rim', c, [(10.5, 6.1), (10.9, 6.4), (10.9, 7.5), (10.4, 8.2), (9.8, 8.5),
                                    (9.2, 8.5), (8.9, 8.2)], fin.screw, sides=48, cap=(False, False)),
             lathe('Spindle collar', c, [(5.3, 6.5), (5.2, 6.9), (4.8, 7.1), (4.4, 6.9), (4.4, 6.6)],
                   fin.screw, sides=32, cap=(False, False))]
    for direction in (-1, 1):
        rib = box('Latch cross', (0, 0, 0), (18.6, 1.65, 2.3), fin.screw, .54, 3)
        rib.data.transform(Matrix.Translation(b((x, y, z + 7.7))) @ Matrix.Rotation(direction * pi / 4, 4, 'Y'))
        parts.append(rib)
    parts.append(cylinder('Latch centre', (x, y, z + 8.55), 1.85, 1.1, fin.smoke, sides=24, edge=.35))
    return parts


def door(fin):
    """Crowned, fluted door with the oval latch, authored closed."""
    w, h = BOX['doorWidth'], BOX['doorHeight']
    f = FRONT + 2.9
    xs = {w * (i / 24 - .5) for i in range(25)}
    for groove in FLUTES:
        xs |= {groove + d for d in (-2.6, -1.7, -1.15, -.65, -.3, 0, .3, .65, 1.15, 1.7, 2.6)}
    for side in (-1, 1):
        xs |= {side * (w / 2 - d) for d in (0, .25, .8, 1.7, 3)}
    columns = []
    for x in sorted(v for v in xs if abs(v) <= w / 2 + 1e-6):
        inset = w / 2 - abs(x)
        corner = 4 - sqrt(max(0, 16 - (4 - inset) ** 2)) if inset < 4 else 0
        half = h / 2 - corner
        drop = 1.3 - sqrt(max(0, 1.69 - (1.3 - inset) ** 2)) if inset < 1.3 else 0
        z = f + door_height(x, half) - drop
        edge = [(half, f), (half, z - 2.1), (half - .2, z - 1.35), (half - 1, z - .48), (half - 2.1, z)]
        rows = range(-7, 8) if fin.film else range(-7, 8, 2)
        centres = [i * (half - 2.1) / 8 for i in rows]
        columns.append([(x, -py, pz) for py, pz in edge] +
                       [(x, py, f + door_height(x, py) - drop) for py in centres] +
                       [(x, py, pz) for py, pz in reversed(edge)])
    n = len(columns[0])
    vertices = [p for column in columns for p in column]
    faces = [(i * n + k, (i + 1) * n + k, (i + 1) * n + k + 1, i * n + k + 1) for i in range(len(columns) - 1) for k in range(n - 1)]
    skin = from_faces('Door skin', vertices, faces, fin.white)
    if sum(p.normal.y * p.area for p in skin.data.polygons) > 0:
        skin.data.flip_normals()
    sharp(skin, 65)
    parts = [skin]
    for side in (-1, 1):
        parts.append(box('Door side', (side * (w / 2 - 1), 0, f + 5), (2, h - 8, 10), fin.white, .5))
    # Ribbed inside face.
    inside = loft('Door liner', [[(x, y, f + 3.2) for x, y in reversed(rounded_rectangle(w - 4, h - 4, 3, 6))]], fin.white, (True, False))
    if inside.data.polygons[0].normal.y < 0:
        inside.data.flip_normals()
    parts += [inside, frame_loft('Door lip', [(w - 3.4, h - 3.4, 3, f + 3.2), (w - 3.4, h - 3.4, 3, f), (w - .6, h - .6, 4, f)], fin.white)]

    # The finger wells span the innermost flute. The badge lies between the next two.
    lx, ly = FLUTES[-1], 1.5
    parts.extend(latch(fin, lx, ly, f + door_height(lx + 3, ly)))
    retainer = screw('Cam retaining screw', (0, 0, 0), 3.3, fin, .65, 2.4)
    retainer.data.transform(Matrix.Translation(b((lx, ly, f - 11.8))) @ Matrix.Rotation(pi, 4, 'Y'))
    parts += [cylinder('Latch spindle', (lx, ly, f - 3), 6.5, 14, fin.black, edge=.5),
              box('Latch cam', (lx + 12, ly, f - 9), (34, 11, 2.4), fin.black, .6), retainer]
    px, py = (FLUTES[-1] + FLUTES[-2]) / 2, -h / 2 + 39.5
    pz = f + door_height(px, py) + 1.6
    badge = loft('Maker plate', [[(px + bx, py + by, pz + dz) for bx, by in rounded_rectangle(bw, bh, 1, 4)]
                  for bw, bh, dz in ((14.2, 74, -2.5), (14.2, 74, -1.4), (13.1, 70, -.35), (11.8, 68, 0))],
                 fin.white, (True, True))
    parts += [badge, print_plane('Maker name', 'door-logo', (px, py, pz + .06), fin, .98, upright=True)]
    # Hinge barrels on the opposite edge.
    for sy in (-1, 1):
        centre = (-w / 2, sy * (h / 2 - 40), f + 3.3)
        parts += [cylinder('Hinge knuckle', centre, 3.1, 60, fin.white, 'y', 24, .4),
                  cylinder('Hinge pin', centre, 1.52, 64, fin.screw, 'y', 16, .2)]
        for tip in (-1, 1):
            parts.append(cylinder('Hinge cap', (centre[0], centre[1] + tip * 32, centre[2]),
                                  2.9, 3, fin.white, 'y', 24, .35))
    # The typed schedule sits in a clear sleeve on the inside of the door.
    z = f + 3.2
    parts.append(box('Schedule card', (-8, 12, z - .22), (205, 141, .44), fin.inner, .18))
    parts.append(print_plane('Circuit schedule', 'schedule', (-8, 12, z - .5), fin, 1.06, pi))
    for centre, size in (((-8, -62, z - .7), (212, 2.4, .7)), ((-8, 86, z - .7), (212, 2.4, .7)),
                         ((-113, 12, z - .7), (2.4, 150, .7)), ((97, 12, z - .7), (2.4, 150, .7))):
        parts.append(box('Sleeve edge', centre, size, fin.white, .2))
    return parts


def cover(fin):
    """White front plate with one 45 mm opening, quarter-turn fasteners and the circuit strip."""
    w, h = BOX['apertureWidth'] - 4, BOX['apertureHeight'] - 4
    z0, z1 = COVER_BACK, COVER_BACK + 2
    half, nose_half = 13 * PITCH / 2 + .8, DIN['noseHeight'] / 2 + .8
    outer = box('Front plate', (0, 0, (z0 + z1) / 2), (w, h, z1 - z0), fin.white)
    cut(outer, box('Opening', (0, 0, z0), (half * 2, nose_half * 2, 12)))
    bevel(outer, .6, 3)
    parts = [outer]
    # The moulded opening stands proud of the plate.
    parts.append(frame_loft('Opening bead', [(half * 2 + d, nose_half * 2 + d, r, z1 + dz) for d, r, dz in
                                             [(7.6, 2.4, -.2), (7.2, 2.3, .7), (6, 2, 1.7), (4.8, 1.6, 2),
                                              (1.7, 1, 2), (.6, .6, 1.8), (0, .5, 1), (0, .5, -.5)]], fin.white))
    for sx in (-1, 1):
        for sy in (-1, 1):
            c = (sx * (w / 2 - 10), sy * (h / 2 - 10), z1)
            parts += [lathe('Fastener seat', c, [(7.9, -.1), (7.4, 1), (6.9, 1.4), (6.3, 1.4), (5.9, .8), (5.9, 0)],
                            fin.white, 'z', 40, (False, False)),
                      cylinder('Fastener recess', c, 6, .38, fin.rivet, sides=32),
                      cylinder('Captive shank', (*c[:2], z0 - .9), 2.5, 3, fin.rivet, sides=24, edge=.25)]
            knob = lathe('Quarter-turn fastener', c, [(5.5, -.2), (5.5, 1.2), (5.2, 1.8), (4.4, 2.1)], fin.screw, 'z', 36)
            slot = box('Slot', (0, 0, 2), (8.5, 1.45, 3))
            slot.data.transform(Matrix.Translation(b(c)) @ Matrix.Rotation(sx * .5 + sy * .35, 4, 'Y'))
            cut(knob, slot)
            parts.append(bevel(knob, .14, 2, 48))
    # Snap-in rails, end stops and a separate paper strip leave a hairline
    # shadow around the circuit legend, even in the straight-on browser view.
    y = -nose_half - 14.5
    parts += [box('Label carrier', (0, y, z1 + .6), (241, 19.2, 1.2), fin.inner, .45),
              box('Circuit legend card', (0, y, z1 + 1.34), (235, 15.9, .28), fin.white, .1),
              print_plane('Circuit labels', 'strip', (0, y, z1 + 1.55), fin)]
    for side in (-1, 1):
        parts += [box('Carrier lip', (0, y + side * 8.85, z1 + 1.8), (240.4, 1.5, 1.6), fin.white, .45, 3),
                  box('Carrier end', (side * 119.05, y, z1 + 1.7), (1.9, 16, 1.45), fin.white, .5, 3)]
    y = nose_half + 13
    parts += [box('Main plate seat', (MAIN_X + 11, y, z1 + .35), (40.8, 10.8, .7), fin.inner, .3),
              box('Main switch plate', (MAIN_X + 11, y, z1 + 1.35), (40, 10, 1.3), fin.red_grip, .36),
              print_plane('Main switch plate face', 'main-plate', (MAIN_X + 11, y, z1 + 2.07), fin, .985),
              box('RCD note backing', (74, 100, z1 + .10), (70.2, 17.7, .2), fin.inner, .08),
              print_plane('RCD note', 'rcd-note', (74, 100, z1 + .25), fin)]
    return parts


def carrier(fin):
    """Removable DIN frame: black uprights and clips, galvanised rail and the terminal carriers."""
    z = BACK + 1.2
    parts = []
    web, lip = -14.0, -7.2
    for side in (-1, 1):
        x = side * 163
        # Channel uprights with the click-stop ladder the rail brackets climb.
        parts += [box('Upright', (x, 4, z + 5), (15, 276, 9), fin.black, .9),
                  box('Upright rib', (x - side * 5.6, 4, z + 11), (2.2, 276, 5), fin.black, .4),
                  box('Upright rib', (x + side * 5.6, 4, z + 11), (2.2, 276, 5), fin.black, .4)]
        for i in range(22):
            parts.append(box('Click stop', (x, -121 + i * 12, z + 10.6), (9.4, 3.4, 2.6), fin.black, .4, 1))
        for y in (-122, 130):
            parts += [box('Corner clip', (x - side * 2, y, z + 14), (21, 22, 9), fin.black, 1.4),
                      box('Corner clip lug', (x - side * 11, y, z + 17.5), (7, 12, 7), fin.black, 1),
                      screw('Clip screw', (x, y, z + 20.4), 3.9, fin, side * .7 + y, 2.4)]
        # Rail bracket with its release tab.
        parts += [box('Rail bracket', (x - side * 6, 0, z + 15), (24, 40, 10), fin.black, 1.4),
                  box('Rail bracket shoulder', (x - side * 16, 0, (web + z + 18) / 2), (12, 30, web - z - 18 + 6), fin.black, .9),
                  box('Rail release', (x - side * 2, 15.5, z + 21.5), (13, 6, 5), fin.black, .8)]
    # TS35 x 7.5: web, two shoulders and the lips that carry the devices.
    length = 308
    rail = box('Rail web', (0, 0, web), (length, 25.4, 1), fin.zinc)
    cut(rail, *[box('Rail slot', (x, 0, web), (15, 6.2, 5)) for x in range(-138, 150, 25)])
    parts.append(bevel(rail, .3, 2))
    for side in (-1, 1):
        parts += [box('Rail shoulder', (0, side * 13, (web + lip) / 2), (length, 1, lip - web + 1), fin.zinc, .35),
                  box('Rail lip', (0, side * 15.2, lip), (length, 4.8, 1), fin.zinc, .35),
                  screw('Rail screw', (side * 146, 0, web + 3), 4, fin, side * .9, 2.4)]
    # One black carrier spans the uprights and holds both links, with its toothed cable comb above.
    parts += [box('Link carrier', (0, BAR_Y + 1, BAR_Z - 10), (300, 17, 7), fin.black, 1),
              box('Link carrier lip', (0, BAR_Y + 7.8, BAR_Z - 4), (300, 2.4, 7), fin.black, .5)]
    for i in range(24):
        parts.append(box('Carrier tooth', (-143.75 + i * 12.5, BAR_Y + 10.8, BAR_Z - 5), (3.4, 6.5, 4), fin.black, .6, 1))
    for bar, tint in ((NEUTRAL_BAR, fin.black), (EARTH_BAR, fin.green)):
        x0, x1 = bar['x0'], bar['x1']
        length, middle = x1 - x0, (x0 + x1) / 2
        body = box('Terminal bar', (middle, BAR_Y, BAR_Z), (length, 8.2, 9.6), fin.brass)
        tools = []
        for i in range(bar['ports']):
            x = port_x(bar, i)
            tools.append(cylinder('Tunnel', (x, BAR_Y, BAR_Z - 1), 2.7 if bar is EARTH_BAR else 3.5, 14, None, 'y', 24))
            tools.append(cylinder('Screw bore', (x, BAR_Y, BAR_Z + 4.8), 2.75, 5, None, 'z', 24))
        cut(body, *tools)
        parts.append(bevel(body, .28, 2))
        rng = random.Random(int(x0))
        for i in range(bar['ports']):
            parts.append(screw('Link screw', (port_x(bar, i), BAR_Y, BAR_Z + 4.5 + rng.uniform(-.25, .9)), 2.55, fin,
                               rng.uniform(0, pi), 3.6, pozi=False))
        for x in (x0 - 2.2, x1 + 2.2):
            parts.append(box('Link end', (x, BAR_Y, BAR_Z - 1), (4, 12, 13), tint, .7))
    return parts


def comb(fin):
    """MAXBAR: white insulated 1P+N comb with its green strip and yellow end covers."""
    parts = []
    y, z = HALF + 7.6, CLAMP
    x0, x1 = MAIN_X - 8.2, pole_x(11) + 8.8
    mid, length = (x0 + x1) / 2, x1 - x0
    parts += [box('Comb body', (mid, y, z + 2.8), (length, 9.8, 4.8), fin.case, .5, 3),
              box('Comb back', (mid, y + 1, z - 3.4), (length, 11.4, 3.6), fin.case, .5, 3),
              box('Comb web', (mid, y + 3.6, z - .4), (length - .6, 2.6, 8), fin.case, .3),
              print_plane('Comb print', 'maxbar', (mid, y + 1.2, z + 5.24), fin, size=(length - 2, 6.3))]
    for x in (x0 - 1, x1 + 1):
        parts += [box('Comb end cover', (x, y + .8, z - .2), (3.4, 14, 13.4), fin.yellow, .8, 3),
                  box('End cover tab', (x, y + 9, z - 1), (3, 4, 6), fin.yellow, .5)]
    for x in [MAIN_X] + [pole_x(i) + side * TERMINAL for i in range(12) for side in (-1, 1)]:
        parts.append(box('Comb pin', (x, HALF + .6, z), (3.4, 10, 1.5), fin.copper, .2))
        parts.append(box('Comb pin shroud', (x, HALF + 2, z + .2), (5, 2.6, 4.6), fin.case, .4, 1))
    parts += [box('Neutral infeed', (pole_x(0) - TERMINAL, y + 11.4, z), (10.4, 12, 12), fin.case, 1, 3),
              screw('Infeed screw', (pole_x(0) - TERMINAL, y + 11.4, z + 6.2), 2.8, fin, .4, 2)]
    return parts


# ---------------------------------------------------------------- devices

BARREL = 9.6  # width of the barrel between its cheeks


def terminal_screws(fin):
    """Two sizes of bright combination head, independently seated along the row.

    Put these in the fixed chassis rather than the instanced moulding so the
    browser and the film share each head's angle and depth. The shoulders are
    hidden until the inner plate moves.
    """
    rng = random.Random(31)
    parts = []
    for radius, offsets, positions in ((3.55, [0], [MAIN_X]),
                                       (2.95, [-TERMINAL, TERMINAL], [pole_x(i) for i in range(len(CIRCUITS))])):
        head = lathe('Combination head', (0, 0, 0), [(radius, -3.4), (radius, -.67),
                     (.96 * radius, -.4), (.83 * radius, -.16), (.58 * radius, -.04),
                     (.28 * radius, 0)], fin.screw, 'z', 32)
        # A full slot crosses a shorter drive with tapered walls.
        def recess(x, y, depth):
            return [(sx * x, sy * y, depth) for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
        cut(head, box('Slot', (0, 0, -.26), (radius * 2.4, 1.03, 2)),
            loft('Cross', [recess(.39, .35 * radius, -2.1), recess(.58, .74 * radius, .1),
                           recess(.58, .74 * radius, .6)], None, (True, True)))
        bevel(head, .065, 2)
        for x in positions:
            for dx in offsets:
                for side in (-1, 1):
                    centre = (x + dx, side * DIN['screwY'], SHOULDER - rng.uniform(3.9, 4.8))
                    obj = bpy.data.objects.new('Terminal screw', head.data)
                    bpy.context.scene.collection.objects.link(obj)
                    obj.location = b(centre)
                    obj.rotation_euler.y = rng.uniform(0, pi)
                    parts.append(obj)
        bpy.data.objects.remove(head, do_unlink=True)
    return parts


def device_body(fin, isolator):
    """One 18 mm moulding about its own centre, from rail clip to lever well."""
    half, nose, w = HALF, DIN['noseHeight'] / 2, 17.7
    section = [
        (-half, REAR), (-half, SHOULDER - 2.2), (-half + 2.2, SHOULDER), (-nose - .6, SHOULDER), (-nose, SHOULDER + .6),
        (-nose, NOSE - 5.2), (-nose + 1.2, NOSE - 3.2), (-nose + 4.6, NOSE - .9), (-nose + 6, NOSE - .7), (-1.0, NOSE - .7),
        (.2, NOSE), (nose - 1.4, NOSE), (nose - .4, NOSE - .4), (nose, NOSE - 1.4), (nose, SHOULDER + .6),
        (nose + .6, SHOULDER), (half - 2.2, SHOULDER), (half, SHOULDER - 2.2), (half, REAR), (17.9, REAR),
        (17.9, REAR + 3), (-17.9, REAR + 3), (-17.9, REAR)]
    n = len(section)
    vertices = [(side * w / 2, y, z) for side in (-1, 1) for y, z in section]
    faces = [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
    body = from_faces('Device case', vertices, faces, fin.case)
    toggle_y, opening_h = DIN['toggleY'], DIN['toggleOpeningHeight']
    tools = [box('Barrel opening', (0, toggle_y, NOSE - 2), (BARREL + .5, opening_h - 1.6, 15), None, .7, 3)]
    terminals = [0] if isolator else [-TERMINAL, TERMINAL]
    throat = 8.6 if isolator else 6.4
    for side in (-1, 1):
        for x in terminals:
            r = 3.9 if isolator else 3.3
            tools.append(lathe('Screw well', (x, side * DIN['screwY'], SHOULDER),
                               [(r, -9), (r, -1.3), (r + .25, -.5), (r + .47, .25), (r + .47, 3)], None, 'z', 32))

            def ring(grow, d):
                return [(x + px, side * (half - d), CLAMP + pz) for px, pz in
                        rounded_rectangle(throat + grow, 7.4 + grow, 1.4, 4)]
            tools.append(loft('Cable mouth', [ring(0, 14), ring(0, 1.8), ring(1.2, 0), ring(1.6, -2)], None, (True, True)))
    if not isolator:
        tools.append(box('Test key opening', (DIN['testX'], DIN['testY'], NOSE), (5.3, 5.3, 5), None, .6, 2))
    # Joint between the case halves and the snap-on front.
    joint = SHOULDER - 13.6
    tools += [box('Case joint', (side * w / 2, 0, joint), (.5, 120, .35)) for side in (-1, 1)]
    tools += [box('Case joint', (0, side * half, joint), (30, .5, .35)) for side in (-1, 1)]
    cut(body, *tools)
    bevel(body, .32, 2, 34)
    parts = [body, box('Well back', (0, toggle_y, NOSE - 8.9), (BARREL + .4, opening_h - 1.7, .6), fin.dark)]
    # The curved cheeks fall away into the case sides, leaving the pivot pin
    # visible through a narrow bore. The lever rotates between the inner rims.
    for side in (-1, 1):
        centre = (0, toggle_y - .6, NOSE - DIN['togglePivot'])
        profile = [(8.04, BARREL / 2 + .25), (8.32, 5.29), (8.03, 5.94), (7.46, 6.82),
                   (6.7, 7.61), (5.74, 8.24), (4.68, 8.64), (3.25, 8.83)]
        cheek = lathe('Pivot cheek', centre, [(r, side * x) for r, x in profile], fin.case, 'x', 48)
        pin = (side * 7.3, centre[1] - .88, centre[2] + 5.5)
        cut(cheek, cylinder('Pin bore', pin, .66, 5.8, None, 'x', 16))
        sharp(cheek)
        parts += [cheek, cylinder('Pivot stop', (side * 5.37, pin[1], pin[2]), .56, .45, fin.rivet, 'x', 16)]
    for side in (-1, 1):
        for x in terminals:
            y = side * (half - 8)
            r = 3.9 if isolator else 3.3
            centre = (x, side * DIN['screwY'], SHOULDER)
            # Turned lip from the MX9R31xx moulding. Stay within the 0.3 mm
            # clearance behind the front plate and leave a highlight on the rim.
            parts.append(lathe('Screw collar', centre, [(r + .79, -.1), (r + .63, .15),
                               (r + .54, .22), (r + .29, .22), (r + .2, .11), (r - .04, -.85),
                               (r - .04, -1.6)], fin.case, 'z', 32, (False, False)))
            parts.append(lathe('Well lining', centre, [(r - .04, -1.6), (r - .04, -7.4)],
                               fin.well, 'z', 32, (False, False)))
            for lip in (-1, 1):
                parts.append(box('Cage side', (x + lip * (throat / 2 - .5), y, CLAMP), (.8, 11, 6.6), fin.zinc, .15))
            parts += [box('Cage bed', (x, y, CLAMP - 3.1), (throat - 1, 11, .9), fin.zinc, .15),
                      box('Cage back', (x, side * (half - 13.6), CLAMP), (throat, .5, 7.4), fin.dark),
                      box('Clamp plate', (x, side * DIN['screwY'], CLAMP + 2.8), (throat - 1.2, 6, .9), fin.zinc, .2)]
    for side in (-1, 1):
        for y, z in ((39, 2), (-39, 2), (18, 2), (-18, 2), (36, 30), (-36, 30), (4, 18), (16, 50), (-4, 46)):
            parts.append(cylinder('Case rivet', (side * 8.86, y, z), 1.6, .12, fin.rivet, 'x', 20))
    parts += [box('Rail clip', (0, -39.6, REAR + 2.4), (9, 15, 4), fin.yellow, .5),
              box('Rail clip pull', (0, -half - 1.9, REAR + 4.4), (9.4, 5, 8), fin.yellow, .7)]
    if not isolator:
        parts += [print_plane('Caution', 'caution', (-4.2, -28.81, SHOULDER + .09), fin),
                  box('Moulding seam', (0, -34.34, SHOULDER + .02), (8.4, .13, .08), fin.rivet)]
        for side in (-1, 1):
            parts.append(print_plane('Neutral mark', 'neutral-mark',
                                     (-TERMINAL - 2.6, side * (DIN['screwY'] + 5.6), SHOULDER + .05), fin))
    return join('device-main' if isolator else 'device-rcbo', parts)


def band(name, print_name, radius, centre, span, width, fin):
    """A printed flag wrapped on the barrel. `centre` is measured up from the paddle."""
    u0, v0, u1, v1 = uv_rect(print_name)
    steps = 8
    vertices, uvs = [], []
    for i in range(steps + 1):
        a = radians(centre - span / 2 + span * i / steps)
        for side in (-1, 1):
            vertices.append((side * width / 2, radius * sin(a), radius * cos(a)))
            uvs.append((u0 if side < 0 else u1, v0 + (v1 - v0) * i / steps))
    faces = [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(steps)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([b(v) for v in vertices], [], faces)
    obj = link(bpy.data.objects.new(name, mesh), fin.print)
    layer = mesh.uv_layers.new(name='UV')
    for loop in mesh.loops:
        layer.data[loop.index].uv = uvs[loop.vertex_index]
    if sum(p.normal.dot(p.center) for p in mesh.polygons) < 0:
        mesh.flip_normals()
    return obj


def lever_mesh(fin, isolator):
    """White barrel and paddle about their pivot. The contact flags are printed on the barrel,
    so turning it carries O.OFF or I.ON into the opening as on the real device."""
    name = 'lever-main' if isolator else 'lever-rcbo'
    grip = fin.red_grip if isolator else fin.green
    barrel = cylinder('Barrel', (0, 0, 0), 7.2, BARREL, fin.case, 'x', 72, .35)
    slot = box('Barrel slit', (0, 0, 7.1), (BARREL + 1, 1.12, 1.2))
    slot.data.transform(Matrix.Rotation(radians(-36), 4, 'X'))
    cut(barrel, slot)
    sharp(barrel)
    parts = [barrel, band('Off flag', 'off', 7.26, 61, 21, BARREL - .5, fin),
             band('On flag', 'on', 7.26, -61, 21, BARREL - .5, fin)]
    # The narrow white neck carries the overhanging lip of the thumb rest.
    rings = []
    for z, y, hh, hw in ((4.5, 0, 3.3, 4.6), (7.6, -.1, 2.5, 4.7),
                         (8.8, -.2, 2.05, 5), (10.9, -.35, 1.92, 5.7), (12.4, -.4, 1.92, 6.4)):
        rings.append([(px, y + py, z) for px, py in rounded_rectangle(hw * 2, hh * 2, min(hh, 1.5) - .01, 6)])
    parts.append(loft('Paddle', rings, fin.case, (True, True)))
    rim = fin.red_grip if isolator else fin.case
    rings = [[(px, py - .4, z) for px, py in rounded_rectangle(width, height, radius)]
             for z, width, height, radius in ((11.9, 13.6, 4.25, 1.35), (12.4, 14.6, 5.0, 1.74),
                (14.29, 14.6, 5.0, 1.74), (14.58, 14.25, 4.74, 1.57), (14.68, 14.0, 4.6, 1.5),
                (14.68, 13.26, 3.96, 1.26), (14.43, 13.09, 3.82, 1.17))]
    lip = loft('Paddle rim', rings, rim, (True, True))
    cut(lip, cylinder('Handle bore', (0, -.4, 13.1), .72, 17, None, 'x', 20))
    sharp(lip)
    parts.append(lip)
    pad = [[(px, py - .4, z) for px, py in rounded_rectangle(w, h, 1.16)]
           for w, h, z in ((13.08, 3.8, 14.4), (12.94, 3.72, 14.56))]
    parts.append(loft('Grip insert', pad, grip, (True, True)))
    # These raised chevrons cast their own tiny shadows as the handle travels.
    for row in (-1, 1):
        for i in range(6):
            x, y = (i - 2.5) * 1.28, -.4 + row * .78
            sign = row if i % 2 == 0 else -row
            vertices = [(x + dx, y + dy * sign, z) for z in (14.5, 14.82)
                        for dx, dy in ((-.78, -.62), (.78, -.62), (0, .68))]
            faces = [(0, 1, 2), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)]
            parts.append(bevel(from_faces('Grip tooth', vertices, faces, rim), .12, 3))
    return join(name, parts)


def test_button(fin):
    """Rounded test key with the press symbol pad-printed on its flat top."""
    rings = [[(px, py, z) for px, py in rounded_rectangle(w, w, r)]
             for z, w, r in ((-2.8, 4.98, .67), (.14, 4.98, .67), (.35, 4.77, .64), (.42, 4.54, .58))]
    return join('test-button', [loft('Test key', rings, fin.green, (True, True)),
                                print_plane('Test key face', 'test-key', (0, 0, .47), fin, .94)])


# ---------------------------------------------------------------- conductors

def fillet(points, radii):
    """Round every corner of a hand-set polyline with a circular bend."""
    p = [Vector(q) for q in points]
    out = [p[0]]
    for i in range(1, len(p) - 1):
        a, c, d = p[i - 1], p[i], p[i + 1]
        u, v = a - c, d - c
        lu, lv = u.length, v.length
        u, v = u.normalized(), v.normalized()
        angle = u.angle(v, pi)
        if angle > pi - .02:
            out.append(c)
            continue
        r = radii[min(i - 1, len(radii) - 1)] if isinstance(radii, (list, tuple)) else radii
        reach = min(r / tan(angle / 2), lu * .5, lv * .5)
        start, end = c + u * reach, c + v * reach
        for k in range(13):
            t, s = k / 12, 1 - k / 12
            # Circular-bend handles read as stiff copper being formed by hand.
            p1, p2 = start.lerp(c, .5523), end.lerp(c, .5523)
            out.append(start * s ** 3 + p1 * 3 * s * s * t + p2 * 3 * s * t * t + end * t ** 3)
    out.append(p[-1])
    return out


def resample(points, step):
    lengths = [0]
    for a, c in zip(points, points[1:]):
        lengths.append(lengths[-1] + (c - a).length)
    count = max(2, round(lengths[-1] / step))
    out, j = [], 0
    for i in range(count + 1):
        d = lengths[-1] * i / count
        while j < len(points) - 2 and lengths[j + 1] < d:
            j += 1
        span = lengths[j + 1] - lengths[j]
        out.append(points[j].lerp(points[j + 1], (d - lengths[j]) / span if span else 0))
    return out


def relax(points, seed, amount):
    """Millimetre-scale hand wander, pinned at both ends."""
    out = []
    n = len(points) - 1
    offset = Vector((seed * 7.13, seed * 3.7, seed * 1.9))
    for i, p in enumerate(points):
        fade = min(1, i / 5, (n - i) / 5)
        q = p * .028 + offset
        out.append(p + Vector((noise(q), noise(q + Vector((31, 0, 0))), noise(q + Vector((0, 47, 0))))) * amount * fade)
    return out


def sweep(name, points, outline, material, uv=None, caps=True, up=(0, 0, 1)):
    """Sweep a closed (across, through) outline with a rotation-minimising frame."""
    n = len(outline)
    tangents = [(points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]).normalized() for i in range(len(points))]
    normal = Vector(up)
    normal = (normal - tangents[0] * normal.dot(tangents[0])).normalized()
    vertices, along, total = [], [], 0
    for i, p in enumerate(points):
        if i:
            axis = tangents[i - 1].cross(tangents[i])
            if axis.length > 1e-7:
                normal = Matrix.Rotation(tangents[i - 1].angle(tangents[i]), 3, axis.normalized()) @ normal
            total += (p - points[i - 1]).length
        along.append(total)
        side = normal.cross(tangents[i]).normalized()
        vertices += [p + side * x + normal * y for x, y in outline]
    faces = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k)
             for i in range(len(points) - 1) for k in range(n)]
    if caps:
        faces += [tuple(range(n)), tuple(range((len(points) - 1) * n, len(points) * n))]
    obj = from_faces(name, vertices, faces, material)
    layer = obj.data.uv_layers.new(name='UV')
    for poly in obj.data.polygons:
        ks = [v % n for v in poly.vertices]
        wrap = 0 in ks and n - 1 in ks
        for loop in poly.loop_indices:
            vi = obj.data.loops[loop].vertex_index
            k, i = vi % n, vi // n
            layer.data[loop].uv = uv((k + (n if wrap and k == 0 else 0)) / n, along[i]) if uv else (along[i] / 40, k / n)
    return obj


def circle(radius, sides=14):
    return [(radius * cos(2 * pi * i / sides), radius * sin(2 * pi * i / sides)) for i in range(sides)]


def earth_uv(u, s, seed):
    """Opposed yellow stripes follow the turn of each individual core."""
    x0, y0, x1, y1 = uv_rect('earth')
    t = abs(((u * 4 + s * .006 + seed * .37) % 2) - 1)
    return x0 + (x1 - x0) * (.03 + .94 * t), (y0 + y1) / 2


def wire(circuit, kind, diameter, points, radii, fin, seed, wander=.55, sides=14):
    material = {'active': fin.red, 'neutral': fin.neutral, 'earth': fin.earth}[kind]
    path = relax(resample(fillet(points, radii), 2.4 / DETAIL), seed, wander)
    stripes = (lambda u, s: earth_uv(u, s, seed)) if kind == 'earth' else None
    count = max(12 if stripes else 8, round(sides * min(1, DETAIL * 1.3)))
    return sweep(f'wire:{circuit}:{kind}', path, circle(diameter / 2, count), material, stripes)


def tie(centre, axis, w, h, fin, tail=2.2):
    """Trimmed nylon tie: strap, ratchet head and the stub left by the cutters."""
    c = Vector(centre)
    u, v = (Vector((1, 0, 0)), Vector((0, 0, 1))) if axis == 'y' else (Vector((0, 1, 0)), Vector((0, 0, 1)))
    d = Vector(AXES[axis][2])

    def ring(grow, t):
        return [c + u * px + v * py + d * t for px, py in
                rounded_rectangle(w + grow, h + grow, min(w, h) / 2 + grow / 2 - .02, 8)]
    strap = loft('Cable tie', [ring(.1, -1.8), ring(2.1, -1.8), ring(2.5, -1.4), ring(2.5, 1.4), ring(2.1, 1.8), ring(.1, 1.8)],
                 fin.black)
    front = c + v * (h / 2 + 2.1) + u * (w * .22)
    head = box('Tie head', front, (5, 4.6, 4.2) if axis == 'y' else (4.6, 5, 4.2), fin.black, .6)
    stub = box('Tie tail', front + u * (2.4 + tail / 2) + v * .5, (tail, 3.3, 1.1) if axis == 'y' else (3.3, tail, 1.1),
               fin.black, .15)
    return [strap, head, stub]


def conductors(fin):
    """Every sheath and core, grouped by circuit, formed as tied looms."""
    parts = {}
    seed = 1
    top = BOX['tubHeight'] / 2
    strip = 127.0   # sheath end, behind and above the links
    back = -23.5    # plane behind the links
    for index, circuit in enumerate(ENTRIES):
        w, t = SHEATH[KIND[circuit]]
        x = entry_x(circuit)
        path = resample(fillet([(x, top + 26, ENTRY_Z), (x, top - 10, ENTRY_Z), (x, strip + 12, back + 4),
                                (x, strip, back + 4)], 26), 2.5)
        obj = sweep(f'wire:{circuit}:sheath', path, rounded_rectangle(w, t, t / 2 - .01, 7), fin.sheath)
        u0, v0, u1, v1 = uv_rect('tags')
        tag = print_plane(f'tag:{circuit}', 'tags', (x, top - 12, ENTRY_Z + t / 2 + .5), fin, size=(min(w + 1.5, 15), 7))
        step = (u1 - u0) / 8
        layer = tag.data.uv_layers[0]
        edge = .04 if circuit == 'submain' else .14
        for item in layer.data:
            item.uv = (u0 + step * (index + (edge if item.uv[0] < (u0 + u1) / 2 else 1 - edge)), item.uv[1])
        parts[circuit] = [obj, tag]

    # Load looms: two layers deep, with the first pole to leave on the inside of the bend.
    looms = {-1: ['hot-plates', 'wall-oven', 'power-1'], 1: ['fridge', 'light-2', 'light-1', 'power-2']}
    ties = []
    bends = random.Random(51)
    for side, order in looms.items():
        lane = 0.0
        rows = []
        for circuit in order:
            d = CORE[KIND[circuit]][0]
            rows.append((circuit, d, lane + d / 2))
            lane += d + .12
        depth = max(CORE[KIND[c]][0] for c in order)
        run_x, run_y, run_z = 141.5, -73.0, 6.0
        for row, (circuit, d, offset) in enumerate(rows):
            index = next(i for i, c in enumerate(CIRCUITS) if c[0] == circuit)
            ex = entry_x(circuit)
            # Alternate which core lies in front, as a pair twists over once in the loom.
            front = 1 if row % 2 == 0 else -1
            for kind, layer, pole in (('active', front, TERMINAL), ('neutral', -front, -TERMINAL)):
                vx = side * (run_x + offset)
                hy = run_y - offset
                z = run_z + layer * d / 2
                tx = pole_x(index) + pole
                start = (ex + layer * SHEATH[KIND[circuit]][0] * .27, strip + 4, back + 4)
                # Keep the tied trunk and terminal centre fixed. Only the free
                # ends bow out and take a slightly different set on each bend.
                rise = 17 + bends.uniform(-2.6, 2.6)
                bow = bends.uniform(-1.6, 1.6)
                points = [start, (start[0] + side * 2, strip - 7, back - .5), (vx - side * 16, 96 + offset * .6, back + 5 + layer * 2),
                          (vx, 78 - offset * .4, z - 1), (vx, hy, z), (tx + bow, hy, z + 2),
                          (tx + bow * .7, hy + rise, CLAMP), (tx, -HALF - 1, CLAMP), (tx, -HALF + 6, CLAMP)]
                parts[circuit].append(wire(circuit, kind, d, points, [9, 16, 22, 17 + offset, 8.5 + d, 12, 4], fin, seed, .5))
                seed += 1
        mid = run_x + lane / 2
        for y in (46, -22):
            ties += tie((side * mid, y, run_z), 'y', lane, depth * 2, fin)
        # Along the trunk the bundle thins as each pair leaves.
        placed = {c: (o, d) for c, d, o in rows}
        for x, gone in {-1: ((-106, 0), (-80, 1), (-56, 2)), 1: ((106, 0), (72, 1), (12, 3))}[side]:
            remaining = order[gone:]
            near = placed[remaining[0]][0] - placed[remaining[0]][1] / 2
            far = placed[remaining[-1]][0] + placed[remaining[-1]][1] / 2
            ties += tie((x, run_y - (near + far) / 2, run_z + .6), 'x', far - near,
                        max(placed[c][1] for c in remaining) * 2, fin)

    # Circuit earths drop behind the link and loop up into its tunnels.
    rng = random.Random(12)
    for n, circuit in enumerate(ENTRIES[1:]):
        ex = entry_x(circuit)
        px = port_x(EARTH_BAR, 2 + n * 2)
        drop = 84 + rng.uniform(-3.5, 3.5)
        lean = rng.uniform(-3.4, 3.4)
        points = [(ex, strip + 4, back + 4), (ex + (px - ex) * .2, strip - 10, back + 1), (px + lean, 98, back + 2),
                  (px + lean, drop, back + 5), (px + lean * .6, drop, BAR_Z + 1), (px, BAR_Y - 1, BAR_Z)]
        parts[circuit].append(wire(circuit, 'earth', CORE[KIND[circuit]][1], points, [8, 12, 9, 9], fin, seed, .7))
        seed += 1

    # Sub-main: active drops to the isolator, neutral and earth land on their links.
    d, de = CORE['submain']
    ex = entry_x('submain')
    n0, e0 = port_x(NEUTRAL_BAR, 0), port_x(EARTH_BAR, 0)
    parts['submain'] += [
        wire('submain', 'active', d, [
            (ex - 6, strip + 4, back + 4), (ex - 8, strip - 8, back + 2), (-129.5, 92, back + 8), (-130, 60, 14),
            (-130, -71, 16), (MAIN_X, -71, CLAMP), (MAIN_X, -HALF + 7, CLAMP)], [12, 20, 24, 10.6, 10.6], fin, seed, .6, 18),
        wire('submain', 'neutral', d, [
            (ex, strip + 4, back + 4), (ex, strip - 12, back), (n0 - 1, 92, back + 1), (n0, 79, back + 6),
            (n0, 79, BAR_Z + 2), (n0, BAR_Y - 1, BAR_Z)], [14, 14, 8.5, 8.5], fin, seed + 1, .5, 18),
        wire('submain', 'earth', de, [
            (ex + 6, strip + 4, back + 4), (ex + 14, strip - 10, back), (e0 - 10, 96, back), (e0, 82, back + 6),
            (e0, 82, BAR_Z + 2), (e0, BAR_Y - 1, BAR_Z)], [14, 16, 9, 9], fin, seed + 2, .6, 16)]
    seed += 3
    nx, infeed, bond = port_x(NEUTRAL_BAR, 3), pole_x(0) - TERMINAL, port_x(EARTH_BAR, 16)
    fixed = ties + [
        wire('link', 'neutral', d, [(nx, BAR_Y - 1, BAR_Z), (nx, 90, BAR_Z), (nx - 1, 82, 2), (infeed, 78, CLAMP - 4),
                                    (infeed, HALF + 19, CLAMP)], [12, 12, 10], fin, seed, .3, 18),
        wire('link', 'earth', 4.2, [(bond, BAR_Y - 1, BAR_Z), (bond, 88, BAR_Z), (133, 90, -14), (138, 108, -22),
                                    (138, 127, BACK + 4.6)], [9, 12, 12], fin, seed + 1, .3)]
    return parts, fixed


# ---------------------------------------------------------------- assembly

def build(film):
    """Meshes in board space: static groups plus movable parts about their own pivots."""
    fin = Finish(film)
    circuits, fixed = conductors(fin)
    return dict(
        finish=fin, shell=enclosure(fin), interior=carrier(fin) + comb(fin) + terminal_screws(fin) + fixed, circuits=circuits,
        door=door(fin), cover=cover(fin), rcbo=device_body(fin, False), main=device_body(fin, True),
        lever=lever_mesh(fin, False), lever_main=lever_mesh(fin, True), button=test_button(fin))


LEVER_ON, LEVER_OFF = -.5, .5
HINGE = (-BOX['doorWidth'] / 2, 0, FRONT + 2.9)


def assemble(parts, matrix):
    """Place a film-ready board. Returns the controls that the camera route animates."""
    scene = bpy.context.scene

    def empty(name, at=(0, 0, 0), parent=None):
        obj = bpy.data.objects.new(name, None)
        obj.empty_display_size = .02
        scene.collection.objects.link(obj)
        obj.location = b(at)
        obj.parent = parent
        return obj

    def copy(source, name, at, parent):
        obj = bpy.data.objects.new(name, source.data)
        scene.collection.objects.link(obj)
        obj.location, obj.parent = b(at), parent
        return obj

    root = empty('Board')
    root.matrix_world = matrix
    for obj in parts['shell'] + parts['interior'] + [o for group in parts['circuits'].values() for o in group]:
        obj.parent = root
    hinge_at = HINGE
    hinge = empty('Board door', hinge_at, root)
    for obj in parts['door']:
        obj.data.transform(Matrix.Translation(-b(hinge_at)))
        obj.parent = hinge
    inner = empty('Board cover', (0, 0, 0), root)
    for obj in parts['cover']:
        obj.parent = inner
    fin, levers = parts['finish'], {}
    for ident, x, rating in [('main', MAIN_X, 'main')] + [(c[0], pole_x(i), c[3]) for i, c in enumerate(CIRCUITS)]:
        main = ident == 'main'
        copy(parts['main' if main else 'rcbo'], 'Device ' + ident, (x, 0, 0), root)
        print_plane('Face ' + ident, 'face-' + rating, (x, 10.95, NOSE + .05), fin).parent = root
        levers[ident] = copy(parts['lever_main' if main else 'lever'], 'Lever ' + ident,
                             (x, DIN['toggleY'] - .6, NOSE - DIN['togglePivot']), root)
        if not main:
            copy(parts['button'], 'Test ' + ident, (x + DIN['testX'], DIN['testY'], NOSE), root)
    for key in ('rcbo', 'main', 'lever', 'lever_main', 'button'):
        bpy.data.objects.remove(parts[key], do_unlink=True)
    return dict(root=root, door=hinge, cover=inner, levers=levers)


def smoothstep(x, a, c):
    t = max(0, min(1, (x - a) / (c - a)))
    return t * t * (3 - 2 * t)


def pose(board, door, cover_off, main_on, spares=True):
    """Deterministic mechanism pose shared by every film frame."""
    board['door'].rotation_euler = (0, 0, -1.9 * door)
    sideways = smoothstep(cover_off, .24, 1)
    lift = smoothstep(cover_off, 0, .48) * .55 * UNIT
    shift = sideways * ((BOX['flangeWidth'] + BOX['apertureWidth']) / 2 + 6.4)
    board['cover'].location = b((shift, 0, lift))
    board['cover'].rotation_euler = (0, 0, sideways * -.2)
    used = {c[0]: c[5] for c in CIRCUITS}
    for ident, lever in board['levers'].items():
        on = main_on if ident == 'main' else (1 if used[ident] else 0)
        lever.rotation_euler = (LEVER_OFF + (LEVER_ON - LEVER_OFF) * on, 0, 0)
