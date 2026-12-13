"""Bake the walkthrough's bounce light in Cycles.

The browser adds these layers together, so a wall switch, dimmer or breaker still changes
the room. Each layer holds an irradiance volume (an ambient cube every 200 mm) for anything
that moves or has no flat projection, and an atlas for the floor, ceiling and walls.

Run from the repository root after exporting the room into .cache/house-film/room.blend
(see scripts/house-film/README.md):

  blender --background --factory-startup --python-exit-code 1 --python scripts/blender/bake_room_gi.py
  blender ... --python scripts/blender/bake_room_gi.py -- --only volume --layer dusk --samples 128
  blender ... --python scripts/blender/bake_room_gi.py -- --only encode

The measured light is kept in .cache/house-film/gi, so `--only encode` can write the browser's
files again without another bake.
"""

import argparse
import json
import sys
from math import asin, atan2, pi
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts/house-film'))
import house_scene as house  # noqa: E402
import styling  # noqa: E402

CACHE = ROOT / '.cache/house-film'
OUT = ROOT / 'public/models/learning-room/optimized/gi'
OUT.mkdir(parents=True, exist_ok=True)

parser = argparse.ArgumentParser()
parser.add_argument('--layer', action='append')
parser.add_argument('--only', choices=['volume', 'surfaces', 'reflection', 'encode'], action='append')
parser.add_argument('--samples', type=int, default=768)
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])

ROOM = (8.4, 2.7, 7.0)
GRID = (42, 14, 35)
# Each image tile is one height of the volume seen from above: 12 across, 7 down.
TILES = (12, 7)
DIRECTIONS = ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))

# Surface atlas in texels: (left, bottom, width, height), then the plane as origin, U, V and normal.
ATLAS = (640, 572)
SURFACES = {
    'floor': ((0, 0, 400, 336), (0, .004, 0), (8.4, 0, 0), (0, 0, 7), (0, 1, 0)),
    'ceiling': ((402, 0, 200, 168), (0, 2.697, 0), (8.4, 0, 0), (0, 0, 7), (0, -1, 0)),
    'window': ((402, 170, 238, 92), (8.379, 0, 0), (0, 0, 7), (0, 2.7, 0), (-1, 0, 0)),
    'kitchen': ((0, 338, 318, 102), (0, 0, .03), (8.4, 0, 0), (0, 2.7, 0), (0, 0, 1)),
    'gallery': ((320, 338, 318, 102), (0, 0, 6.996), (8.4, 0, 0), (0, 2.7, 0), (0, 0, -1)),
    'lining': ((0, 442, 336, 130), (-.0885, 0, 0), (0, 0, 7), (0, 2.7, 0), (1, 0, 0)),
    # Spare areas of the same atlas. Sit just clear of the horizontal faces to
    # catch the shadows under the tablet, saucer, fruit bowl and small appliances.
    'dining': ((338, 442, 224, 128), (6.15, .7456, 2.2), (1.4, 0, 0), (0, 0, .8), (0, 1, 0)),
    'island': ((402, 262, 184, 74), (1.6035, .9306, 1.7095), (2.133, 0, 0), (0, 0, .857), (0, 1, 0)),
    'bench': ((604, 0, 32, 168), (.275, .9306, 0), (0, 0, .63), (4.26, 0, 0), (0, 1, 0)),
}
# The rug covers part of the floor. Its own top face receives the furniture's shadows there.
RUG = (1.055, 3.845, 4.705, 6.545, .0165)

# Watts, sky and tint follow the last chapters of the film (EVENING in scripts/house-film/film.py),
# so the room opens under the light the visitor has just left. `white` is the camera balance
# baked into a layer's colour. The film's exposure is applied in the browser.
EVENING_WHITE = 3700
LAYERS = {
    # The garden photograph holds far less light in its sky than a real one, so a window-sized
    # source adds the neutral part. Without it the lawn tints the whole ceiling green.
    'daylight': dict(sky=9, tint=(1.06, .94, 1), fill=420, sun=60, white=5700),
    # Stored unbalanced: with the lamps off the eye adapts to this light alone, so the browser
    # chooses its balance (roomLightWeights).
    'dusk': dict(sky=.42, tint=(.21, .43, 1), white=EVENING_WHITE, unbalanced=True),
    'kitchen': dict(sky=0, kitchen=1, dining=1, white=EVENING_WHITE, emitters=True),
    'lounge': dict(sky=0, lounge=1, white=EVENING_WHITE),
}
PROBE = (4.15, 1.28, 2.93)


