"""Fit licensed source meshes to the walkthrough and build the refrigerator rig.

Place Poly Haven's 1K glTF downloads in .cache/room-reference/<asset>/<asset>.gltf.
Each glTF keeps its .bin and textures/ files beside it. See the model credits.
"""

from math import cos, pi, sin, sqrt
from pathlib import Path
import runpy
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree


ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / '.cache' / 'room-reference'
MODELS = ROOT / 'public' / 'models' / 'learning-room'
OUTPUT = MODELS / 'optimized' / 'reference'
OUTPUT.mkdir(exist_ok=True)
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def load(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(path))
    return [obj for obj in bpy.context.scene.objects if obj.type == 'MESH']


def save(name):
    bpy.ops.export_scene.gltf(
        filepath=str(OUTPUT / f'{name}.glb'), export_format='GLB',
        export_meshopt_compression_enable=True,
        export_image_format='AUTO' if name in ('potted-plant', 'coffee-table') else 'WEBP',
        export_image_quality=86, export_image_webp_fallback=False,
    )


def linen_tablecloth(obj):
    """Keep the draped mesh and UV islands, but give the yarn its own physical map scale."""
    uv = obj.data.uv_layers.active.data
    obj.data.calc_loop_triangles()
    surface_area = uv_area = 0
    for triangle in obj.data.loop_triangles:
        a, b, c = (obj.matrix_world @ obj.data.vertices[i].co for i in triangle.vertices)
        surface_area += (b - a).cross(c - a).length / 2
        u, v, w = (uv[i].uv for i in triangle.loops)
        uv_area += abs((v.x - u.x) * (w.y - u.y) - (v.y - u.y) * (w.x - u.x)) / 2
    repeat = sqrt(surface_area / uv_area) / .19
    for loop in uv:
        loop.uv *= repeat

    linen = bpy.data.materials.new('Woven flax table linen')
    linen.use_nodes = True
    nodes = linen.node_tree.nodes
    links = linen.node_tree.links
    shader = nodes.get('Principled BSDF')
    shader.inputs['Specular IOR Level'].default_value = .24
    shader.inputs['Sheen Weight'].default_value = .25
    shader.inputs['Sheen Roughness'].default_value = .86
    for filename, destination in (
        ('color.jpg', 'Base Color'), ('normal.jpg', 'Normal'), ('roughness.jpg', 'Roughness'),
    ):
        node = nodes.new('ShaderNodeTexImage')
        node.image = bpy.data.images.load(str(OUTPUT / 'linen' / filename))
        if destination != 'Base Color':
            node.image.colorspace_settings.name = 'Non-Color'
        if destination == 'Normal':
            normal = nodes.new('ShaderNodeNormalMap')
            normal.inputs['Strength'].default_value = .72
            links.new(node.outputs['Color'], normal.inputs['Color'])
            links.new(normal.outputs['Normal'], shader.inputs[destination])
        else:
            links.new(node.outputs['Color'], shader.inputs[destination])
    obj.data.materials[0] = linen


