"""Path-trace the landing film.

  blender -b --factory-startup --python scripts/house-film/film.py -- set
      Dress the exported room with the modelled switchboard and save .cache/house-film/window-light.blend
  blender -b .cache/house-film/window-light.blend --python scripts/house-film/film.py -- render portrait 0 401
      Render a range of frames. Finished files are skipped, so an interrupted run resumes.
  ... -- stills portrait            One high-sample still at every camera stop.
  ... -- check portrait [scale]     Quick small stills at every stop, for framing.
  ... -- draft portrait             Half-size pass of the whole film.
"""
import json
import sys
import time
from math import pi, radians
from pathlib import Path

import bpy
from mathutils import Matrix

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path[:0] = [str(HERE), str(ROOT / 'scripts/blender')]
import house_scene as house  # noqa: E402
import window_light  # noqa: E402
import styling  # noqa: E402
from switchboard import model  # noqa: E402

CACHE = ROOT / '.cache/house-film'
OUT = CACHE / 'out' / 'window-light'
SIZES = {'portrait': (720, 1440), 'square': (960, 960), 'landscape': (1600, 900)}
MOUNT = (-.09 + .36 * .018 / .17, 1.5, 5.35)


# ---------------------------------------------------------------- the evening

# Position is the stop index plus how far the camera has travelled to the next one.
# The sun leaves the wall as the board opens, the close-ups are in the last blue light,
# and the isolator brings up the house.
EVENING = [
    #  at   sun   sky   tint               exposure white key  lamps screen
    (0.00, 6.7, 2.15, (.61, .81, 1.0), .08, 4800, .55, 0, 0),
    (1.00, 4.8, 2.00, (.60, .80, 1.0), .32, 4700, .64, 0, 0),
    (1.55, 2.0, 1.75, (.58, .79, 1.0), .72, 4800, .8, 0, 0),
    (2.00, .55, 1.45, (.56, .75, 1.0), 1.13, 5050, 1., 0, 0),
    (2.60, .10, .95, (.52, .68, 1.0), 1.55, 5600, 1., 0, 0),
    (3.00, .00, .80, (.42, .62, 1.0), 1.55, 5700, 1., 0, 0),
    (3.70, .00, .62, (.34, .55, 1.0), 1.50, 5700, 1., 0, 0),
    (3.78, .00, .60, (.33, .54, 1.0), 1.12, 4700, .9, 1, .4),
    (4.00, .00, .55, (.30, .52, 1.0), .75, 3700, .55, 1, 1),
    (4.40, .00, .50, (.27, .49, 1.0), .42, 3300, .0, 1, 1),
    (5.00, .00, .46, (.24, .46, 1.0), .34, 3250, .0, 1, 1),
    (9.00, .00, .40, (.20, .42, 1.0), .34, 3250, .0, 1, 1),
]
SWITCH = (3.52, 3.72)  # the lever's travel


def blend(position):
    rows = EVENING
    if position <= rows[0][0]:
        return rows[0][1:]
    for a, c in zip(rows, rows[1:]):
        if position <= c[0]:
            t = (position - a[0]) / (c[0] - a[0])
            return [tuple(p + (q - p) * t for p, q in zip(x, y)) if isinstance(x, tuple) else x + (y - x) * t
                    for x, y in zip(a[1:], c[1:])]
    return rows[-1][1:]


def find_rig():
    objects = bpy.data.objects
    rig = {'kitchen': [], 'dining': [], 'lounge': [], 'sun': objects['Low sun'], 'key': objects['Board key']}
    rig['sun'].data.color = (1, .67, .42)
    rig['sun'].data.angle = radians(.48)
    for obj in objects:
        if obj.get('circuit'):
            rig[obj['circuit']].append(obj)
    for lamp in rig['lounge']:
        if lamp.name.startswith('Picture light'):
            # The fitting is modelled; its bare emitter would draw a hard bar across the glass table.
            lamp.visible_glossy = False
    rig['kitchen'].extend(house.bench_strips())
    nodes = bpy.context.scene.world.node_tree.nodes
    rig['tint'] = nodes['Evening tint'].inputs[7]
    rig['sky'] = next(n for n in nodes if n.type == 'BACKGROUND').inputs['Strength']
    return rig