def browser(p):
    return house.at(p)


def mesh_object(name, quads):
    """`quads` hold four browser-space corners and their four atlas coordinates."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([v for corners, _ in quads for v in corners], [],
                     [tuple(range(4 * i, 4 * i + 4)) for i in range(len(quads))])
    uv = mesh.uv_layers.new(name='Bake')
    uv.data.foreach_set('uv', np.array([c for _, coords in quads for c in coords], dtype=np.float32).ravel())
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    # The targets gather light without taking part in the room they measure. Cycles skips a
    # bake target that the camera cannot see.
    obj.visible_diffuse = obj.visible_glossy = False
    obj.visible_transmission = obj.visible_volume_scatter = obj.visible_shadow = False
    material = bpy.data.materials.new(name + ' white')
    material.use_nodes = True
    nodes = material.node_tree.nodes
    nodes.clear()
    out, bsdf = nodes.new('ShaderNodeOutputMaterial'), nodes.new('ShaderNodeBsdfDiffuse')
    bsdf.inputs['Color'].default_value = (1, 1, 1, 1)
    material.node_tree.links.new(bsdf.outputs[0], out.inputs['Surface'])
    target = nodes.new('ShaderNodeTexImage')
    nodes.active = target
    mesh.materials.append(material)
    return obj, target


def oriented(corners, normal):
    """Wind a browser-space quad so that its converted face looks along `normal`."""
    points = [browser(c) for c in corners]
    facing = (points[1] - points[0]).cross(points[2] - points[0]).dot(browser(normal))
    return facing > 0


def volume_object():
    quads = []
    width, height = TILES[0] * GRID[0], TILES[1] * GRID[2]
    half = .004
    for d, normal in enumerate(DIRECTIONS):
        axis = next(i for i in range(3) if normal[i])
        a, b = [tuple(half if i == k else 0 for i in range(3)) for k in range(3) if k != axis]
        signs = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        for j in range(GRID[1]):
            tile = d * GRID[1] + j
            ox, oy = (tile % TILES[0]) * GRID[0], (tile // TILES[0]) * GRID[2]
            for k in range(GRID[2]):
                for i in range(GRID[0]):
                    c = [(q + .5) * ROOM[n] / GRID[n] for n, q in enumerate((i, j, k))]
                    corners = [tuple(c[n] + s * a[n] + t * b[n] for n in range(3)) for s, t in signs]
                    x, y = ox + i, oy + k
                    coords = [(x / width, y / height), ((x + 1) / width, y / height),
                              ((x + 1) / width, (y + 1) / height), (x / width, (y + 1) / height)]
                    if not oriented(corners, normal):
                        corners, coords = corners[::-1], coords[::-1]
                    quads.append(([browser(p) for p in corners], coords))
    return (*mesh_object('Irradiance probes', quads), (width, height))


def surfaces_object():
    quads = []
    for name, (rect, origin, u, v, normal) in SURFACES.items():
        left, bottom, width, height = rect
        xs, ys = [0, 1], [0, 1]
        if name == 'floor':
            xs = [0, RUG[0] / ROOM[0], RUG[2] / ROOM[0], 1]
            ys = [0, RUG[1] / ROOM[2], RUG[3] / ROOM[2], 1]
        for x0, x1 in zip(xs, xs[1:]):
            for y0, y1 in zip(ys, ys[1:]):
                lift = RUG[4] - origin[1] if name == 'floor' and x0 > 0 and x1 < 1 and 0 < y0 and y1 < 1 else 0
                signs = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
                corners = [tuple(origin[n] + u[n] * s + v[n] * t + normal[n] * lift for n in range(3)) for s, t in signs]
                coords = [((left + s * width) / ATLAS[0], (bottom + t * height) / ATLAS[1]) for s, t in signs]
                if not oriented(corners, normal):
                    corners, coords = corners[::-1], coords[::-1]
                quads.append(([browser(p) for p in corners], coords))
    return (*mesh_object('Surface receivers', quads), ATLAS)


def balance(temperature):
    """Read Blender's own white-balance matrix back from four known colours."""
    scene = bpy.context.scene
    view = scene.view_settings
    before = view.view_transform, view.look, view.exposure, view.use_white_balance
    view.view_transform, view.look, view.exposure = 'Standard', 'None', 0
    view.use_white_balance = True
    view.white_balance_temperature, view.white_balance_tint = temperature, 10
    image = bpy.data.images.new('Balance', 4, 1, float_buffer=True)
    colours = np.full((4, 4), 1, np.float32)
    colours[:, :3] = .2
    for i in range(3):
        colours[i + 1, i] += .1
    image.pixels.foreach_set(colours.ravel())
    path = CACHE / 'balance.png'
    settings = scene.render.image_settings
    settings.file_format, settings.color_depth = 'PNG', '16'
    image.save_render(str(path))
    read = bpy.data.images.load(str(path), check_existing=False)
    read.colorspace_settings.name = 'Non-Color'
    encoded = np.empty(16, np.float32)
    read.pixels.foreach_get(encoded)
    encoded = encoded.reshape(4, 4)[:, :3]
    linear = np.where(encoded <= .04045, encoded / 12.92, ((encoded + .055) / 1.055) ** 2.4)
    matrix = ((linear[1:] - linear[0]) / .1).T
    view.view_transform, view.look, view.exposure, view.use_white_balance = before
    bpy.data.images.remove(image)
    bpy.data.images.remove(read)
    return matrix