def rig_media_console(source):
    """Give the two existing handled fronts a sliding storage box each."""
    name = ('media-drawer-left', 'media-drawer-right')
    front = -.193
    vertices = [source.matrix_world @ vert.co for vert in source.data.vertices]
    batches = [[], [], []]
    for face in source.data.polygons:
        points = [vertices[i] for i in face.vertices]
        index = 0
        for side_index, side in enumerate((-1, 1), 1):
            if all(
                .265 < side * point.x < .801
                and -.222 < point.y < -.184
                and .0479 < point.z < .4158
                for point in points
            ):
                index = side_index
                break
        batches[index].append(face)
    if not all(len(faces) > 90 for faces in batches):
        raise ValueError('The reference console fronts no longer match the drawer rig')

    acrylic = source.data.materials[0]
    acrylic.name = 'Gloss warm-white acrylic drawer face'
    paint = acrylic.node_tree.nodes.get('Principled BSDF')
    paint.inputs['Base Color'].default_value = (.77,.775,.756,1)
    paint.inputs['Metallic'].default_value = 0
    paint.inputs['Roughness'].default_value = .22
    paint.inputs['Coat Weight'].default_value = .65
    paint.inputs['Coat Roughness'].default_value = .12
    case = bpy.data.materials.new('Lacquered white case and adjustable shelves')
    case.use_nodes = True
    finish = case.node_tree.nodes.get('Principled BSDF')
    finish.inputs['Base Color'].default_value = (.77,.775,.756,1)
    finish.inputs['Roughness'].default_value = .38
    grip = bpy.data.materials.new('Translucent moulded finger pulls')
    grip.use_nodes = True
    pull = grip.node_tree.nodes.get('Principled BSDF')
    pull.inputs['Base Color'].default_value = (.75,.81,.80,1)
    pull.inputs['IOR'].default_value = 1.49
    pull.inputs['Roughness'].default_value = .16
    pull.inputs['Alpha'].default_value = .58
    grip.surface_render_method = 'BLENDED'
    runner = bpy.data.materials.new('Zinc-plated drawer guides')
    runner.use_nodes = True
    metal = runner.node_tree.nodes.get('Principled BSDF')
    metal.inputs['Base Color'].default_value = (.54,.56,.56,1)
    metal.inputs['Metallic'].default_value, metal.inputs['Roughness'].default_value = .85,.42
    liner = bpy.data.materials.new('Pale matte drawer lining')
    liner.use_nodes = True
    shade = liner.node_tree.nodes.get('Principled BSDF')
    shade.inputs['Base Color'].default_value = (.71, .69, .65, 1)
    shade.inputs['Roughness'].default_value = .76
    normal_transform = source.matrix_world.to_3x3().inverted().transposed()

    def make_mesh(label, points, faces, material, parent=None):
        mesh = bpy.data.meshes.new(label)
        mesh.from_pydata(points, [], faces)
        mesh.update()
        obj = bpy.data.objects.new(label, mesh)
        bpy.context.scene.collection.objects.link(obj)
        obj.parent = parent
        mesh.materials.append(material)
        return obj

    def source_mesh(label, selected, pivot=None):
        offset = pivot.location if pivot else Vector()
        indices = {}
        points, faces, normals = [], [], []
        for face in selected:
            polygon = []
            for index in face.vertices:
                if index not in indices:
                    indices[index] = len(points)
                    points.append(vertices[index] - offset)
                polygon.append(indices[index])
            faces.append(polygon)
            for loop in face.loop_indices:
                normals.append((normal_transform @ source.data.corner_normals[loop].vector).normalized())
        result = make_mesh(label, points, faces, acrylic if pivot else case, pivot)
        if pivot:
            result.data.materials.append(grip)
        for polygon in result.data.polygons:
            polygon.use_smooth = True
            if pivot and all(abs(points[i].x-.0124) < .036 and points[i].z>.402
                             for i in polygon.vertices):
                polygon.material_index = 1
        result.data.normals_split_custom_set(normals)

    def panel_set(label, panels, materials, parent):
        points, faces = [], []
        for (x, y, z), (w, d, h), slot in panels:
            start = len(points)
            points.extend((
                (x-w/2, y-d/2, z-h/2), (x+w/2, y-d/2, z-h/2),
                (x+w/2, y+d/2, z-h/2), (x-w/2, y+d/2, z-h/2),
                (x-w/2, y-d/2, z+h/2), (x+w/2, y-d/2, z+h/2),
                (x+w/2, y+d/2, z+h/2), (x-w/2, y+d/2, z+h/2),
            ))
            faces.extend(
                tuple(start + corner for corner in face)
                for face in ((3,2,1,0), (4,5,6,7), (0,1,5,4), (3,7,6,2), (0,4,7,3), (1,2,6,5))
            )
        mesh = make_mesh(label, points, faces, materials[0], parent)
        for mat in materials[1:]:
            mesh.data.materials.append(mat)
        for poly in mesh.data.polygons:
            poly.material_index = panels[poly.index // 6][2]
        edges = mesh.modifiers.new('Finished panel edges','BEVEL')
        edges.width, edges.segments = .0012, 2
        mesh.modifiers.new('Weighted panel normals','WEIGHTED_NORMAL')

    fixed_channels = []
    def storage_box(pivot):
        panels = [
            ((0,.171,.078),(.49,.334,.013),0), ((-.239,.171,.146),(.013,.334,.128),0),
            ((.239,.171,.146),(.013,.334,.128),0), ((0,.334,.146),(.465,.013,.128),0),
        ]
        # Each bent guide has a web, lower bearing surface and rolled lip. The mating
        # case channel is stationary while the runner attached to each box slides out.
        for side in (-1,1):
            panels.extend([
                ((side*.247,.165,.091),(.002,.318,.021),1),
                ((side*.25,.165,.080),(.008,.318,.002),1),
            ])
            cx = pivot.location.x + side*.256
            fixed_channels.extend([
                ((cx,-.010,.088),(.002,.337,.021),0),
                ((cx-side*.004,-.010,.077),(.009,.337,.002),0),
                ((cx-side*.008,-.010,.079),(.002,.337,.005),0),
            ])
        panel_set('Drawer box',panels,[liner,runner],pivot)

    source_mesh('Media cabinet case', batches[0])
    # Name the drawers as viewed from the open side of the cabinet.
    for i, (side, label) in enumerate(zip((-1, 1), name), 1):
        pivot = bpy.data.objects.new(label, None)
        pivot.location = (side * .533, front, 0)
        bpy.context.scene.collection.objects.link(pivot)
        source_mesh('Handled acrylic front', batches[i], pivot)
        storage_box(pivot)
    panel_set('Fixed drawer channels',fixed_channels,[runner],None)
    bpy.data.objects.remove(source, do_unlink=True)


def fit(name, path, width=None, height=None, ceiling=False, yaw=0):
    if ARGS and name not in ARGS:
        return
    meshes = load(path)
    rotation = Matrix.Rotation(yaw, 4, 'Z')
    originals = [(obj, rotation @ obj.matrix_world) for obj in meshes]
    points = [world @ Vector(point) for obj, world in originals for point in obj.bound_box]
    low = Vector(tuple(min(point[axis] for point in points) for axis in range(3)))
    high = Vector(tuple(max(point[axis] for point in points) for axis in range(3)))
    size = high - low
    scale = width / size.x if width else height / size.z
    ratios = Vector((scale, scale, height / size.z if height else scale))
    base = (low + high) / 2
    base.z = high.z if ceiling else low.z
    transform = Matrix.Diagonal(ratios.to_4d()) @ Matrix.Translation(-base)
    for obj, world in originals:
        obj.parent = None
        obj.matrix_world = transform @ world
        if name == 'dining-table' and 'cloth' in obj.name.lower():
            linen_tablecloth(obj)
    for obj in list(bpy.context.scene.objects):
        if obj.type == 'EMPTY':
            bpy.data.objects.remove(obj, do_unlink=True)
    if name == 'media-console':
        if len(meshes) != 1:
            raise ValueError('Expected the original TV bench as one imported mesh')
        rig_media_console(meshes[0])
    print(f'{name}: {tuple(round(size[i] * ratios[i], 3) for i in range(3))}')
    save(name)


for asset, source, width, height, ceiling in (
    ('dining-table', 'dining_table', 1.48, 0.745, False),
    ('dining-chair', 'dining_chair_02', 0.465, 0.89, False),
    ('pendant', 'modern_ceiling_lamp_01', None, 0.576, True),
    ('potted-plant', 'potted_plant_02', 0.43, None, False),
):
    fit(asset, CACHE / source / f'{source}.gltf', width, height, ceiling)

fit('coffee-table', MODELS / 'polyhaven' / 'modern_coffee_table_01' / 'modern_coffee_table_01_1k.gltf',
    1.15, 0.39, yaw=pi / 2)
fit('media-console', MODELS / 'optimized' / 'real' / 'tv-byas.glb', 1.60, 0.45)
if not ARGS or 'fridge' in ARGS:
    runpy.run_path(str(Path(__file__).with_name('build_refrigerator.py')), run_name='__main__')

if not ARGS or 'room-reflections' in ARGS:
    # White-balance the photographed interior in scene-linear light. The source's
    # solid-angle-weighted RGB irradiance is 0.813, 0.703, 0.642.
    probe = bpy.data.images.load(str(OUTPUT / 'living-room.hdr'))
    probe.scale(512, 256)
    pixels = np.empty(len(probe.pixels), dtype=np.float32)
    probe.pixels.foreach_get(pixels)
    pixels.reshape(-1, 4)[:, :3] *= [0.85, 1.0, 1.14]
    probe.pixels.foreach_set(pixels)
    probe.filepath_raw = str(OUTPUT / 'daylit-interior.hdr')
    probe.file_format = 'HDR'
    probe.save()
    bpy.data.images.remove(probe)

if not ARGS or 'rug-contacts' in ARGS:
    # Project the actual stationary furniture onto its rug. Coordinates are relative
    # to the rug centre in room-layout.ts; Blender Y points toward decreasing room Z.
    points, faces = [], []
    for name, x, z in (('sofa', -.025, -.695), ('coffee-table', .04, .462)):
        for obj in load(MODELS / 'optimized' / 'house' / f'{name}.glb'):
            if name == 'coffee-table' and all('glass' in mat.name.lower() for mat in obj.data.materials):
                continue
            offset = len(points)
            shift = Vector((x, -z, 0))
            points.extend(obj.matrix_world @ vertex.co + shift for vertex in obj.data.vertices)
            faces.extend(tuple(offset + i for i in face.vertices) for face in obj.data.polygons)
    furniture = BVHTree.FromPolygons(points, faces)
    rays = []
    for i in range(96):
        radial = sqrt((i + .5) / 96)
        angle = i * pi * (3 - sqrt(5))
        rays.append(Vector((radial * cos(angle), radial * sin(angle), sqrt(1 - radial**2))))
    width, height = 160, 120
    pixels = np.ones((height, width, 4), dtype=np.float32)
    for row in range(height):
        for column in range(width):
            origin = Vector((((column + .5) / width - .5) * 3.65,
                             ((row + .5) / height - .5) * 2.7, .006))
            blocked = 0.
            for ray in rays:
                distance = furniture.ray_cast(origin, ray, .52)[3]
                if distance is not None:
                    blocked += (1 - distance / .52)
            pixels[row, column, :3] = 1 - .90 * blocked / len(rays)
    contact = bpy.data.images.new('Rug ambient occlusion', width=width, height=height, alpha=False)
    contact.colorspace_settings.name = 'Non-Color'
    contact.pixels.foreach_set(pixels.ravel())
    contact.filepath_raw = str(OUTPUT / 'finishes' / 'rug-contacts.png')
    contact.file_format = 'PNG'
    contact.save()
