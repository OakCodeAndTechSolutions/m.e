"""Matched clay and wireframe views for the house case study.

blender -b .cache/house-film/window-light.blend --python scripts/house-film/structure.py
"""
import json
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import film  # noqa: E402


def render(scene, style):
    scene.render.filepath = str(film.ROOT / f'public/images/work/house-{style}.webp')
    bpy.ops.render.render(write_still=True)


def main():
    film.styling.install()
    route = json.loads((film.CACHE / 'route.json').read_text())
    index = next(s['frame'] for s in route['stops'] if s['id'] == 'open-board')
    scene = bpy.context.scene
    film.house.cycles(scene, 48, .045)
    film.set_frame(scene, film.find_rig(), film.find_board(),
                   route['frames']['landscape'][index], (1920, 1080))
    scene.view_settings.exposure += 1.65
    scene.render.image_settings.file_format = 'WEBP'
    scene.render.image_settings.quality = 93

    clay = bpy.data.materials.new('Architectural clay')
    clay.use_nodes = True
    nodes = clay.node_tree.nodes
    bsdf = nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (.58, .56, .53, 1)
    bsdf.inputs['Roughness'].default_value = .75
    bpy.context.view_layer.material_override = clay
    render(scene, 'clay')

    wire = nodes.new('ShaderNodeWireframe')
    wire.use_pixel_size = True
    wire.inputs['Size'].default_value = .55
    mix = nodes.new('ShaderNodeMixRGB')
    mix.inputs[1].default_value = (.75, .74, .70, 1)
    mix.inputs[2].default_value = (.005, .006, .008, 1)
    clay.node_tree.links.new(wire.outputs['Fac'], mix.inputs[0])
    clay.node_tree.links.new(mix.outputs[0], bsdf.inputs['Base Color'])
    clay.node_tree.links.new(mix.outputs[0], bsdf.inputs['Emission Color'])
    bsdf.inputs['Emission Strength'].default_value = .04
    render(scene, 'mesh')


if __name__ == '__main__':
    main()