def close_board():
    """The export was taken with the board dismantled. Put its door back for the bake."""
    house.remove(list(house.descendants(bpy.data.objects['switchboard-inner-cover'])))
    hinge = bpy.data.objects['switchboard-door-hinge']
    hinge.rotation_mode = 'QUATERNION'
    hinge.rotation_quaternion = (1, 0, 0, 0)


bpy.ops.wm.open_mainfile(filepath=str(CACHE / 'room.blend'))
scene = house.prepare(board=True)
close_board()
styling.install()
rig = house.lighting(scene, beam=76)
rig['kitchen'].extend(house.bench_strips())
house.globes_pass_light()
fill = house.light('Sky fill', 'AREA', (8.33, 1.53, 3.4), 0, target=(0, 1, 3.4), color=(.93, .975, 1),
                   shape='RECTANGLE', size=4.1, size_y=1.55)
fill.visible_camera = fill.visible_glossy = False
house.cycles(scene, args.samples)
scene.cycles.use_adaptive_sampling = False
scene.cycles.sample_clamp_indirect = 4

# Only the fitted lamps may add light to a layer. Screens and indicator lamps stay in the browser.
emitters = []
for material in bpy.data.materials:
    bsdf = house.shader(material) if material.node_tree else None
    if bsdf and bsdf.inputs['Emission Strength'].default_value > 0:
        strength = bsdf.inputs['Emission Strength'].default_value
        colour = bsdf.inputs['Emission Color']
        lamp = not colour.is_linked and colour.default_value[2] > .4 and strength > .5
        # `grade` drives the pendant globes itself.
        if not material.name.startswith('Blown white opal'):
            emitters.append((bsdf.inputs['Emission Strength'], strength, lamp))

# The browser draws the afternoon sun and its moving shadows. The bake keeps every bounce of it.
everything = bpy.data.collections.new('Sunlit room')
for obj in scene.objects:
    if obj.type == 'MESH':
        everything.objects.link(obj)
rig['sun'].light_linking.receiver_collection = everything


def apply(layer, reflection=False):
    rig['sun'].data.color = (1, .93, .84)
    fill.data.energy = layer.get('fill', 0)
    house.grade(scene, rig, sun=layer.get('sun', 0), sky=layer['sky'], tint=layer.get('tint', (1, 1, 1)),
                kitchen=layer.get('kitchen', 0), dining=layer.get('dining', 0), lounge=layer.get('lounge', 0),
                azimuth=17.5, elevation=24.2, white=layer['white'])
    for socket, strength, lamp in emitters:
        socket.default_value = strength if (lamp and layer.get('emitters')) else 0


