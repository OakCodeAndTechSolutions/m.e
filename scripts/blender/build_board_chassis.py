"""Build the folded switchboard carrier in millimetres, viewed from the open door.

The carrier, rail and terminal insulators share this static mesh. The linked
terminal coordinates and moving switchgear live in the interactive scene.
"""
from math import cos, pi, sin, sqrt
from pathlib import Path

import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/models/learning-room/optimized/house/board-chassis.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)


def finish(name, rgb, metallic, roughness):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    shader = material.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*rgb, 1)
    shader.inputs['Metallic'].default_value = metallic
    shader.inputs['Roughness'].default_value = roughness
    return material


zinc = finish('Folded zinc plated carrier', (.46, .50, .51), .78, .43)
steel = finish('Bright zinc fasteners', (.54, .57, .58), .86, .28)
insulator = finish('Graphite terminal insulator', (.033, .036, .038), .03, .48)


def box(location, dimensions, material):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    obj = bpy.context.object
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if material:
        obj.data.materials.append(material)
    return obj


def disc(x, z, y, radius, depth, material, sides=36):
    bpy.ops.mesh.primitive_cylinder_add(vertices=sides, radius=radius, depth=depth,
        location=(x, y, z), rotation=(pi / 2, 0, 0))
    obj = bpy.context.object
    if material:
        obj.data.materials.append(material)
    return obj


def cut(obj, tool):
    bpy.context.view_layer.objects.active = obj
    modifier = obj.modifiers.new('Punch', 'BOOLEAN')
    modifier.operation = 'DIFFERENCE'
    modifier.object = tool
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    bpy.data.objects.remove(tool, do_unlink=True)


def edge(obj, radius):
    bpy.context.view_layer.objects.active = obj
    bevel = obj.modifiers.new('Tool radius', 'BEVEL')
    bevel.width, bevel.segments = radius, 2
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    normal = obj.modifiers.new('Sheet normals', 'WEIGHTED_NORMAL')
    bpy.ops.object.modifier_apply(modifier=normal.name)


def fixing(x, z, y):
    """Pressed washer and a raised screw head with an actual crossed recess."""
    edge(disc(x, z, y - .42, 4.1, .9, steel), .20)
    head = disc(x, z, y - 1.52, 2.85, 1.65, steel, 20)
    for angle in (.36, .36 + pi / 2):
        tool = box((x, y - 2.35, z), (3.18, 1.4, .70), None)
        tool.rotation_euler.y = angle
        cut(head, tool)
    edge(head, .23)


# Positive Blender Y is back into the wall. The back of the steel tub sits at 38.1 mm.
tray = box((0, 33.7, 11), (246, 1.55, 281), zinc)
for x in (-95, -47, 0, 47, 95):
    for z in (-105, 134):
        cut(tray, box((x, 33.7, z), (12, 5, 3.1), None))
# Semi-sheared knockouts. The interrupted kerfs retain the disc and its two tabs.
for x in (-74, -33, 33, 74):
    ring = disc(x, -89, 33.7, 11.35, 5, None, 48)
    cut(ring, disc(x, -89, 33.7, 10.66, 6, None, 48))
    cut(ring, box((x, 33.7, -89), (28, 8, 2.15), None))
    cut(tray, ring)
edge(tray, .45)

# Shallow pressed beads resist flexing across the free space below the devices.
# Their trapezoidal section leaves sloping shoulders and a narrow highlight.
for x in (-80, 80):
    sections = [(-27, 0.12), (-23, 1), (23, 1), (27, .12)]
    profile = [(-3.3, 0), (-1.7, 1.8), (1.7, 1.8), (3.3, 0)]
    verts = [(x + dx, 32.98 - dy * scale, -73 + dz * scale)
             for dx, scale in sections for dz, dy in profile]
    faces = [(4*i+j, 4*i+j+1, 4*i+j+5, 4*i+j+4) for i in range(3) for j in range(3)]
    mesh = bpy.data.meshes.new('Pressed stiffener')
    mesh.from_pydata(verts, [], faces)
    bead = bpy.data.objects.new('Pressed stiffener', mesh)
    bpy.context.collection.objects.link(bead)
    bead.data.materials.append(zinc)

for side in (-1, 1):
    # Folded side returns, hems and cross-rail feet touch the sheet at their bends.
    edge(box((side * 122.2, 29.25, 11), (1.55, 9.8, 281), zinc), .55)
    edge(box((side * 119.25, 24.9, 11), (6.3, 1.5, 281), zinc), .5)
    for height in (-113, 143):
        fixing(side * 110, height, 32.88)
    x = side * 117.3
    edge(box((x, 24.9, 0), (1.7, 16, 42), zinc), .5)
    edge(box((x - side * 4.6, 17.83, 0), (10.6, 1.6, 42), zinc), .5)
    edge(box((x - side * 6, 32.1, 0), (13, 1.6, 49), zinc), .5)
    fixing(x - side * 6, 20, 31.2)

