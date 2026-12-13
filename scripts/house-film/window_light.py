"""Shadow geometry beyond the photographed window, in the room's metre coordinates."""
from math import cos, radians, sin, tan
from random import Random

import bpy

from house_scene import at

AZIMUTH = 15
ELEVATION = 3.15


def canopy():
    """A few sprays of long leaves between the low sun and the lounge.

    Only the silhouette matters. Each branch and blade is a tapered polygon, so
    Cycles' finite sun disc makes the penumbra and the studs interrupt the cast.
    """
    rng = Random(121)
    vertices, faces = [], []
    x = 9.65
    up = x * tan(radians(ELEVATION)) / cos(radians(AZIMUTH))
    back = x * tan(radians(AZIMUTH))

    def blade(z, y, angle, length, width, stem=False):
        start = len(vertices)
        dx, dy = cos(angle), sin(angle)
        profile = [(0, .5), (1, .15), (1, -.15), (0, -.5)] if stem else [
            (0, 0), (.35, .44), (.7, .35), (1, -.2), (.48, -.5)]
        for u, v in profile:
            vertices.append(at((x, y + up + dy * length * u + dx * width * v,
                                z - back + dx * length * u - dy * width * v)))
        faces.append(tuple(range(start, len(vertices))))

    def spray(z, y, a, length):
        blade(z, y, a, length, .014, True)
        for i in range(11):
            t = (i + rng.random()) / 11
            direction = a + (-1 if i % 2 else 1) * rng.uniform(.35, 1.15)
            p, q = z + cos(a) * length * t, y + sin(a) * length * t
            size = rng.uniform(.08, .2)
            blade(p, q, direction, size, .004, True)
            for _ in range(8):
                d = rng.uniform(.25, 1) * size
                blade(p + d * cos(direction), q + d * sin(direction),
                      direction + rng.uniform(-1.4, 1.4), rng.uniform(.09, .19), rng.uniform(.018, .05))

    for branch in [(6.38, .76, 2.24, 1.04), (6.5, 1.3, 2.75, .77),
                   (4.47, 1.24, .68, .73), (4.69, 2.21, -.56, .88),
                   (5.67, .48, 1.91, .84), (5.23, .49, 2.28, .71)]:
        spray(*branch)
    mesh = bpy.data.meshes.new('Garden silhouette')
    mesh.from_pydata(vertices, [], faces)
    obj = bpy.data.objects.new(mesh.name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.visible_camera = obj.visible_glossy = obj.visible_diffuse = obj.visible_transmission = False



def surfaces(scene):
    """Keep the scanned grain and liner print. Add detail below their texel size."""
    for obj in scene.objects:
        if obj.type != 'MESH' or abs(obj.matrix_world.translation.x) > .1:
            continue
        # The glTF importer gives these anonymous materials sequential names. Use
        # dimensions to identify the full wall and avoid relying on export order.
        dimensions = sorted(round(v, 3) for v in obj.dimensions)
        if dimensions not in ([.09, 2.7, 7.0], [0, 2.7, 7.0]):
            continue
        timber = dimensions[0] > 0
        material = obj.active_material
        nodes, links = material.node_tree.nodes, material.node_tree.links
        surface = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
        base = surface.inputs['Base Color']
        tex = base.links[0].from_socket
        noise = nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = 320 if timber else 145
        noise.inputs['Detail'].default_value = 5
        noise.inputs['Roughness'].default_value = .72
        links.new(nodes.new('ShaderNodeNewGeometry').outputs['Position'], noise.inputs['Vector'])
        multiply = nodes.new('ShaderNodeMixRGB')
        multiply.blend_type = 'MULTIPLY'
        multiply.inputs[0].default_value = .42 if timber else .32
        links.new(tex, multiply.inputs[1])
        links.new(noise.outputs['Fac'], multiply.inputs[2])
        links.new(multiply.outputs[0], base)
        if timber:
            normal = next(n for n in nodes if n.type == 'NORMAL_MAP')
            normal.inputs['Strength'].default_value = .48
        else:
            relief = nodes.new('ShaderNodeBump')
            relief.inputs['Distance'].default_value = .00038
            links.new(noise.outputs['Fac'], relief.inputs['Height'])
            links.new(relief.outputs['Normal'], surface.inputs['Normal'])