def bake(obj, target, size):
    image = bpy.data.images.new('Bake', *size, alpha=False, float_buffer=True)
    image.colorspace_settings.name = 'Non-Color'
    target.image = image
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    scene.render.bake.use_clear = True
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=0)
    pixels = np.empty(size[0] * size[1] * 4, np.float32)
    image.pixels.foreach_get(pixels)
    bpy.data.images.remove(image)
    return pixels.reshape(size[1], size[0], 4)[:, :, :3]


def to_grid(image):
    """Tiled image to [direction, y, z, x, rgb]."""
    tiles = image.reshape(TILES[1], GRID[2], TILES[0], GRID[0], 3).transpose(0, 2, 1, 3, 4)
    return tiles.reshape(6, GRID[1], GRID[2], GRID[0], 3)


def to_tiles(grid):
    tiles = grid.reshape(TILES[1], TILES[0], GRID[2], GRID[0], 3).transpose(0, 2, 1, 3, 4)
    return tiles.reshape(TILES[1] * GRID[2], TILES[0] * GRID[0], 3)


def solid_probes():
    """A probe whose rays mostly strike the backs of faces stands inside a piece of furniture."""
    graph = bpy.context.evaluated_depsgraph_get()
    rays = [Vector(v).normalized() for v in
            [(x, y, z) for x in (-1, 0, 1) for y in (-1, 0, 1) for z in (-1, 0, 1) if (x, y, z) != (0, 0, 0)]]
    inside = np.zeros((GRID[1], GRID[2], GRID[0]), bool)
    for j in range(GRID[1]):
        for k in range(GRID[2]):
            for i in range(GRID[0]):
                origin = browser([(q + .5) * ROOM[n] / GRID[n] for n, q in enumerate((i, j, k))])
                backs = near = 0
                for ray in rays:
                    hit, at, normal, _, _, _ = scene.ray_cast(graph, origin, ray, distance=1.2)
                    if hit:
                        near += (at - origin).length < .75
                        backs += normal.dot(ray) > 0
                inside[j, k, i] = backs > 9 or near > 24
    return inside


def neighbours(grid, valid):
    """Mean of the valid probes touching each cell, by direction."""
    total, count = np.zeros_like(grid), np.zeros(valid.shape, np.float32)
    for axis in range(3):
        for step in (-1, 1):
            source = [slice(None)] * 3
            target = [slice(None)] * 3
            source[axis] = slice(1, None) if step > 0 else slice(None, -1)
            target[axis] = slice(None, -1) if step > 0 else slice(1, None)
            s, t = tuple(source), tuple(target)
            total[(slice(None), *t)] += grid[(slice(None), *s)] * valid[s][None, ..., None]
            count[t] += valid[s]
    return total / np.maximum(count, 1)[None, ..., None], count > 0


def fill_solids(grid, valid):
    """Carry light one cell into each solid, so a filtered lookup at its skin stays clean.

    The darkness further inside a cabinet is real and shows when its door opens.
    """
    for _ in range(2):
        mean, known = neighbours(grid, valid)
        fill = ~valid & known
        grid[:, fill] = mean[:, fill]
        valid = valid | known
    return grid


def smooth(atlas):
    """Remove the last path-tracing noise from each sheet without mixing neighbours.

    Plaster only carries broad gradients. The floor keeps the shadows of chair and table legs.
    """
    for name, (rect, *_) in SURFACES.items():
        left, bottom, width, height = rect
        sheet = atlas[bottom:bottom + height, left:left + width]
        sigma = {'floor': .75, 'lining': .7, 'kitchen': .9, 'dining': .6,
                 'island': .65, 'bench': .7}.get(name, 1.8)
        radius = int(3 * sigma + 1)
        kernel = np.exp(-.5 * (np.arange(-radius, radius + 1) / sigma) ** 2)
        kernel /= kernel.sum()
        for axis in (0, 1):
            pad = [(0, 0)] * 3
            pad[axis] = (radius, radius)
            padded = np.pad(sheet, pad, mode='edge')
            sheet = sum(k * np.take(padded, range(i, i + sheet.shape[axis]), axis=axis) for i, k in enumerate(kernel))
        atlas[bottom:bottom + height, left:left + width] = sheet
    return atlas