def light_frame(scene, rig, position):
    sun, sky, tint, exposure, white, key, lamps, screen = blend(position)
    house.grade(scene, rig, sun=sun, sky=sky, tint=tint, kitchen=lamps, dining=lamps, lounge=lamps,
                exposure=exposure, white=white, elevation=window_light.ELEVATION - .42 * min(1, position / 2),
                azimuth=window_light.AZIMUTH)
    rig['key'].data.energy = 3.2 * key
    bpy.data.materials['Television picture'].node_tree.nodes['Emission'].inputs['Strength'].default_value = 1.25 * screen


# ---------------------------------------------------------------- dressing

def emissive_picture(name, path, strength, crop=(1, 1)):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    n.clear()
    out, add = n.new('ShaderNodeOutputMaterial'), n.new('ShaderNodeAddShader')
    glow, gloss = n.new('ShaderNodeEmission'), n.new('ShaderNodeBsdfPrincipled')
    glow.name = 'Emission'
    image, coord, fit = n.new('ShaderNodeTexImage'), n.new('ShaderNodeTexCoord'), n.new('ShaderNodeMapping')
    image.image = bpy.data.images.load(str(ROOT / path))
    # The browser's plane arrives with its picture inverted.
    fit.inputs['Scale'].default_value = (crop[0], -crop[1], 1)
    fit.inputs['Location'].default_value = ((1 - crop[0]) / 2, 1, 0)
    gloss.inputs['Base Color'].default_value = (.004, .004, .005, 1)
    gloss.inputs['Roughness'].default_value = .16
    glow.inputs['Strength'].default_value = strength
    l.new(coord.outputs['UV'], fit.inputs['Vector'])
    l.new(fit.outputs[0], image.inputs['Vector'])
    l.new(image.outputs['Color'], glow.inputs['Color'])
    l.new(glow.outputs[0], add.inputs[0])
    l.new(gloss.outputs[0], add.inputs[1])
    l.new(add.outputs[0], out.inputs['Surface'])
    return m


def dress(scene):
    """Finish the imported materials for a path tracer."""
    tv = next(o for o in scene.objects if o.type == 'MESH' and len(o.data.polygons) <= 2
              and abs(o.dimensions.x - 1.3) < .03 and abs(o.dimensions.z - .73) < .03)
    tv.data.materials.clear()
    tv.data.materials.append(emissive_picture('Television picture', 'public/images/work/perri-electrics.webp', 1, (1, .9)))
    for m in bpy.data.materials:
        bsdf = house.shader(m) if m.node_tree else None
        if not bsdf:
            continue
        name = m.name
        if name.startswith('Undyed sheer linen'):
            # Sheer cloth passes window light as a soft diffuse glow.
            bsdf.inputs['Transmission Weight'].default_value = 0
            bsdf.inputs['Roughness'].default_value = .9
        if name.startswith('Smythy display'):
            bsdf.inputs['Emission Strength'].default_value = .85
        if name.startswith('Emissive_Light'):
            bsdf.inputs['Emission Strength'].default_value = .4


def build_set():
    bpy.ops.wm.open_mainfile(filepath=str(CACHE / 'room.blend'))
    scene = house.prepare()
    rig = house.lighting(scene, beam=76)
    for circuit in ('kitchen', 'dining', 'lounge'):
        for lamp in rig[circuit]:
            lamp['circuit'] = circuit
    # A bounce card beside the opening keeps shape in the moulded faces at dusk.
    house.light('Board key', 'AREA', (1.05, 2.15, 4.35), 1, target=(0, 1.5, 5.35), color=(.92, .96, 1),
                shape='RECTANGLE', size=.9, size_y=.5)
    house.globes_pass_light()
    dress(scene)
    window_light.canopy()
    window_light.surfaces(scene)
    board = model.assemble(model.build(True), Matrix.Translation(house.at(MOUNT)) @ Matrix.Rotation(pi / 2, 4, 'Z'))
    board['root']['levers'] = json.dumps({k: v.name for k, v in board['levers'].items()})
    house.cycles(scene)
    scene.render.use_persistent_data = True
    bpy.ops.file.make_paths_absolute()
    bpy.ops.wm.save_as_mainfile(filepath=str(CACHE / 'window-light.blend'), compress=False)


