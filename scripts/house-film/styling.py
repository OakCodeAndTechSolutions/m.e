"""The small kitchen and dining items, in the room's coordinates.

Run in Blender to rebuild the walkthrough asset from Poly Haven's 1K glTF
downloads under .cache/room-reference. The same GLB fits older film sets.
"""
from math import cos, pi, radians, sin
from pathlib import Path

import bpy
from mathutils import Euler, Matrix, Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / '.cache/room-reference'
OUTPUT = ROOT / 'public/models/learning-room/optimized/house/tableware.glb'
CUP = 'Iron blue stoneware'


def install():
    # A fresh walkthrough export already has the objects in place.
    if not any(m.name.startswith(CUP) for m in bpy.data.materials):
        bpy.ops.import_scene.gltf(filepath=str(OUTPUT))


def scan(name):
    bpy.ops.import_scene.gltf(filepath=str(SOURCE / name / f'{name}.gltf'))
    obj, = bpy.context.selected_objects
    for node in obj.active_material.node_tree.nodes:
        if node.type == 'TEX_IMAGE':
            edge = 384 if node.image.colorspace_settings.name == 'sRGB' else 192
            node.image.scale(edge, edge)
    return obj


def kitchen():
    # Stand the board on its narrow end with the back edge touching the tile.
    board = scan('wooden_cutting_board')
    upright = Matrix(((0, -1, 0), (0, 0, -1), (1, 0, 0)))
    board.data.transform((Matrix.Rotation(radians(-12), 3, 'X') @ upright).to_4x4())
    board.location = (3.47, -.018 - max(v.co.y for v in board.data.vertices),
                      .93 - min(v.co.z for v in board.data.vertices))

    bowl = scan('wooden_bowl_02')
    bowl.data.transform(Matrix.Diagonal((2.20, 2.20, 1.52, 1.0)))
    bowl.location = (3.22, -2.18, .93 - min(v.co.z for v in bowl.data.vertices))
    fruit = scan('lemon')
    supports = []

    def support(obj):
        points = [obj.matrix_world @ v.co for v in obj.data.vertices]
        supports.append(BVHTree.FromPolygons(points, [p.vertices[:] for p in obj.data.polygons]))

    bpy.context.view_layer.update()
    support(bowl)
    # Set each fruit down on the actual scanned bowl or the fruit below it.
    # Reuse one lemon mesh with different stem angles and sizes.
    for i, (x, y, tilt, yaw, scale) in enumerate((
        (0, 0, 49, 65, .92), (78, 4, 38, 120, 1.04), (27, 75, 121, 220, .96),
        (-60, 52, 67, 81, 1.05), (-62, -51, 104, 141, .94), (27, -74, 96, 186, 1),
        (50, 39, 122, 29, .95), (-28, 28, 77, 110, 1.06), (6, -42, 70, 194, 1),
    )):
        piece = fruit if i == 0 else bpy.data.objects.new(f'Lemon {i}', fruit.data)
        if i:
            bpy.context.scene.collection.objects.link(piece)
        rotation = Euler((radians(tilt), 0, radians(yaw))).to_matrix() * scale
        centre = bowl.location + Vector((x / 1000, y / 1000, 0))
        bottom = [centre + rotation @ v.co for v in fruit.data.vertices if (rotation @ v.normal).z < 0]
        lift = max(hit.z - p.z for p in bottom for bvh in supports
                   if (hit := bvh.ray_cast((p.x, p.y, 1.4), (0, 0, -1))[0]) is not None)
        centre.z += lift
        piece.matrix_world = Matrix.Translation(centre) @ rotation.to_4x4()
        support(piece)


def coffee():
    """Turn the cup, foot, saucer, espresso and meniscus from millimetre profiles."""
    points, faces, slots = [], [], []

    def rings(rows, material):
        for i, row in enumerate(rows):
            start = len(points)
            points.extend(row)
            if not i:
                continue
            for j in range(len(row)):
                a, b = start + j, start + (j + 1) % len(row)
                faces.append((a - len(row), b - len(row), b, a))
                slots.append(material)

    def turn(profile, material=0):
        angles = [j * pi / 32 for j in range(64)]
        rings(([(r * cos(a), r * sin(a), h) for a in angles] for r, h in profile), material)

    turn([(0, 3), (30, 3), (31, .5), (32, 0), (35, 0), (36, 3), (47, 4),
          (69, 11), (73, 14), (73, 16), (72, 17), (69, 16), (48, 9), (32, 7),
          (29, 6), (0, 6)])
    turn([(0, 9), (21, 9), (22, 6), (26, 6), (27, 11), (34, 16), (40, 24), (44, 35),
          (47, 56), (48, 69), (47.5, 71), (46, 72), (44.5, 71), (44, 69),
          (42, 48), (39, 34), (35, 25), (28, 18), (19, 15), (0, 15)])
    turn([(41, 60.2), (38, 60), (0, 60)], 1)
    turn([(44, 61.8), (42.5, 60.5), (41, 60.2)], 2)
    # Rounded strap handle, let into the cup at both ends.
    angles = [i * pi / 8 for i in range(16)]
    rings(([(42 + (25 + 4 * cos(a)) * cos(t) + 3 * sin(t), 6 * sin(a), 44 + (17 + 4 * cos(a)) * sin(t))
            for a in angles] for t in (pi * (i / 24 - .54) for i in range(27))), 0)
    mesh = bpy.data.meshes.new('Espresso and saucer')
    mesh.from_pydata([(x / 1000, y / 1000, z / 1000) for x, y, z in points], [], faces)
    mesh.validate()
    mesh.update()
    for name, colour, roughness in ((CUP, (.065, .117, .121), .22),
                                    ('Espresso', (.042, .012, .004), .105),
                                    ('Crema', (.35, .128, .031), .44)):
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        finish = mat.node_tree.nodes['Principled BSDF']
        finish.inputs['Base Color'].default_value = (*colour, 1)
        finish.inputs['Roughness'].default_value = roughness
        mesh.materials.append(mat)
    for face, slot in zip(mesh.polygons, slots):
        face.material_index = slot
        face.use_smooth = True
    obj = bpy.data.objects.new('Coffee on the oak table', mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = (6.758, -2.576, .745)
    obj.rotation_euler.z = radians(-82)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    kitchen()
    coffee()
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format='GLB',
                              export_meshopt_compression_enable=True,
                              export_image_format='WEBP', export_image_quality=85)