def write(name, linear, percentile):
    """Square-root coding spends the eight bits where the eye needs them."""
    scale = float(np.percentile(linear, percentile))
    if scale <= 0:
        raise RuntimeError(f'{name} baked to black')
    # Roll a lamp's own hot spot off without shifting its colour.
    peak = linear.max(axis=2, keepdims=True)
    coded = np.clip(linear / np.maximum(peak, scale), 0, 1) ** .5
    height, width = coded.shape[:2]
    image = bpy.data.images.new(name, width, height, alpha=False)
    image.colorspace_settings.name = 'Non-Color'
    pixels = np.ones((height, width, 4), np.float32)
    pixels[:, :, :3] = coded
    image.pixels.foreach_set(pixels.ravel())
    image.file_format = 'WEBP'
    path = OUT / (name + '.webp')
    image.save(filepath=str(path), quality=96)
    bpy.data.images.remove(image)
    print('GI', name, 'scale', round(scale, 4), path.stat().st_size, 'bytes', flush=True)
    return scale


def lamp_faces():
    """Cycles hides a lamp from the camera. Draw each one at its true brightness, so a steel
    door or a glazed tile still catches a highlight from it in the browser."""
    made = []
    for lamp in rig['kitchen'] + rig['dining'] + rig['lounge']:
        if lamp.data.type not in {'SPOT', 'POINT'} or lamp.data.energy <= 0:
            continue
        radius = lamp.data.shadow_soft_size
        place = dict(location=lamp.location, radius=radius)
        if lamp.data.type == 'SPOT':
            bpy.ops.mesh.primitive_circle_add(vertices=32, fill_type='NGON', **place)
        else:
            bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, **place)
        face = bpy.context.object
        face['lamp radius'], face['lamp disc'] = radius, lamp.data.type == 'SPOT'
        face.visible_diffuse = face.visible_glossy = face.visible_shadow = face.visible_transmission = False
        material = bpy.data.materials.new('Lamp face')
        material.use_nodes = True
        nodes, links = material.node_tree.nodes, material.node_tree.links
        nodes.clear()
        out, glow = nodes.new('ShaderNodeOutputMaterial'), nodes.new('ShaderNodeEmission')
        body = nodes.new('ShaderNodeBlackbody')
        body.inputs[0].default_value = next(
            n for n in lamp.data.node_tree.nodes if n.type == 'BLACKBODY').inputs[0].default_value
        glow.inputs['Strength'].default_value = lamp.data.energy / (4 * pi) / (pi * radius ** 2)
        links.new(body.outputs[0], glow.inputs['Color'])
        links.new(glow.outputs[0], out.inputs['Surface'])
        face.data.materials.append(material)
        made.append(face)
    return made