def find_board():
    objects = bpy.data.objects
    levers = {k: objects[v] for k, v in json.loads(objects['Board']['levers']).items()}
    return dict(door=objects['Board door'], cover=objects['Board cover'], levers=levers)


# ---------------------------------------------------------------- rendering

def focus_distance(scene, origin, look):
    """Distance to whatever the lens actually sees on its axis."""
    graph, start = bpy.context.evaluated_depsgraph_get(), origin
    for _ in range(12):
        hit, point, _, _, obj, _ = scene.ray_cast(graph, start, look)
        if not hit:
            return 1
        if obj.original.visible_camera:
            return (point - origin).length
        start = point + look * 1e-4
    return 1


def set_frame(scene, rig, board, sample, size):
    position = sample['segment'] + sample['phase']
    light_frame(scene, rig, position)
    opening, removal = sample['board']['door'], sample['board']['cover']
    main = model.smoothstep(position, *SWITCH)
    # The door clears the opening before the inner cover is drawn off.
    model.pose(board, model.smoothstep(opening, 0, .5), model.smoothstep(removal, .52, 1), main)
    # The camera backs out past the folded door. Clear it from the lens, not from the light.
    for part in board['door'].children:
        part.visible_camera = not 4.05 < position < 4.97
    # Shallow focus only in the close work, where a real lens could not avoid it.
    close = model.smoothstep(position, 2.2, 3) * (1 - model.smoothstep(position, 4, 4.6))
    exhibit = max(0, 1 - min(abs(position - 6), abs(position - 8)) / .5)
    fstop = None
    distance = None
    eye, target = sample['position'], sample['target']
    if close > .01 or exhibit > .01:
        look = house.at([t - e for t, e in zip(target, eye)]).normalized()
        distance = focus_distance(scene, house.at(eye), look)
        fstop = 5.6 / max(close, .01) if close > .01 else 4 / max(exhibit, .01)
        fstop = min(fstop, 64)
    house.camera(scene, eye, target, sample['fov'], *size, focus=distance, fstop=fstop)


def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    if not args or args[0] == 'set':
        return build_set()
    mode, framing = args[0], args[1]
    route = json.loads((CACHE / 'route.json').read_text())
    styling.install()
    scene, rig, board = bpy.context.scene, find_rig(), find_board()
    samples = route['frames'][framing]
    size = SIZES[framing]
    stops = route['stops']
    if mode == 'check':
        scale = float(args[2]) if len(args) > 2 else .5
        house.cycles(scene, 48, .06)
        jobs = [(f'check/{framing}-{i}-{s["id"]}', s['frame']) for i, s in enumerate(stops)]
        size = tuple(round(v * scale) for v in size)
    elif mode == 'frames':
        house.cycles(scene, 96, .03)
        jobs = [(f'check/{framing}-f{f}', int(f)) for f in args[2:]]
    elif mode == 'stills':
        house.cycles(scene, 128, .02)
        jobs = [(f'stills/{framing}-{s["id"]}', s['frame']) for s in stops]
        size = tuple(round(v * 1.5) for v in size)
    elif mode == 'draft':
        house.cycles(scene, 32, .1)
        size = tuple(v // 2 for v in size)
        jobs = [(f'draft-{framing}/{f:04}', f) for f in range(len(samples))]
    else:
        house.cycles(scene, 40, .06)
        start, end = int(args[2]), int(args[3])
        jobs = [(f'{framing}/{f:04}', f) for f in range(start, min(end, len(samples)))]
    scene.render.image_settings.compression = 30
    began, done = time.time(), 0
    for name, frame in jobs:
        path = OUT / (name + '.png')
        if mode in ('render', 'draft', 'stills') and path.exists():
            continue
        path.parent.mkdir(parents=True, exist_ok=True)
        set_frame(scene, rig, board, samples[frame], size)
        scene.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)
        done += 1
        print(f'FILM {name} {(time.time() - began) / done:.1f}s avg', flush=True)


if __name__ == '__main__':
    main()
