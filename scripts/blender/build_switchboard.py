"""Export the modelled switchboard for the browser.

  python scripts/blender/switchboard/prints.py
  blender -b --factory-startup --python-exit-code 1 --python scripts/blender/build_switchboard.py

Occlusion is path-traced into vertex colours with every part in its fitted place. Printed
surfaces share one sheet, which the browser assigns by material name. The landing film
builds the same model at full detail through scripts/house-film/film.py.
"""
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from switchboard import model  # noqa: E402
from switchboard.layout import CIRCUITS, DIN, MAIN_X, NOSE, PITCH, ROOT, pole_x  # noqa: E402

OUT = ROOT / 'public/models/learning-room/optimized/house'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
model.DETAIL = .55
parts = model.build(False)

# The sheet is one shared file; leave the materials plain so no GLB embeds a copy.
for name in ('Printed surfaces', 'Earth insulation'):
    tree = bpy.data.materials[name].node_tree
    for node in [n for n in tree.nodes if n.type == 'TEX_IMAGE']:
        tree.nodes.remove(node)
    tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (1, 1, 1, 1)


# The room's light volume only reaches a surface's diffuse response. Plated parts keep enough of it
# to read as lit metal inside a shaded box, where a path tracer would find the bounced reflections.
for name, metallic, lift in (('Galvanised DIN rail', .35, 1.15), ('Comb copper', .45, 1.2),
                             ('Nickel plated screws', .5, 1.2), ('Machined brass', .5, 1.15)):
    bsdf = bpy.data.materials[name].node_tree.nodes['Principled BSDF']
    bsdf.inputs['Metallic'].default_value = metallic
    bsdf.inputs['Base Color'].default_value = [min(1, v * lift) for v in bsdf.inputs['Base Color'].default_value[:3]] + [1]


def select(objects):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]


def group(name, objects):
    """Batch everything that moves together, one primitive per finish."""
    prints = [o for o in objects if o.active_material.name == 'Printed surfaces']
    rest = [o for o in objects if o not in prints]
    merged = [model.join(name, rest)]
    if prints:
        merged.append(model.join(name + '-print', prints))
    return merged


shell = group('board-shell', parts['shell'])
fixed = group('board-fixed', parts['interior'])
wires = []
for circuit, objects in parts['circuits'].items():
    for obj in objects:
        kind = obj.name.split(':')[-1].split('.')[0] if obj.name.startswith('wire') else 'tag'
        obj.name = f'wire:{circuit}:{kind}'
        wires.append(obj)
door, cover = group('board-door', parts['door']), group('board-cover', parts['cover'])

# Stand a fitted row in front of the carrier so each surface is occluded by its neighbours.
row = []


def stand_in(source, x, y=0, z=0):
    obj = bpy.data.objects.new('Neighbour', source.data)
    scene.collection.objects.link(obj)
    obj.location = model.b((x, y, z))
    row.append(obj)
    return obj


for i in range(-1, len(CIRCUITS)):
    if i != 5:
        stand_in(parts['main'] if i < 0 else parts['rcbo'], MAIN_X if i < 0 else pole_x(i))
device, lever = parts['rcbo'], parts['lever']
device.location = model.b((pole_x(5), 0, 0))
lever.location = model.b((pole_x(5), DIN['toggleY'] - .6, NOSE - DIN['togglePivot']))

scene.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'OPTIX'
prefs.get_devices()
for d in prefs.devices:
    d.use = d.type == 'OPTIX'
scene.cycles.device = 'GPU'
scene.cycles.samples = 256
scene.world = bpy.data.worlds.new('Occlusion')


def bake(objects, distance, hidden=(), open_area=None, floor=.34):
    for obj in hidden:
        obj.hide_render = True
    scene.world.light_settings.distance = distance
    for obj in objects:
        mesh = obj.data
        if all(m.name == 'Printed surfaces' for m in mesh.materials):
            continue
        layer = mesh.color_attributes.new(name='Occlusion', type='BYTE_COLOR', domain='POINT')
        mesh.color_attributes.active_color = layer
        mesh.color_attributes.render_color_index = 0
        select([obj])
        bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
        # White paint passes light deep into a recess. Plain visibility would leave it black.
        for item in layer.data:
            value = floor + (1 - floor) * item.color[0] ** .65
            item.color = (value, value, value, 1)
        if open_area:
            # A vertex shared with a broad exposed face must not drag a screw well's shade across it.
            exposed = {i for p in mesh.polygons if p.area > open_area for i in p.vertices}
            for i in exposed:
                layer.data[i].color = (1, 1, 1, 1)
    for obj in hidden:
        obj.hide_render = False


exterior = door + cover
bake(shell, .06, exterior, floor=.58)
bake(fixed + wires, .05, exterior)
bake([device, lever], .02, exterior, 7e-6)
bake([parts['main']], .02, exterior + row[:1], 7e-6)
bake([parts['lever_main']], .02, exterior)
for obj in row:
    obj.hide_render = True
bake(cover, .02, door, 2e-5)
bake(door, .03, cover + shell + fixed + wires, 4e-5)
for obj in row:
    bpy.data.objects.remove(obj, do_unlink=True)

hinge = model.b(model.HINGE)
for obj in door:
    obj.data.transform(model.Matrix.Translation(-hinge))
for obj in (device, lever, parts['main'], parts['lever_main'], parts['button']):
    obj.location = (0, 0, 0)


def export(name, objects):
    select(objects)
    triangles = 0
    for obj in objects:
        mesh = obj.data
        # Coordinates on a 0.03 mm grid leave empty low bytes for the mesh codec.
        for vertex in mesh.vertices:
            vertex.co = [round(v * 32768) / 32768 for v in vertex.co]
        if not any(m.name in ('Printed surfaces', 'Earth insulation') for m in mesh.materials):
            for layer in list(mesh.uv_layers):
                mesh.uv_layers.remove(layer)
        obj.data.calc_loop_triangles()
        triangles += len(obj.data.loop_triangles)
    path = OUT / f'{name}.glb'
    bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', use_selection=True,
                              export_vertex_color='ACTIVE', export_texcoords=True, export_animations=False,
                              export_meshopt_compression_enable=True)
    print(f'BOARD {name}: {path.stat().st_size // 1024} KB, {triangles} triangles')


export('board-shell', shell)
export('board-door', door)
export('board-cover', cover)
export('board-devices', [device, parts['main'], lever, parts['lever_main'], parts['button']])
export('board-chassis', fixed + wires)
