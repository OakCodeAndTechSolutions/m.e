"""The walkthrough room as a Cycles set: light, camera and render settings.

Positions are written in the browser's room metres (x right, y up, z towards the
lounge) and converted once by `at`, so a camera pose or fixture can be compared
directly with room-layout.ts and house-scroll-route.ts.
"""
from math import atan, cos, pi, radians, sin, tan
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[2]
MODELS = ROOT / 'public/models/learning-room/optimized'
WARM = 3000


def at(p):
    x, y, z = p
    return Vector((x, -z, y))


def descendants(obj):
    yield obj
    for child in obj.children:
        yield from descendants(child)


def remove(objects):
    for obj in list(objects):
        bpy.data.objects.remove(obj, do_unlink=True)


def shader(material, kind='BSDF_PRINCIPLED'):
    return next((n for n in material.node_tree.nodes if n.type == kind), None)


def kelvin_light(data, kelvin):
    data.use_nodes = True
    nodes, links = data.node_tree.nodes, data.node_tree.links
    emission = next(n for n in nodes if n.type == 'EMISSION')
    body = nodes.new('ShaderNodeBlackbody')
    body.inputs[0].default_value = kelvin
    links.new(body.outputs[0], emission.inputs['Color'])


def light(name, kind, position, energy, target=None, kelvin=None, color=None, **settings):
    data = bpy.data.lights.new(name, kind)
    data.energy = energy
    if color:
        data.color = color
    for key, value in settings.items():
        setattr(data, key, value)
    if kelvin:
        kelvin_light(data, kelvin)
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = at(position)
    if target is not None:
        obj.rotation_euler = (at(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()
    return obj


def prepare(board=False):
    """Remove the browser's lights, backdrop and hit geometry from the imported export."""
    scene = bpy.context.scene
    remove(o for o in scene.objects if o.type in {'LIGHT', 'CAMERA'})
    for obj in list(scene.objects):
        if obj.type != 'MESH':
            continue
        size = max(obj.dimensions)
        if size > 12:  # projected garden dome
            remove([obj])
    for material in bpy.data.materials:
        # The browser once lifted its ceiling with a faint glow in place of bounced light.
        bsdf = shader(material) if material.node_tree else None
        if bsdf and 0 < bsdf.inputs['Emission Strength'].default_value < .1:
            bsdf.inputs['Emission Strength'].default_value = 0
    glaze(scene)
    if not board:
        # The film fits its own modelled switchboard into the same wall opening.
        for name in ('switchboard-connections', 'switchboard-inner-cover', 'switchboard-door-hinge'):
            hit = bpy.data.objects.get(name)
            if hit:
                parent = hit.parent
                while parent and parent.parent and abs(parent.matrix_world.translation.x) < 0.2 and \
                        abs(parent.matrix_world.translation.z - 1.5) < 0.01 and \
                        abs(parent.parent.matrix_world.translation.z - 1.5) < 0.01:
                    parent = parent.parent
                remove(list(descendants(parent or hit)))
    return scene


def glaze(scene):
    """Clear sheet glass: the browser draws only its reflection."""
    glass = bpy.data.materials.new('Clear float glazing')
    glass.use_nodes = True
    n, l = glass.node_tree.nodes, glass.node_tree.links
    n.clear()
    out, mix = n.new('ShaderNodeOutputMaterial'), n.new('ShaderNodeMixShader')
    through, mirror = n.new('ShaderNodeBsdfTransparent'), n.new('ShaderNodeBsdfGlossy')
    through.inputs['Color'].default_value = (.93, .95, .94, 1)
    mirror.inputs['Roughness'].default_value = 0
    fresnel = n.new('ShaderNodeFresnel')
    # The node inverts its index on back faces. Give the far side of a slab the
    # reciprocal so a closed sheet does not turn into a total internal reflector.
    side, geometry = n.new('ShaderNodeMix'), n.new('ShaderNodeNewGeometry')
    side.inputs['A'].default_value, side.inputs['B'].default_value = 1.5, 1 / 1.5
    l.new(geometry.outputs['Backfacing'], side.inputs['Factor'])
    l.new(side.outputs['Result'], fresnel.inputs['IOR'])
    l.new(fresnel.outputs[0], mix.inputs[0])
    l.new(through.outputs[0], mix.inputs[1])
    l.new(mirror.outputs[0], mix.inputs[2])
    l.new(mix.outputs[0], out.inputs['Surface'])
    # The browser's reflection-only sheets export as colourless metal.
    for material in list(bpy.data.materials):
        bsdf = shader(material) if material.node_tree else None
        if bsdf and not bsdf.inputs['Metallic'].is_linked and not bsdf.inputs['Roughness'].is_linked \
                and bsdf.inputs['Metallic'].default_value > .99 and bsdf.inputs['Roughness'].default_value < .06 \
                and min(bsdf.inputs['Base Color'].default_value[:3]) > .99:
            material.user_remap(glass)


def world(scene):
    """Garden photograph under an adjustable evening sky. Returns the two strength sockets."""
    w = bpy.data.worlds.new('Garden at sunset')
    scene.world = w
    w.use_nodes = True
    n, l = w.node_tree.nodes, w.node_tree.links
    n.clear()
    out = n.new('ShaderNodeOutputWorld')
    background = n.new('ShaderNodeBackground')
    coord = n.new('ShaderNodeTexCoord')
    mapping = n.new('ShaderNodeMapping')
    mapping.inputs['Rotation'].default_value = (0, 0, radians(-14.3 - 90))
    env = n.new('ShaderNodeTexEnvironment')
    env.image = bpy.data.images.load(str(MODELS / 'house/garden-sphere.webp'))
    tint = n.new('ShaderNodeMix')
    tint.data_type, tint.blend_type = 'RGBA', 'MULTIPLY'
    tint.inputs['Factor'].default_value = 1
    tint.name = 'Evening tint'
    l.new(coord.outputs['Generated'], mapping.inputs['Vector'])
    l.new(mapping.outputs['Vector'], env.inputs['Vector'])
    l.new(env.outputs['Color'], tint.inputs[6])
    l.new(tint.outputs[2], background.inputs['Color'])
    l.new(background.outputs[0], out.inputs['Surface'])
    return tint.inputs[7], background.inputs['Strength']


def bench_strips():
    """Light cast by the two slim LED diffusers in KitchenRun."""
    for start, end in ((.28, 1.53), (2.13, 4.53)):
        x = (start + end) / 2
        lamp = light('Bench strip', 'AREA', (x, 1.451, .28), 0, target=(x, .93, .16),
                     shape='RECTANGLE', size=end - start - .063, size_y=.013, kelvin=3000)
        lamp['watts'] = (end - start) * 3.6
        yield lamp


def lighting(scene, beam=98):
    """Every emitter the visitor can see, in watts. `grade` changes the hour."""
    rig = {'kitchen': [], 'dining': [], 'lounge': []}
    rig['tint'], rig['sky'] = world(scene)
    rig['sun'] = light('Low sun', 'SUN', (14, 3, 3), 1, color=(1, .50, .22), angle=radians(.6))
    portal = light('Window portal', 'AREA', (8.36, 1.53, 3.4), 1, target=(0, 1.53, 3.4),
                   shape='RECTANGLE', size=4.16, size_y=1.62)
    portal.data.cycles.is_portal = True
    for x, z, group in ((2, 1.5, 'kitchen'), (4.4, 1.5, 'kitchen'), (2, 5.5, 'lounge'), (4.4, 5.5, 'lounge')):
        rig[group].append(light('Downlight', 'SPOT', (x, 2.685, z), 1, target=(x, 0, z), kelvin=WARM,
                                spot_size=radians(beam), spot_blend=.75, shadow_soft_size=.038))
    for x, y, z, group in ((2.23, 1.94, 2.15, 'kitchen'), (3.11, 1.94, 2.15, 'kitchen'), (6.85, 1.80, 2.6, 'dining')):
        rig[group].append(light('Pendant', 'POINT', (x, y, z), 1, kelvin=2850, shadow_soft_size=.075))
    for x in (1.38, 4.62):
        rig['lounge'].append(light('Picture light', 'AREA', (x, 2.14, 6.80), .16, target=(x, 1.6, 6.99),
                                   kelvin=2900, shape='RECTANGLE', size=.36, size_y=.02))
    rig['kitchen'].append(light('Hood', 'AREA', (1.83, 1.50, .28), .3, target=(1.83, .9, .3), kelvin=3300,
                                shape='RECTANGLE', size=.40, size_y=.10))
    return rig


WATTS = {'Downlight': 62, 'Pendant': 30, 'Picture light': 4.5, 'Hood': 7}


def grade(scene, rig, sun=0., sky=1., tint=(1, 1, 1), kitchen=0., dining=0., lounge=0., exposure=0.,
          azimuth=4., elevation=4., white=6500):
    rig['sun'].data.energy = sun
    a, e = radians(azimuth), radians(elevation)
    direction = Vector((-cos(e) * cos(a), -cos(e) * sin(a), -sin(e)))  # travelling into the room
    rig['sun'].rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    rig['tint'].default_value = (*tint, 1)
    rig['sky'].default_value = sky
    for group, level in (('kitchen', kitchen), ('dining', dining), ('lounge', lounge)):
        for lamp in rig[group]:
            watts = lamp['watts'] if 'watts' in lamp else WATTS[lamp.name.split('.')[0]]
            lamp.data.energy = watts * level
    for m in bpy.data.materials:
        if m.name.startswith('Blown white opal glass'):
            s = shader(m)
            s.inputs['Emission Color'].default_value = (1, .49, .17, 1)
            level = dining if m.name.endswith('.002') else kitchen
            s.inputs['Emission Strength'].default_value = 4.8 * level
    scene.view_settings.exposure = exposure
    scene.view_settings.use_white_balance = True
    scene.view_settings.white_balance_temperature = white
    scene.view_settings.white_balance_tint = -5


def globes_pass_light():
    """The point lamps sit inside the opal globes; their shells must not shadow them."""
    for obj in bpy.context.scene.objects:
        if obj.type == 'MESH' and any(m and m.name.startswith('Blown white opal') for m in obj.data.materials):
            obj.visible_shadow = False


def camera(scene, position, target, fov, width, height, focus=None, fstop=None):
    """`fov` is three.js's vertical field of view."""
    cam = scene.camera
    if cam is None:
        cam = bpy.data.objects.new('Film camera', bpy.data.cameras.new('Film camera'))
        scene.collection.objects.link(cam)
        scene.camera = cam
    cam.location = at(position)
    cam.rotation_euler = (at(target) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    lens = cam.data
    lens.sensor_fit = 'VERTICAL'
    lens.sensor_height = 24
    lens.lens = 12 / tan(radians(fov) / 2)
    lens.clip_start, lens.clip_end = .01, 100
    lens.dof.use_dof = fstop is not None
    if fstop is not None:
        lens.dof.focus_distance = focus
        lens.dof.aperture_fstop = fstop
        lens.dof.aperture_blades = 9
    scene.render.resolution_x, scene.render.resolution_y = width, height
    scene.render.resolution_percentage = 100
    return cam


def cycles(scene, samples=96, threshold=.02):
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'OPTIX'
    prefs.get_devices()
    for device in prefs.devices:
        device.use = device.type == 'OPTIX'
    scene.render.engine = 'CYCLES'
    c = scene.cycles
    c.device = 'GPU'
    c.samples = samples
    c.use_adaptive_sampling, c.adaptive_threshold = True, threshold
    c.use_denoising, c.denoiser = True, 'OPENIMAGEDENOISE'
    c.denoising_use_gpu = True
    c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    c.use_light_tree = True
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces = 8, 5, 4
    c.transmission_bounces, c.transparent_max_bounces = 8, 12
    c.sample_clamp_indirect = 6
    c.caustics_reflective = c.caustics_refractive = False
    c.blur_glossy = .6
    scene.render.use_persistent_data = True
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.render.image_settings.file_format = 'PNG'