def reflection(name, layers):
    """The panorama behind every gloss and metal finish, from the middle of the room."""
    for target in ('Irradiance probes', 'Surface receivers'):
        if target in bpy.data.objects:
            bpy.data.objects[target].hide_render = True
    camera = bpy.data.objects.new('Reflection', bpy.data.cameras.new('Reflection'))
    scene.collection.objects.link(camera)
    previous, scene.camera = scene.camera, camera
    camera.data.type = 'PANO'
    camera.data.panorama_type = 'EQUIRECTANGULAR'
    camera.location = browser(PROBE)
    # three.js looks up +X at the centre of an equirectangular image, with -Z to its left.
    camera.rotation_euler = (pi / 2, 0, -pi / 2)
    scene.render.resolution_x, scene.render.resolution_y = 1024, 512
    scene.cycles.samples = 384
    settings = scene.render.image_settings
    settings.file_format, settings.color_depth = 'OPEN_EXR', '32'
    apply(layers)
    drawn = lamp_faces()
    faces = [(f.location.copy(), pi * f['lamp radius'] ** 2, f['lamp disc']) for f in drawn]
    scene.render.filepath = str(CACHE / f'reflection-{name}.exr')
    bpy.ops.render.render(write_still=True)
    image = bpy.data.images.load(scene.render.filepath, check_existing=False)
    pixels = np.empty(1024 * 512 * 4, np.float32)
    image.pixels.foreach_get(pixels)
    bpy.data.images.remove(image)
    scene.camera = previous
    house.remove(drawn)
    linear = pixels.reshape(512, 1024, 4)[:, :, :3] @ balance(layers['white']).T
    # The lamps are hundreds of times brighter than the walls and would leave an eight-bit
    # picture no steps for anything else. Record each one, and let the browser put it back.
    lamps = []
    for position, area, facing in faces:
        ray = position - camera.location
        distance = ray.length
        ray.normalize()
        # Browser direction: x right, y up, z towards the lounge.
        x, y, z = ray.x, ray.z, -ray.y
        column, row = int((atan2(z, x) / (2 * pi) + .5) * 1024), int((asin(y) / pi + .5) * 512)
        patch = linear[max(0, row - 3):row + 4, max(0, column - 3):column + 4].reshape(-1, 3)
        glow = patch[patch.sum(axis=1).argmax()]
        seen = area * (abs(ray.z) if facing else 1) / distance ** 2
        lamps.append([round(float(v), 5) for v in (x, y, z, seen, *np.maximum(glow, 0))])
    # A pendant globe already shows in the picture. Downlights are alike, and one hidden behind
    # a globe from here still shows in surfaces elsewhere.
    lamps = [lamp for lamp, (_, _, facing) in zip(lamps, faces) if facing]
    brightest = max((lamp[4:] for lamp in lamps), key=sum, default=None)
    manifest.setdefault('lamps', {})[name] = [lamp[:4] + brightest for lamp in lamps]
    return write(f'reflection-{name}', np.maximum(linear, 0), 99.8)


manifest_path = OUT / 'gi.json'
manifest = json.loads(manifest_path.read_text()) if manifest_path.exists() else {}
manifest.update(grid=GRID, tiles=TILES, atlas=ATLAS,
                surfaces={name: list(value[0]) for name, value in SURFACES.items()})
scales = manifest.setdefault('scales', {})
jobs = args.only or ['volume', 'surfaces', 'reflection']
store = CACHE / 'gi'
store.mkdir(exist_ok=True)
if 'volume' in jobs:
    np.save(store / 'solid.npy', solid_probes())
    volume = volume_object()
if 'surfaces' in jobs:
    surfaces = surfaces_object()
names = args.layer or list(LAYERS)
for name in names:
    if 'volume' not in jobs and 'surfaces' not in jobs:
        break
    apply(LAYERS[name])
    matrix = np.eye(3) if LAYERS[name].get('unbalanced') else balance(LAYERS[name]['white'])
    if 'volume' in jobs:
        scene.cycles.samples = args.samples
        np.save(store / f'volume-{name}.npy', to_grid(bake(*volume)) @ matrix.T)
    if 'surfaces' in jobs:
        scene.cycles.samples = args.samples * 2
        np.save(store / f'surfaces-{name}.npy', bake(*surfaces) @ matrix.T)
    print('GI baked', name, flush=True)

grids = {name: np.maximum(np.load(store / f'volume-{name}.npy'), 0) for name in LAYERS}
# Furniture meshes are not all closed. A probe that receives almost none of any source is inside one.
reach = sum(g.sum(axis=(0, 4)) / np.median(g.sum(axis=(0, 4))) for g in grids.values())
valid = ~np.load(store / 'solid.npy') & (reach > .12)
print('GI enclosed probes', int((~valid).sum()), 'of', valid.size, flush=True)
for name, grid in grids.items():
    scales[f'volume-{name}'] = write(f'volume-{name}', to_tiles(fill_solids(grid, valid)), 99.5)
    sheets = np.maximum(np.load(store / f'surfaces-{name}.npy'), 0)
    scales[f'surfaces-{name}'] = write(f'surfaces-{name}', smooth(sheets), 99.8)
if 'reflection' in jobs:
    scene.cycles.samples = args.samples
    if set(names) - {'daylight'}:
        scales['reflection-evening'] = reflection(
            'evening', dict(LAYERS['dusk'], kitchen=1, dining=1, lounge=1, emitters=True))
    if 'daylight' in names:
        scales['reflection-daylight'] = reflection('daylight', LAYERS['daylight'])
manifest_path.write_text(json.dumps(manifest, indent=2) + '\n')