# TS35/7.5. The perforated web bears on the two feet and both free lips
# face the rear clips of the breakers. The web and punched holes are one sheet.
web = box((0, 16.53, 0), (258, 1, 25), zinc)
for slot_x in range(-112, 114, 25):
    perimeter = [(slot_x + center + 2.6*cos(angle), 2.6*sin(angle))
                 for center, start in ((4.9, -pi/2), (-4.9, pi/2))
                 for angle in (start + i*pi/10 for i in range(11))]
    n = len(perimeter)
    vertices = [(x, y, z) for y in (14,19) for x,z in perimeter]
    faces = [tuple(range(n)), tuple(reversed(range(n,2*n)))]
    faces += [(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
    mesh = bpy.data.meshes.new('Obround punch')
    mesh.from_pydata(vertices, [], faces)
    punch = bpy.data.objects.new('Rail tool', mesh)
    bpy.context.collection.objects.link(punch)
    cut(web, punch)
edge(web, .2)
for side in (-1, 1):
    edge(box((0, 13.28, side*12), (258, 7.5, 1), zinc), .3)
    edge(box((0, 10.03, side*14.75), (258, 1, 5.5), zinc), .27)
    fixing(side*112, 0, 16.03)

# Moulded feet seat the brass links against the carrier. Side webs carry the
# overhanging ends. Their front lips sit below the conductor openings.
for x in (-103, -73, -45, 26, 112):
    edge(box((x, 24.5, 106.5), (11, 17, 16), insulator), .9)
    edge(box((x, 31.6, 106), (20, 2.1, 22), insulator), .65)
    for z in (101.5, 106, 110.5):
        edge(box((x, 22.7, z), (14, 13, 1.25), insulator), .32)
    edge(box((x, 15, 106), (14, 4, 7.2), insulator), .7)
# Raised pad under the bonding stud.
edge(disc(113.3, 86.8, 32.1, 5.3, 2.25, zinc), .55)

# Collapse static parts by finish and bake the real-world metre scale into vertices.
ao_width, ao_height = 140, 152
for material in (zinc, steel, insulator):
    parts = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.active_material == material]
    bpy.ops.object.select_all(action='DESELECT')
    for obj in parts:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    obj = bpy.context.object
    obj.data.transform(Matrix.Scale(.001, 4) @ obj.matrix_world)
    obj.matrix_world = Matrix.Identity(4)
    obj.name = material.name
    for poly in obj.data.polygons:
        poly.material_index = 0
    obj.data.materials.clear()
    obj.data.materials.append(material)
    if material == zinc:
        # Continuous sheet grain across the back and independent UVs on the returns.
        uv = obj.data.uv_layers.active or obj.data.uv_layers.new(name='Sheet UV')
        grain_name = uv.name
        obj.data.uv_layers.new(name='Carrier visibility')
        uv = obj.data.uv_layers[grain_name]
        ao_uv = obj.data.uv_layers['Carrier visibility']
        for poly in obj.data.polygons:
            normal = poly.normal
            axes = (0, 2) if abs(normal.y) >= max(abs(normal.x), abs(normal.z)) else (
                (1, 2) if abs(normal.x) >= abs(normal.z) else (0, 1))
            for loop in poly.loop_indices:
                at = obj.data.vertices[obj.data.loops[loop].vertex_index].co
                uv.data[loop].uv = (at[axes[0]] / .22, at[axes[1]] / .22)
                # The other folded surfaces share an unoccluded border texel.
                ao_uv.data[loop].uv = ((at.x / .28 + .5, (at.z + .14) / .304)
                    if at.y > .0324 and normal.y < -.95 else (.5 / ao_width, .5 / ao_height))
        obj.data.uv_layers.active = uv

nodes = zinc.node_tree.nodes
image = nodes.new('ShaderNodeTexImage')
image.image = bpy.data.images.load(str(ROOT / 'public/models/learning-room/optimized/reference/brushed-steel/grain.jpg'))
# A desaturated photographic metal grain keeps the sheet distinct from painted steel.
zinc.node_tree.links.new(image.outputs['Color'], nodes.get('Principled BSDF').inputs['Base Color'])

# Bake the fixed rail, terminal feet and populated DIN row against the rear sheet.
# This relief remains visible on a handset with screen-space occlusion disabled.
proxies = [box((0, -.011, 0), (.233, .04, .093), None),
           box((-.089, .013, .111), (.051, .009, .008), None),
           box((.032, .013, .111), (.172, .009, .008), None)]
vertices, faces = [], []
bpy.context.view_layer.update()
for part in bpy.context.scene.objects:
    offset = len(vertices)
    vertices.extend(part.matrix_world @ v.co for v in part.data.vertices)
    faces.extend(tuple(offset + i for i in face.vertices) for face in part.data.polygons)
surface = BVHTree.FromPolygons(vertices, faces)
for proxy in proxies:
    bpy.data.objects.remove(proxy, do_unlink=True)

rays = []
for i in range(48):
    r = sqrt((i + .5) / 48)
    azimuth = i * pi * (3 - sqrt(5))
    rays.append(Vector((r*cos(azimuth), -sqrt(1 - r*r), r*sin(azimuth))))
pixels = []
for row in range(ao_height):
    for col in range(ao_width):
        origin = Vector((((col + .5) / ao_width - .5) * .28, .0325,
                         (row + .5) / ao_height * .304 - .14))
        blocked = 0
        if 0 < row < ao_height-1 and 0 < col < ao_width-1:
            for direction in rays:
                distance = surface.ray_cast(origin, direction, .075)[3]
                if distance is not None:
                    blocked += 1 - distance / .075
        value = 1 - .92 * blocked / len(rays)
        pixels.extend((value, value, value, 1))
contact = bpy.data.images.new('Carrier contact', ao_width, ao_height, alpha=False)
contact.colorspace_settings.name = 'Non-Color'
contact.pixels.foreach_set(pixels)
contact.pack()
uv_node = nodes.new('ShaderNodeUVMap')
uv_node.uv_map = 'Carrier visibility'
ao = nodes.new('ShaderNodeTexImage')
ao.image = contact
zinc.node_tree.links.new(uv_node.outputs['UV'], ao.inputs['Vector'])
settings = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
settings.interface.new_socket(name='Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
output = nodes.new('ShaderNodeGroup')
output.node_tree = settings
zinc.node_tree.links.new(ao.outputs['Color'], output.inputs['Occlusion'])

bpy.ops.export_scene.gltf(filepath=str(OUT), export_format='GLB',
    export_meshopt_compression_enable=True, export_texcoords=True)
