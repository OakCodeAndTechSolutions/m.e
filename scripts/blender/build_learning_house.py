"""Build the original learning-house meshes with Blender's background Python API."""

import argparse
from math import asin, copysign, cos, exp, pi, sin, sqrt
import json
from pathlib import Path
from random import Random
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree


ROOT = Path(__file__).resolve().parents[2]
MODELS = ROOT / 'public/models/learning-room/optimized'
OUTPUT = MODELS / 'house'
SOURCE = ROOT / '.cache/learning-house/learning-house.blend'
DIN_PROFILE = json.loads((ROOT / 'components/effects/switchboard/din-profile.json').read_text())
OUTPUT.mkdir(parents=True, exist_ok=True)
SOURCE.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'


def linear(hex_color):
    srgb = [int(hex_color[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return (*[v / 12.92 if v < .04045 else ((v + .055) / 1.055) ** 2.4 for v in srgb], 1)


def material(name, color, roughness=.55, metal=0, texture=None, normal=None, normal_strength=.45,
             roughness_map=None):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = linear(color)
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = mat.diffuse_color
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Metallic'].default_value = metal
    for path, is_normal in ((texture, False), (normal, True)):
        if not path:
            continue
        node = mat.node_tree.nodes.new('ShaderNodeTexImage')
        node.image = path if isinstance(path, bpy.types.Image) else bpy.data.images.load(
            str(MODELS / path), check_existing=True)
        if is_normal:
            node.image.colorspace_settings.name = 'Non-Color'
            bump = mat.node_tree.nodes.new('ShaderNodeNormalMap')
            bump.inputs['Strength'].default_value = normal_strength
            mat.node_tree.links.new(node.outputs['Color'], bump.inputs['Color'])
            mat.node_tree.links.new(bump.outputs['Normal'], shader.inputs['Normal'])
        else:
            mat.node_tree.links.new(node.outputs['Color'], shader.inputs['Base Color'])
    if roughness_map:
        node = mat.node_tree.nodes.new('ShaderNodeTexImage')
        node.image = bpy.data.images.load(str(MODELS / roughness_map), check_existing=True)
        node.image.colorspace_settings.name = 'Non-Color'
        mat.node_tree.links.new(node.outputs['Color'], shader.inputs['Roughness'])
    return mat


WOOD = 'polyhaven/textures/oak-veneer/oak_veneer_01_'
OAK = material('Satin quarter-cut oak', 'b48a61', .48, texture=WOOD + 'diff_1k.jpg',
               normal=WOOD + 'nor_gl_1k.jpg', normal_strength=.24)
FLOOR_PATH = 'polyhaven/textures/oak-floor/'
STONE = material('Honed warm stone', 'd5c6b0', .54, texture='ambientcg/marble-015/color.jpg',
                 normal='ambientcg/marble-015/normal.jpg', normal_strength=.14)
OLIVE = material('Matte olive laminate', '656c54', .73)


def scaled_texture(path, size):
    original = bpy.data.images.load(str(MODELS / path), check_existing=True)
    copy = original.copy()
    copy.scale(size, size)
    copy.pack()
    return copy


FABRIC_PATH = 'polyhaven/textures/herringbone/'
FLAX_WOOL = material('Oatmeal basketweave upholstery', 'c2baaa', .89,
                     texture='reference/finishes/flax-wool.jpg', normal='reference/finishes/flax-wool-normal.jpg',
                     normal_strength=.40, roughness_map='reference/finishes/flax-wool-rough.jpg')
wool_shader = FLAX_WOOL.node_tree.nodes.get('Principled BSDF')
wool_shader.inputs['Specular IOR Level'].default_value = .24
wool_shader.inputs['Sheen Weight'].default_value = .32
wool_shader.inputs['Sheen Tint'].default_value = (.52, .49, .43, 1)
wool_shader.inputs['Sheen Roughness'].default_value = .89
OAT = material('Undyed oat linen', 'dbd8cd', .89, texture='reference/finishes/oat-linen.jpg',
               normal='reference/linen/normal.jpg', normal_strength=.55,
               roughness_map='reference/linen/roughness.jpg')
PETROL = material('Petrol woven wool', '51778d', .91,
                  texture='reference/finishes/petrol-herringbone.jpg',
                  normal=FABRIC_PATH + 'normal.jpg', normal_strength=.62,
                  roughness_map=FABRIC_PATH + 'roughness.jpg')
SEAM = material('Folded oatmeal cover seam', 'bab2a3', .91)
NATURAL_OAK = material('Natural oiled oak', 'a98f6f', .47,
                       texture='reference/finishes/natural-oak.jpg', normal=WOOD + 'nor_gl_1k.jpg',
                       normal_strength=.14, roughness_map='reference/finishes/oiled-veneer.jpg')
WALNUT = material('Oiled American walnut', '614b3d', .41,
                  texture='reference/finishes/oiled-walnut.jpg', normal='reference/finishes/walnut-normal.jpg',
                  normal_strength=.16, roughness_map='reference/finishes/walnut-rough.jpg')
FUMED_OAK = material('Fumed quarter-cut oak', '7a5e4d', .41,
                     texture='reference/finishes/fumed-oak.jpg', normal=WOOD + 'nor_gl_1k.jpg',
                     normal_strength=.18, roughness_map='reference/finishes/oiled-veneer.jpg')
BARK = material('Grey-brown gum bark', '877c6e', .84)
CERAMIC = material('Glazed ivory ceramic', 'e7ddc6', .27)
BRASS = material('Satin antique brass', 'bc975f', .39, .73)
BLACK = material('Charcoal fittings', '252728', .49, .17)
WHITE = material('Warm white powder coat', 'eae9e3', .39, .13)
SEAL = material('Light grey moulding', 'babbb4', .66)
SOIL = material('Potting mix', '473a2f', .97)
LEAF = [material('Gum leaf ' + str(i), c, .61) for i, c in enumerate(('728875', '52695d', '899b7e'))]
DEVICE_PC = material('Cool grey moulded polyamide', 'dedfdd', .47)
DEVICE_SEAM = material('Moulded recess interior', '919995', .57)
TERMINAL_STEEL = material('Zinc plated combination head screw', 'aeb4b9', .43, .79)
RECESS_STEEL = material('Steel inside the drive recess', '666e72', .52, .67)
TUNNEL = material('Dark terminal tunnel liner', '303438', .67)
CLAMP = material('Tinned terminal cage', 'a7aeb1', .38, .77)
DIN_TAB = material('Yellow DIN locking latch', 'd4bc34', .55)
GRIP_GREEN = material('Green moulded grip', '17713f', .46)
GRIP_RED = material('Red isolator grip', 'ba322b', .53)


def xyz(at):
    """Accept scene X/up/depth and write Blender X/Y/up."""
    return (at[0], -at[2], at[1])


def finish(obj, name, mat):
    obj.name = name
    obj.data.materials.append(mat)
    return obj


def bevel(obj, radius, segments=3):
    mod = obj.modifiers.new('Soft manufactured edges', 'BEVEL')
    mod.width = radius
    mod.segments = segments
    mod.harden_normals = True
    for p in obj.data.polygons:
        p.use_smooth = True
    normals = obj.modifiers.new('Weighted corner normals', 'WEIGHTED_NORMAL')
    normals.keep_sharp = True


def box(name, at, dims, mat, radius=.004, grain='height', segments=3):
    bpy.ops.mesh.primitive_cube_add(size=1, location=xyz(at))
    obj = finish(bpy.context.object, name, mat)
    obj.scale = (dims[0], dims[2], dims[1])
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    uv = obj.data.uv_layers.active.data
    # Map grain along the component, with different offsets on adjacent boards.
    for poly in obj.data.polygons:
        axis = max(range(3), key=lambda i: abs(poly.normal[i]))
        axes = [i for i in range(3) if i != axis]
        along = (0 if grain == 'width' else 2)
        if along not in axes:
            along = max(axes, key=lambda i: obj.dimensions[i])
        across = next(i for i in axes if i != along)
        for idx in poly.loop_indices:
            co = obj.data.vertices[obj.data.loops[idx].vertex_index].co
            if mat == FLAX_WOOL:
                uv[idx].uv = (co[across] / .28, co[along] / .28)
            else:
                uv[idx].uv = (co[across] / .52 + at[0] * .71, co[along] / 1.16 + at[2] * .19)
    bevel(obj, radius, segments)
    return obj


def rod(name, a, b, r, mat, r_end=None, sides=12):
    a, b = Vector(xyz(a)), Vector(xyz(b))
    diff = b - a
    bpy.ops.mesh.primitive_cone_add(
        vertices=sides, radius1=r, radius2=r if r_end is None else r_end,
        depth=diff.length, location=(a + b) / 2,
    )
    obj = finish(bpy.context.object, name, mat)
    obj.rotation_euler = diff.to_track_quat('Z', 'Y').to_euler()
    for p in obj.data.polygons:
        p.use_smooth = len(p.vertices) == 4
    return obj


def profile(name, at, rings, mat, sides=48, sx=1, sz=1):
    """Lathe a cross section in metres. A small inner radius avoids degenerate faces."""
    verts = [xyz((at[0] + r * cos(i * 2 * pi / sides) * sx, at[1] + y,
                  at[2] + r * sin(i * 2 * pi / sides) * sz))
             for y, r in rings for i in range(sides)]
    faces = [(j * sides + i, (j + 1) * sides + i, (j + 1) * sides + (i + 1) % sides,
              j * sides + (i + 1) % sides) for j in range(len(rings) - 1) for i in range(sides)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    uv = mesh.uv_layers.new().data
    for p in mesh.polygons:
        p.use_smooth = True
        for idx in p.loop_indices:
            vertex = mesh.loops[idx].vertex_index
            x, y, z = mesh.vertices[vertex].co
            if mat in (OAK, FUMED_OAK) and abs(p.normal.z) < .65:
                side = vertex % sides
                if side == 0 and p.index % sides == sides - 1:
                    side = sides
                uv[idx].uv = (side / sides, z / .95 + at[0] * .71)
            else:
                uv[idx].uv = (y / .52 + .5, x / 1.16 + .5)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return finish(obj, name, mat)


def island():
    wood = material('Natural quarter-cut oak', '9f917c', .44,
                    texture='reference/finishes/natural-oak.jpg', normal=WOOD + 'nor_gl_1k.jpg',
                    normal_strength=.20, roughness_map='reference/finishes/oiled-veneer.jpg')
    stone = material('Pale veined stone', 'd5d5ce', .47,
                     texture='ambientcg/marble-019/color.jpg', normal='ambientcg/marble-019/normal.jpg',
                     normal_strength=.10, roughness_map='ambientcg/marble-019/roughness.jpg')
    shadow = material('Oak shadow joint', '443b32', .68)
    lacquer = material('Grey-green satin lacquer', '788275', .46)
    lining = material('Warm grey drawer lining', 'b6b2a8', .6)
    channel = material('Rolled powder-coated drawer channel', 'aaa9a1', .43, .28)
    pull = material('Satin nickel pulls', 'c3c6c1', .36, .91)

    def island_section(name, width, depth, radius, zc, low, high, mat, edge=.002):
        # Wide radius on the two living-room corners; the working face meets the drawer bank.
        contour = []
        for sx, sz, angle in ((1,1,0),(-1,1,pi/2),(-1,-1,pi),(1,-1,3*pi/2)):
            r = radius if sz > 0 else radius * .31
            cx, cz = sx*(width/2-r), zc+sz*(depth/2-r)
            for j in range(17):
                t=angle + (pi/2)*j/16
                contour.append((cx+r*cos(t),cz+r*sin(t)))
        if name.startswith('Continuous'):
            # Broad veneered panels meet on hairline joints. The grain follows the bent ply
            # returns; ridges all around the perimeter made the case read as a timber fence.
            profile, distance = [], 0.
            for i,(x,z) in enumerate(contour):
                nx,nz = contour[(i+1) % len(contour)]
                dx,dz = nx-x,nz-z
                length = (dx*dx+dz*dz)**.5
                open_face = abs(z-(zc-depth/2)) < 1e-6 and abs(nz-(zc-depth/2)) < 1e-6
                cuts = [0.]
                if not open_face:
                    first = int((distance-.0075)//.445)
                    last = int((distance+length-.0075)//.445)
                    for panel in range(first,last+2):
                        for offset in (-.0017,0,.0017):
                            local = .0075+panel*.445+offset-distance
                            if 0 < local < length:
                                cuts.append(local/length)
                for t in sorted(cuts):
                    at_opening = abs(z+t*dz-(zc-depth/2)) < 1e-6
                    seam = abs(((distance+t*length+.215) % .445) - .2225)
                    inset = 0 if at_opening else .0012 * max(0,1-seam/.0017)
                    profile.append((x+t*dx-inset*dz/length, z+t*dz+inset*dx/length))
                distance += length
            contour = profile
        n=len(contour)
        verts=[xyz((x,y,z)) for y in (low,high) for x,z in contour]
        faces=[tuple(range(n)),tuple(reversed(range(n,2*n)))]
        length=[0]
        for i in range(n):
            j=(i+1)%n
            # The straight working face is open behind the sliding drawer boxes.
            if not (name.startswith('Continuous') and abs(contour[i][1]-(zc-depth/2)) < 1e-6
                    and abs(contour[j][1]-(zc-depth/2)) < 1e-6):
                faces.append((i,i+n,j+n,j))
            length.append(length[-1]+((contour[i][0]-contour[j][0])**2+(contour[i][1]-contour[j][1])**2)**.5)
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(verts,[],faces)
        mesh.update()
        uv=mesh.uv_layers.new().data
        for face in mesh.polygons:
            for li in face.loop_indices:
                v=mesh.loops[li].vertex_index
                i=v%n
                x,z=contour[i]
                y=low if v<n else high
                if mat==stone or face.index<2:
                    # Planar top mapping, wrapping the same vein down the slab edge.
                    offset=high-y if face.index>=2 else 0
                    normal=face.normal
                    uv[li].uv=((x+offset*normal.x+1.2)/2.45,(z-offset*normal.y+.95)/2.45)
                else:
                    wrap = i == 0 and any(v % n == n-1 for v in face.vertices)
                    along = length[-1] if wrap else length[i]
                    uv[li].uv=(along/1.16,y/1.18)
        obj=bpy.data.objects.new(name,mesh)
        scene.collection.objects.link(obj)
        finish(obj,name,mat)
        bevel(obj,edge,3)
        return obj

    island_section('Inset veneered kickboard',1.955,.673,.254,-.005,0,.088,wood)
    island_section('Continuous curved veneer casing',2.085,.785,.306,-.001,.087,.897,wood)
    island_section('Rebate below stone',2.074,.775,.301,-.001,.897,.906,shadow)
    island_section('Honed slab with pencil-round edge',2.133,.857,.331,-.012,.906,.930,stone,.0025)
    # A three-millimetre reveal separates the drawer fronts. Extruded rails sit under their top lips.
    for x in (-.934,.934):
        box('Working face stile',(x,.49,-.385),(.065,.806,.018),wood,.0015)
    for x in (-.902,-.301,.301,.902):
        box('Island cabinet partition',(x,.49,-.045),(.016,.805,.65),lining,.001)
    for column,x in enumerate((-.602,0,.602)):
        for row,(y0,y1) in enumerate(((.093,.469),(.472,.704),(.707,.889))):
            bottom, top = y0+.019, y1-.048
            parts = [
                box('Drawer face', (x,(y0+y1)/2,-.401), (.599,y1-y0,.017),lacquer,.0018),
                box('Folded edge pull', (x,y1-.010,-.419),(.152,.018,.021),pull,.0025),
                box('Pull lip', (x,y1-.004,-.432),(.152,.005,.013),pull,.0018),
                box('Drawer bottom',(x,bottom,-.126),(.552,.012,.526),lining,.001),
                box('Drawer back',(x,(bottom+top)/2,.13),(.552,top-bottom,.012),lining,.002),
            ]
            for side in (-1,1):
                # Full-extension, double-walled runners underneath the back of the opening.
                box('Fixed runner', (x+side*.281,bottom-.002,-.113),(.017,.012,.535),channel,.0018)
                parts.append(box('Moving runner', (x+side*.281,bottom+.006,-.122),
                                 (.014,.014,.518),pull,.002))
                parts.append(box('Folded side return',(x+side*.278,top-.004,-.129),
                                 (.014,.008,.522),channel,.003))
                parts.append(box('Drawer side',(x+side*.281,(bottom+top)/2,-.127),
                                 (.011,top-bottom,.53),channel,.002))
            for part in parts:
                part['mechanism'] = f'island-drawer-{column}-{row}'

def furniture_mesh(name, vertices, faces, mat, uvs=None):
    """Vertices are specified across/up/depth, and grain coordinates in physical metres."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([xyz(point) for point in vertices], [], faces)
    mesh.update()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    uv = mesh.uv_layers.new().data
    for face in mesh.polygons:
        for li in face.loop_indices:
            vid = mesh.loops[li].vertex_index
            x, h, z = vertices[vid]
            if uvs:
                coord = uvs[vid]
            elif abs(face.normal.x) > .8:
                coord = (h / .52 + .2, z / 1.16 + .5)
            elif abs(face.normal.z) < .55:
                coord = (h / .52 + .4, x / 1.16 + .5)
            else:
                coord = (z / .52 + .6, x / 1.16 + .5)
            uv[li].uv = coord
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    return finish(obj, name, mat)


def closed_rings(count, layers):
    sides = [(j*count+i, j*count+(i+1)%count, (j+1)*count+(i+1)%count, (j+1)*count+i)
             for j in range(layers-1) for i in range(count)]
    return [tuple(reversed(range(count))), *sides, tuple(range((layers-1)*count, layers*count))]


def rounded_path(points, subdivisions=6, closed=False):
    """Interpolate measured section centres. Open contours retain the exact endpoints."""
    samples = []
    def point(i):
        return Vector(points[i % len(points)] if closed else points[max(0, min(i,len(points)-1))])
    for i in range(len(points) if closed else len(points)-1):
        a,b,c,d = [point(i+j) for j in (-1,0,1,2)]
        for j in range(subdivisions):
            t = j/subdivisions
            samples.append(tuple(.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)))
    if not closed:
        samples.append(points[-1])
    return samples


def turned_member(name, stations, mat, seed=0):
    """Sweep round/oval sections along a bent chair member, with the grain following its length."""
    path = rounded_path([p[:3] for p in stations],6)
    radii = rounded_path([p[3:] for p in stations],6)
    vertices, uv = [], []
    travel = 0
    sides = 12
    for i,point in enumerate(path):
        centre = Vector(point)
        tangent = (Vector(path[min(i+1,len(path)-1)]) - Vector(path[max(i-1,0)])).normalized()
        if i:
            across = (previous-tangent*previous.dot(tangent)).normalized()
        else:
            guide = Vector((0,1,0)) if abs(tangent.y) < .90 else Vector((0,0,1))
            across = tangent.cross(guide).normalized()
        normal = tangent.cross(across).normalized()
        previous = across
        if i:
            travel += (centre - Vector(path[i-1])).length
        for j in range(sides):
            a = 2*pi*j/sides
            vertices.append(centre + across*(radii[i][0]*cos(a)) + normal*(radii[i][1]*sin(a)))
            uv.append((radii[i][0]*(2+cos(a))/.43+seed, travel/1.10+seed*.31))
    obj = furniture_mesh(name,vertices,closed_rings(sides,len(path)),mat,uv)
    for f in obj.data.polygons:
        f.use_smooth = len(f.vertices) == 4
    return obj


def dining():
    """Ethnicraft Bok 140 silhouette, fitted to the existing tablet support height."""
    # The top projects a slim lip over a recessed bevel. A narrow shadow line separates the apron.
    def rectangle(hw,hd):
        return [(-hw,-hd),(hw,-hd),(hw,hd),(-hw,hd)]
    top = [(x,h,z) for h,w,d in ((.720,.681,.381),(.737,.70,.40),(.745,.70,.40))
           for x,z in rectangle(w,d)]
    bevel(furniture_mesh('Undercut solid oak tabletop',top,closed_rings(4,3),NATURAL_OAK),.0018,3)
    for sx in (-1,1):
        for sz in (-1,1):
            # The outside arris stays plumb; only the inside two faces taper toward the foot.
            rings = []
            uv = []
            for h,w,d,outer_x,outer_z in ((.001,.027,.028,.682,.382),(.42,.038,.038,.685,.385),
                                          (.651,.045,.045,.686,.386),(.720,.046,.046,.686,.386)):
                for x,z in ((0,0),(w,0),(w,d),(0,d)):
                    rings.append((sx*(outer_x-x),h,sz*(outer_z-z)))
                    uv.append(((x+z)/.5+.33*sx+.54*sz,h/1.16+.22*sz))
            leg = furniture_mesh('Tapered Bok corner leg',rings,closed_rings(4,4),NATURAL_OAK,uv)
            bevel(leg,.0045,4)
    for end in (False,True):
        length, offset = (.344,.661) if end else (.644,.361)
        for side in (-1,1):
            # A concave transition at each rail end flows into the thicker leg top.
            profile = [(-length,.719),(length,.719),(length,.645),(length-.015,.655),
                       (length-.037,.666),(length-.059,.671),(-length+.059,.671),
                       (-length+.037,.666),(-length+.015,.655),(-length,.645)]
            pts = [((side*offset+t,h,s) if end else (s,h,side*offset+t))
                   for t in (-.011,.011) for s,h in profile]
            rail = furniture_mesh('Housed oak end rail' if end else 'Scalloped long apron',
                                  pts,closed_rings(len(profile),2),NATURAL_OAK)
            bevel(rail,.003,3)

    flax = material('Washed natural flax runner','b8aea1',.9,
                    texture='reference/finishes/washed-flax.jpg',normal='reference/linen/normal.jpg',
                    normal_strength=.4,roughness_map='reference/linen/roughness.jpg')
    yarn = material('Folded natural linen selvedge','afa597',.89,normal='reference/linen/normal.jpg',
                    normal_strength=.4)
    # Each warp follows the rounded tabletop and hangs freely beyond its edge. The
    # two drops have unequal lengths and retain the same woven selvedge around the fold.
    us = [0,.012,.020,.030,.047,.056]+[i/30 for i in range(2,29)]+[.944,.953,.97,.98,.988,1]
    stations = ([-(1+v) for v in (.16,.13,.09,.06,.035,.017,.006)] +
                [i/16 for i in range(-16,17)] +
                [1+v for v in (.006,.017,.035,.06,.09,.13,.16)])
    points = []
    for station in stations:
        magnitude = abs(station)
        side = -1 if station<0 else 1
        for u in us:
            x = .255+(u-.5)*.41+.009*station
            edge = .400
            ripple = .52*sin(u*4*pi+.7*side)+.31*sin(u*7*pi+side)
            # A pressed crease relaxes in the fall. One lower corner pulls forward
            # independently, so the runner drapes with the weight of woven flax.
            across = (u - (.24 if side>0 else .68) - .07*station)/.095
            fold = exp(-across*across) - .50*exp(-((across-1.4)/1.2)**2)
            if magnitude<=1:
                z = station*edge*.975
                h = .748+.0012*ripple+.001*cos(station*9+u*3)
                h += .006*max(0,(magnitude-.3)/.7)**1.3 * (fold+.13)
            else:
                fall = magnitude-1
                bend = min(1,fall/.026)*pi/2
                loose = max(0,fall-.026)/.134
                z = side*(edge*.975+.019*sin(bend)+.001*loose+(.001+.014*loose)*ripple
                          + (.006+.022*loose)*fold*sin(bend))
                h = .747-.014*(1-cos(bend))-max(0,fall-.026)*(1.17 if side>0 else 1.03)
                h += .009*loose*sin(3*pi*u+side)+.006*(1-sin(bend))*(fold+.13)
            points.append(xyz((x,h,z)))
    faces=[]
    stride=len(us)
    for j in range(len(stations)-1):
        for i in range(stride-1):
            a = j*stride+i
            faces.append((a,a+1,a+stride+1,a+stride))
    mesh=bpy.data.meshes.new('Warp along cloth drop')
    mesh.from_pydata(points,[],faces)
    mesh.update()
    uv=mesh.uv_layers.new().data
    for face in mesh.polygons:
        col=face.index%(stride-1)
        centre=(us[col]+us[col+1])/2
        face.material_index=int(min(centre,1-centre)<.02 and min(centre,1-centre)>.012
                                or .047<min(centre,1-centre)<.056)
        face.use_smooth=True
        for li in face.loop_indices:
            j,i=divmod(mesh.loops[li].vertex_index,stride)
            station=stations[j]
            along=min(1,abs(station))*.4+max(0,abs(station)-1)
            uv[li].uv=(us[i]*.41/.19,copysign(along,station)/.19)
    runner=bpy.data.objects.new('Draped flax runner',mesh)
    scene.collection.objects.link(runner)
    finish(runner,runner.name,flax)
    mesh.materials.append(yarn)
    thickness=runner.modifiers.new('Woven thickness','SOLIDIFY')
    thickness.thickness=.0012
    thickness.offset=0


def chair():
    """Steam-bent horseshoe rail, single forked back splat and envelope-woven CH24 seat."""
    oak = NATURAL_OAK
    paper = material('Twisted natural paper cord','b59d73',.88,
                     texture='reference/finishes/paper-cord-color.jpg',
                     normal='reference/finishes/paper-cord-normal.png',normal_strength=.78)
    for side in (-1,1):
        front = [(side*x,h,z,r,r) for x,h,z,r in (
            (.239,.002,.252,.0115),(.231,.23,.225,.015),(.222,.421,.200,.0178),
            (.222,.447,.200,.0178),(.222,.455,.200,.014),(.222,.458,.200,.009))]
        rear = [(side*x,h,z,r,r*.96) for x,h,z,r in (
            (.226,.002,-.236,.0118),(.216,.235,-.204,.0148),(.208,.430,-.174,.020),
            (.212,.508,-.171,.0205),(.228,.573,-.152,.0188),(.247,.648,-.113,.0168),
            (.254,.714,-.070,.0155))]
        turned_member('Turned front stile',front,oak,side*.4)
        turned_member('Carved curving rear stile',rear,oak,side*.66)
        side_rail = [(side*x,h,z,r,thick) for x,h,z,r,thick in (
            (.219,.270,-.205,.011,.020),(.222,.270,-.12,.0105,.021),
            (.226,.269,.12,.0105,.020),(.23,.270,.222,.011,.019))]
        turned_member('Oval side stretcher',side_rail,oak,side*.23)
    for z,y,spread in ((.226,.303,.23),(-.207,.208,.22)):
        turned_member('Round cross stretcher',[(-spread,y,z,.009,.010),(0,y-.002,z,.011,.012),
                                              (spread,y,z,.009,.010)],oak,.4*z)
    # The broad curved back rail thins towards both of its open, softly domed arm tips.
    half = [(0,.749,-.241,.016,.019),(.104,.746,-.224,.0158,.0187),
            (.189,.738,-.180,.0155,.018),(.248,.72,-.094,.0158,.017),
            (.262,.708,-.010,.016,.016),(.259,.695,.076,.014,.015),
            (.251,.686,.137,.012,.013),(.249,.685,.144,.008,.009),
            (.249,.685,.148,.002,.003)]
    crest = [(-x,h,z,rx,ry) for x,h,z,rx,ry in reversed(half[1:])] + half
    turned_member('Continuous steam-bent oak crest and arms',crest,oak,.39)
    outline = [(-.028,.439),(-.030,.514),(-.037,.591),(-.057,.682),(-.076,.742),
               (-.053,.743),(-.033,.665),(-.012,.571),(-.006,.552),(0,.547),
               (.006,.552),(.012,.571),(.033,.665),(.053,.743),(.076,.742),
               (.057,.682),(.037,.591),(.030,.514),(.028,.439)]
    back = [(x,h,-.180-.064*((h-.439)/.304)+.011*(x/.076)**2+t)
            for t in (-.010,.010) for x,h in outline]
    back_uv = [(x/.46+.53,h/1.12) for x,h,z in back]
    splat = furniture_mesh('Single Y-shaped laminated back splat',back,closed_rings(len(outline),2),oak,back_uv)
    bevel(splat,.004,4)
    # Paper cord wraps the actual round seat rails. The front corners and the short
    # section under the back splat expose the rail, as in the maker's back photograph.
    for z,span in ((.210,.220),(-.200,.210)):
        turned_member('Oak seat rail', [(-span,.435,z,.011,.012),(span,.435,z,.011,.012)],oak,z)
    for sx in (-1,1):
        turned_member('Oak seat rail', [(sx*.207,.435,-.200,.011,.012),
                                       (sx*.221,.435,.210,.011,.012)],oak,sx)
    # Individual raised strands give both a broken edge silhouette and a directional
    # reflection. Every strand and its turn-under share a single draw call.
    wrap = [(-.002,-.023),(.009,-.016),(.011,-.008),(.006,-.001),(.002,0)]
    vertices, faces, uvs = [], [], []
    for side in range(4):
        cords = 117 if side<2 else 113
        longitudinal = .205 if side<2 else .215
        for i in range(cords):
            start = len(vertices)
            middle = (2*(i+.5)/cords-1)*.968
            peak = max(abs(middle),.008)
            # The mitres cross by half a cord, the short underside return faces inward.
            stations = [(1+r/longitudinal,h) for r,h in wrap]
            if side==1 and abs(middle)<.134:
                stations = [(.967,-.011),(.967,-.005),(.968,0)]
            stations += [(1+(peak-1)*j/3,0) for j in range(1,4)]
            for j,(v,drop) in enumerate(stations):
                around = min(1,max(0,(v-1)*longitudinal/.010))
                for du,lift in ((-1,0),(-.41,.00159),(.41,.00159),(1,0)):
                    u = middle + du*.958/cords
                    px,pz = ((u,v),(u,-v),(-v,u),(v,u))[side]
                    x = px*(.212+.009*pz)
                    z = pz*.205+.005
                    h = .428+.020*min(1,max(abs(px),abs(pz)))**1.7 + drop
                    h += lift*(1-around)
                    if side<2: z += lift*around*(1 if side==0 else -1)
                    else: x += lift*around*(-1 if side==2 else 1)
                    vertices.append((x,h,z))
                    uvs.append(((i+du*.48)/8,v*longitudinal/.043 - drop/.043 + .16*side))
                if j:
                    for k in range(3):
                        a = start+(j-1)*4+k
                        faces.append((a,a+1,a+5,a+4))
    seat = furniture_mesh('Individually wound paper cord seat',vertices,faces,paper,uvs)
    for face in seat.data.polygons:
        face.use_smooth = True


def hardwood_floor():
    """Lay 180 mm engineered boards across the room, running toward the glazing."""
    rng = Random(41)
    width, length, board = 7.0, 8.4, .180
    floor = material('Natural matt European oak', 'b39a7e', .64,
                     texture=FLOOR_PATH + 'hardwax-color.jpg',
                     normal=FLOOR_PATH + 'normal.jpg', normal_strength=.13,
                     roughness_map=FLOOR_PATH + 'hardwax-roughness.jpg')
    finish_bsdf = floor.node_tree.nodes.get('Principled BSDF')
    finish_bsdf.inputs['IOR'].default_value = 1.43
    finish_bsdf.inputs['Specular IOR Level'].default_value = .26
    # Joint positions in the nine lanes of the source scan (bottom-up texture V).
    joints = (.128, .301, .633, .083, .309, .138, .866, .097, .604)
    points, faces, uvs = [], [], []
    x = 0
    while x < width:
        far_x = min(width, x + board)
        z = 0
        while z < length:
            far_z = min(length, z + rng.uniform(.46 if z == 0 else 1.48, 2.19))
            if length - far_z < .18:
                far_z = length
            lane = rng.randrange(9)
            # Follow a continuous piece of the scan across its wrap, avoiding the photographed end joint.
            u0, u1 = (lane + .035) / 9, (lane + .965) / 9
            span = min(.96, (far_z - z) / 2.22)
            v0 = joints[lane] + .014 + rng.random() * (.97 - span)
            v1 = v0 + span
            if rng.choice((True, False)):
                u0, u1, v0, v1 = u1, u0, v1, v0
            rings = []
            for inset, height in ((0, -.00015), (.00045, 0)):
                ring = []
                for px, pz, u, v in ((x + inset, z + inset, u0, v0), (x + inset, far_z - inset, u0, v1),
                                      (far_x - inset, far_z - inset, u1, v1), (far_x - inset, z + inset, u1, v0)):
                    ring.append(len(points))
                    points.append(xyz((pz, height, width - px)))
                    uvs.append((u, v))
                rings.append(ring)
            lo, hi = rings
            faces.append(tuple(hi))
            for i in range(4):
                j = (i + 1) % 4
                faces.append((lo[i], lo[j], hi[j], hi[i]))
            z = far_z
        x = far_x
    mesh = bpy.data.meshes.new('End-matched floorboards')
    mesh.from_pydata(points, [], faces)
    mesh.update()
    uv = mesh.uv_layers.new().data
    for loop in mesh.loops:
        uv[loop.index].uv = uvs[loop.vertex_index]
    obj = bpy.data.objects.new(mesh.name, mesh)
    scene.collection.objects.link(obj)
    finish(obj, mesh.name, floor)


def cushion(name, at, dims, mat, phase, rotation=(0, 0, 0), seam_mat=SEAM, wrinkles=1,
            uv_tile=.033, compression=0):
    """Crowned loose cushion with a pinched seam and slight, irregular compression."""
    steps = 48
    rings = ((.015, -.40), (.54, -.48), (.80, -.47), (.93, -.41), (.985, -.29),
             (1, -.15), (.985, 0), (1, .16), (.98, .31), (.91, .41),
             (.76, .47), (.49, .49), (.23, .50), (.015, .50))
    w, h, depth = dims
    verts = []
    for scale, height in rings:
        for i in range(steps):
            a = 2 * pi * i / steps
            s, c = sin(a), cos(a)
            wrinkle = wrinkles * (sin(a * 7 + phase) + .32 * sin(a * 13 - phase))
            outline = scale * (1 + .013 * wrinkle * scale ** 4)
            x = w * .5 * outline * copysign(abs(c) ** .30, c)
            z = depth * .5 * outline * copysign(abs(s) ** .32, s)
            y = h * (height + scale ** 2 * (.024 * wrinkle + .06 * cos(a + phase)))
            # Soften the loose foam where it carries weight. The underside and perimeter keep
            # their shape, and the dip is offset slightly towards the back of each seat pad.
            pad_x = (x / (w * .5) - .13 * cos(phase)) / .85
            pad_z = (z / (depth * .5) + .19) / .96
            centre = max(0, 1 - pad_x ** 2 - pad_z ** 2)
            y -= compression * centre ** 2 * max(0, height * 2)
            verts.append(xyz((x, y, z)))
    faces = [tuple(reversed(range(steps)))]
    for j in range(len(rings) - 1):
        for i in range(steps):
            a, b = j * steps + i, j * steps + (i + 1) % steps
            faces.append((a, b, b + steps, a + steps))
    faces.append(tuple(range(len(verts) - steps, len(verts))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    uv = mesh.uv_layers.new()
    for face in mesh.polygons:
        face.use_smooth = True
        face_axis = max(range(3), key=lambda axis: abs(face.normal[axis]))
        axes = [axis for axis in range(3) if axis != face_axis]
        for index in face.loop_indices:
            vertex = mesh.vertices[mesh.loops[index].vertex_index].co
            uv.data[index].uv = tuple(vertex[axis] / uv_tile + phase for axis in axes)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = xyz(at)
    obj.rotation_euler = rotation
    finish(obj, name, mat)

    curve = bpy.data.curves.new(name + ' welt', 'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = .0015
    curve.bevel_resolution = 0
    spline = curve.splines.new('POLY')
    spline.points.add(steps - 1)
    for point, (x, y, z) in zip(spline.points, verts[6 * steps:7 * steps]):
        point.co = (x * 1.01, y * 1.01, z, 1)
    spline.use_cyclic_u = True
    welt = bpy.data.objects.new(curve.name, curve)
    bpy.context.collection.objects.link(welt)
    welt.location = obj.location
    welt.rotation_euler = rotation
    finish(welt, curve.name, seam_mat)


def upholstered_module(name, at, dims, kind, phase, side=1, mat=FLAX_WOOL):
    """Cut two crowned faces with a pinched perimeter, as on a removable envelope cover.

    Local u/v follow the face of the cutting pattern. n runs through the foam.
    A 420 mm repeat preserves the open plain weave visible across the front boxing.
    """
    width, length, thickness = dims
    seat = kind == 'seat'
    arm = kind == 'arm'

    def surface(u, v, n):
        # Bias the top and bottom panels separately. The front seam sits below the
        # crown on the Marenco seats, while both panels of a back cover are equal.
        plane = (abs(u)**6 + abs(v)**6) ** (1 / 6)
        exponent = 2.75 if seat else (2.8 if arm else 3.6)
        scale = (plane**exponent + abs(n)**exponent) ** (-1 / exponent)
        u, v, n = u * scale, v * scale, n * scale
        x = width * u / 2
        y = length * v / 2
        depth = thickness * n / 2
        edge = abs(u)
        tip = min(1, ((edge * abs(v)) / .788)**6) * exp(-5*abs(n))
        side_wave = sin(phase + copysign(1.1, u))
        if seat:
            # The front edge forms a low, long knife seam. Above it is a much deeper
            # crown; the bottom panel rolls sharply back into the suspension deck.
            depth += .036 * abs(n)
            depth += .021 * (1 - abs(n)) * max(0, v)**2
            depth -= .017 * max(0, n)**2 * exp(-((u - .10 * side_wave)/.61)**2 - ((v + .15)/.54)**2)
            depth += .004 * u * sin(phase) - .012 * max(0, -v)
            corner_ease = .045 if at[0] * u > .1 else .033
            x += copysign(corner_ease * tip + .009 * edge**4 * exp(-5*abs(n)), u)
            y += copysign(.017 * tip, v)
            # Two converging gusset folds draw the cover inward at each front corner.
            # Each trough has a raised lip alongside it. Fade out toward the centre of
            # the seating surface where the photographed cloth is under tension.
            front = max(0, v)**3 * exp(-(n/.62)**4)
            for start, slope, breadth, amount in ((.852, -.075, .036, .028), (.914, .066, .035, .018)):
                line = start + slope*n + .018*side_wave - .04 * (1-v)
                cross = (edge - line) / breadth
                fold = amount * (.45*exp(-((cross-1.3)/1.16)**2) - exp(-cross*cross))
                y += fold * front
                depth += fold * front * n * .65
            # Short shallow puckers run perpendicular to the hem on the front boxing.
            y += .0036 * sin(43*u + side_wave + 1.3*n) * front * (1-abs(n)) * edge
            return (at[0] + x, at[1] + depth, at[2] + y)
        # In elevation the sofa has three nearly level back shoulders. Only the
        # little unfilled corners of the two cloth panels stand above that line.
        crest = max(0, v)
        x += copysign((.034 if arm else .042) * tip * crest + .013 * edge**4, u)
        y += .062 * tip * crest
        y += (.022 if arm else .015) * edge**5 * crest
        y += .004 * side_wave * u * crest
        # Back shoulder folds converge on the ears, pressed together at module joins.
        for shift, slope, breadth, amplitude in ((.81,.29,.050,.027),(.91,.17,.046,.018)):
            cross = (edge - shift - slope*(v-.79) - .031*side_wave)/breadth
            fold = amplitude * (.43*exp(-((cross-1.2)/1.2)**2) - exp(-cross*cross))
            depth += copysign(1, n) * fold * crest**3 * min(1,abs(n)*5)
            y += fold * crest**4 * min(1,abs(n)*4)
        if arm:
            # Vertical, lightly bowed side panel, turning in under the chassis.
            y += .050 * (1-u) / 2 * max(0,v+.28)
            y -= .017 * (1-u*u) * crest
            return (at[0] + side*(depth + .010*v + .012*(1-v*v)), at[1] + y, at[2] + x)
        return (at[0] + x, at[1] + y, at[2] + depth - .035*v)

    divisions = (48, 26, 16) if seat else (38, 30, 12)
    points, faces, coordinates, uv_faces = [], [], {}, []

    def vertex(index):
        if index not in coordinates:
            coordinates[index] = len(points)
            local = [2 * i / count - 1 for i, count in zip(index, divisions)]
            points.append(xyz(surface(*local)))
        return coordinates[index]

    for axis, (a, b) in enumerate(((1, 2), (0, 2), (0, 1))):
        for end in (0, divisions[axis]):
            for row in range(divisions[a]):
                for col in range(divisions[b]):
                    quad, uv = [], []
                    for da, db in ((0, 0), (1, 0), (1, 1), (0, 1)):
                        index = [0, 0, 0]
                        index[axis], index[a], index[b] = end, row + da, col + db
                        quad.append(vertex(tuple(index)))
                        uv.append(((row + da) / divisions[a] * dims[a] / .42 + phase,
                                   (col + db) / divisions[b] * dims[b] / .42))
                    faces.append(quad)
                    uv_faces.append(uv)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    mesh.update()
    uv_map = mesh.uv_layers.new(name='Tailored panels').data
    for face, uvs in zip(mesh.polygons, uv_faces):
        face.use_smooth = True
        for loop, uv in zip(face.loop_indices, uvs):
            uv_map[loop].uv = uv
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    finish(obj, name, mat)

    # A folded seam finishes each independently upholstered module.
    rim = bpy.data.curves.new(name + ' folded seam', 'CURVE')
    rim.dimensions = '3D'
    rim.bevel_depth = .00125
    rim.bevel_resolution = 1
    corners = ((-1, -1), (1, -1), (1, 1), (-1, 1))
    pts = []
    for i, (x0, y0) in enumerate(corners):
        x1, y1 = corners[(i + 1) % 4]
        for step in range(40):
            t = step / 40
            pts.append(xyz(surface(x0 + (x1 - x0)*t, y0 + (y1 - y0)*t, 0)))
    spline = rim.splines.new('POLY')
    spline.points.add(len(pts)-1)
    for pt, coord in zip(spline.points, pts):
        pt.co = (*coord, 1)
    spline.use_cyclic_u = True
    welt = bpy.data.objects.new(rim.name, rim)
    scene.collection.objects.link(welt)
    finish(welt, rim.name, SEAM)


def sofa():
    """Envelopes and seat heights based on Arflex's 255 cm three-seat Marenco."""
    base = material('Black lacquered sofa chassis', '302c2c', .41, .42)
    # The upholstered base turns inward around the arm noses. A rectangular deck
    # exposes bright square corners below the cloth when viewed from the side.
    rim = round_rect(2.38,.821,.15)
    levels = ((.047,.977),(.051,.989),(.061,.998),(.078,1),(.089,.996),(.098,.986))
    deck = furniture_mesh('Upholstered suspension deck',[(x*s,h,z*s) for h,s in levels for x,z in rim],
                          closed_rings(len(rim),len(levels)),FLAX_WOOL)
    for face in deck.data.polygons:
        face.use_smooth = len(face.vertices)==4
    box('Lacquered underside', (0, .051, -.009), (2.25, .040, .695), base, .015)
    for x in (-1.08, 0, 1.08):
        for z in (-.32, .34):
            rod('Low black metal foot', (x, .008, z), (x, .059, z), .034, base, sides=20)
            rod('Nylon floor glide', (x, 0, z), (x, .009, z), .030, BLACK, sides=20)
    for i, x in enumerate((-.67, 0, .67)):
        phase = (1.75, .15, 4.53)[i]
        upholstered_module('Crowned seat envelope', (x, .217, .087),
                           (.710, .765, .351), 'seat', phase)
        upholstered_module('Full-height back envelope', (x, .358, -.307),
                           (.683, .653, .279), 'back', phase + .7)
    for side in (-1, 1):
        upholstered_module('Rising rounded arm envelope', (side * 1.111, .295, -.004),
                           (.875, .480, .302), 'arm', 2.1 * side, side)


def coffee():
    """Noguchi IN-50 plan and pivoting base, with a 19 mm edge-polished float glass plate."""
    glass = material('Clear polished float glass','f5faf8',.055)
    glass_shader = glass.node_tree.nodes.get('Principled BSDF')
    glass_shader.inputs['IOR'].default_value = 1.52
    glass_shader.inputs['Alpha'].default_value = .049
    glass_shader.inputs['Coat Weight'].default_value = .72
    glass_shader.inputs['Coat Roughness'].default_value = .055
    glass.surface_render_method = 'BLENDED'
    edge = material('Polished float-glass edge','365750',.09,.19)
    edge_shader = edge.node_tree.nodes.get('Principled BSDF')
    edge_shader.inputs['Alpha'].default_value = .89
    edge_shader.inputs['Coat Weight'].default_value = .65
    edge.surface_render_method = 'BLENDED'
    # Trace the plan view of the manufacturer's slab. The long edge is nearly straight
    # with a single forward lobe on the left; smoothing a triangle loses this asymmetry.
    rim = rounded_path([(-.625,-.117),(-.625,-.254),(-.586,-.355),(-.491,-.424),
                        (-.323,-.455),(-.090,-.444),(.251,-.379),(.487,-.292),
                        (.588,-.223),(.628,-.134),(.626,-.056),(.594,.001),
                        (.469,.076),(.294,.178),(.070,.313),(-.108,.419),
                        (-.256,.457),(-.396,.433),(-.519,.361),(-.575,.253)],6,closed=True)
    rings = [(x*scale,h,z*scale) for h,scale in ((.371,.993),(.373,1),(.388,1),(.390,.993))
             for x,z in rim]
    top = furniture_mesh('Rounded triangular glass slab',rings,closed_rings(len(rim),4),glass)
    top.data.materials.append(edge)
    for face in top.data.polygons:
        if len(face.vertices) == 4:
            face.material_index = 1
            face.use_smooth = True

    # In side elevation each leg has a long flat bearing and a sculpted rising tip.
    # Turning the second profile upside down makes one bear on the floor and one on the glass.
    outline = rounded_path([(-.002,.181),(-.032,.145),(-.045,.087),(-.040,.032),(-.015,.006),
                            (.100,.002),(.870,.002),(.959,.009),(.995,.045),(.988,.11),
                            (.946,.223),(.907,.350),(.891,.371),(.876,.365),(.846,.280),
                            (.807,.186),(.745,.128),(.645,.104),(.424,.099),
                            (.260,.109),(.164,.13),(.082,.168),(.037,.189)],5,closed=True)
    # The cut timber has a continuous bullnose. A bevel on a densely sampled
    # silhouette is clamped to the shortest edge and leaves a thin, flat blade.
    # Sweep its actual half-round cross section around the entire profile instead.
    profile = [Vector((u*.795,min(.371,max(.001,h)))) for u,h in outline]
    normals = []
    for k in range(len(profile)):
        tangent = (profile[(k+1)%len(profile)]-profile[k-1]).normalized()
        normals.append(Vector((-tangent.y,tangent.x)))
    sections = [(-.029,.014),(-.027,.007),(-.022,.0025),(-.014,0),
                (.014,0),(.022,.0025),(.027,.007),(.029,.014)]
    for i,(dx,dz) in enumerate(((-.931,.365),(-.875,-.484))):
        pts, uv = [], []
        for w,inset in sections:
            for point,inward in zip(profile,normals):
                along,height = point + inset*inward
                height = .372-height if i else height
                x = .367+dx*along-dz*w
                z = -.014+dz*along+dx*w
                pts.append((x,height,z))
                uv.append(((height+w*.55)/.52+.17*i,along/1.16+.31*i))
        leg = furniture_mesh('Interlocking carved timber base',pts,closed_rings(len(outline),len(sections)),
                             WALNUT,uv)
        for face in leg.data.polygons:
            face.use_smooth = len(face.vertices)==4


def console():
    box('Rounded oak cabinet body', (0, .253, 0), (1.6, .394, .438), OAK, .022, 'width')
    for x in (-.535, 0, .535):
        box('Inset door shadow gap', (x, .253, -.212), (.518, .337, .021), BLACK)
        box('Solid veneer door', (x, .253, -.225), (.499, .322, .018), OAK, .009)
        box('Recessed brass pull', (x, .378, -.236), (.085, .009, .007), BRASS, .003)
    for x in (-.69, .69):
        for z in (-.15, .15):
            rod('Concealed charcoal foot', (x, 0, z), (x, .085, z), .024, BLACK)


def pendant():
    # The bronze gallery grips the neck of a 300 mm schoolhouse shade.
    bronze = material('Aged satin brass gallery', 'a08355', .29, .88)
    opal = material('Blown white opal glass', 'f4f1e9', .18)
    bsdf = opal.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Coat Weight'].default_value = .25
    bsdf.inputs['Coat Roughness'].default_value = .18
    profile('Pressed bronze ceiling canopy', (0,0,0), [
        (-.032,.001),(-.032,.009),(-.028,.014),(-.023,.021),(-.018,.036),
        (-.012,.047),(-.010,.052),(-.003,.052),(0,.050),(0,.001),
    ], bronze)
    # The Edison suspension is a twisted flex with a short cable grip at each end.
    braid = material('Woven bronze-brown flex', '4a4035', .82)
    for strand in range(2):
        points = []
        for i in range(361):
            a = i * 2*pi / 12 + strand*pi
            points.append((.00145*cos(a), -.622 + .595*i/360, .00145*sin(a)))
        bent_tube('Twisted pendant cord', [points], .0019, braid, bevel_segments=0)
    for y in (-.622,-.035):
        profile('Gallery cord grip',(0,y,0),[(0,.0043),(.002,.0055),(.005,.0055),(.008,.0043)],bronze,24)
    profile('Stepped shade gallery', (0,0,0), [
        (-.677,.041),(-.677,.053),(-.674,.056),(-.665,.056),(-.664,.052),
        (-.658,.052),(-.653,.046),(-.650,.042),(-.649,.031),(-.644,.028),
        (-.636,.024),(-.632,.014),(-.624,.014),(-.620,.011),(-.618,.0055),
    ], bronze)
    for a in (0,2*pi/3,4*pi/3):
        rod('Gallery retaining screw', (.051*cos(a),-.669,.051*sin(a)),
            (.060*cos(a),-.669,.060*sin(a)), .0036, bronze)
    profile('Blown opaline shade', (0,0,0), [
        (-.854,.0001),(-.854,.014),(-.851,.034),(-.845,.050),(-.836,.069),
        (-.827,.090),(-.820,.108),(-.814,.118),(-.808,.124),(-.800,.127),
        (-.788,.131),(-.775,.136),(-.761,.143),(-.750,.148),(-.744,.150),
        (-.738,.150),(-.731,.147),(-.725,.141),(-.717,.128),(-.709,.112),
        (-.701,.096),(-.695,.082),(-.690,.070),(-.686,.062),(-.678,.056),
        (-.675,.051),(-.670,.049),(-.667,.048),
    ], opal, sides=72)


def gum():
    profile('Tapered stoneware planter', (0, 0, 0), [(0, .001), (0, .148), (.012, .164),
            (.327, .21), (.341, .21), (.344, .202), (.337, .191), (.277, .18), (.277, .001)], CERAMIC)
    profile('Potting mix surface', (0, .297, 0), [(0, .187), (0, .001)], SOIL)
    for b in range(7):
        a = b * 2.4
        tx, tz = cos(a), sin(a)
        peak = 1.36 + (b % 4) * .13
        bend = (tx * .13, .87, tz * .13)
        top = (tx * .39, peak, tz * .39)
        rod('Gum stem', (0, .29, 0), bend, .012, BARK, .007)
        rod('Gum branch', bend, top, .007, BARK, .0018)
        for j in range(9):
            t = .15 + j * .103
            x = bend[0] + (top[0] - bend[0]) * t
            y = bend[1] + (top[1] - bend[1]) * t
            z = bend[2] + (top[2] - bend[2]) * t
            angle = a + (1 if j % 2 else -1) * 1.04
            dx, dz = cos(angle), sin(angle)
            length = .16 - j * .005
            positions = [(x, y, z), (x + dx * length * .48 - dz * .027, y + .019, z + dz * length * .48 + dx * .027),
                         (x + dx * length, y - .02, z + dz * length),
                         (x + dx * length * .48 + dz * .027, y - .013, z + dz * length * .48 - dx * .027),
                         (x + dx * length * .54, y + .015, z + dz * length * .54)]
            mesh = bpy.data.meshes.new('Gum leaf')
            mesh.from_pydata([xyz(p) for p in positions], [], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)])
            mesh.update()
            leaf = bpy.data.objects.new('Lanceolate leaf', mesh)
            bpy.context.collection.objects.link(leaf)
            finish(leaf, 'Lanceolate leaf', LEAF[(b + j) % 3])


def portfolio_tablet():
    aluminium = material('Bead-blasted graphite aluminium', '575957', .38, .72)
    glass = material('Bonded black cover glass', '111516', .15, .10)
    # Galaxy Tab S7+ is 285 × 185 × 5.7 mm. Its broad plan radius is independent of
    # the tiny chamfer around the extrusion; a bevelled cube cannot represent both.
    def shell(name,w,d,r,y0,y1,mat):
        outline=round_rect(w,d,r)
        vertices=[(x,y,z) for y in (y0,y1) for x,z in outline]
        part=furniture_mesh(name,vertices,closed_rings(len(outline),2),mat)
        bevel(part,.00028,2)
    shell('Machined tablet case',.285,.185,.0105,.0001,.00515,aluminium)
    shell('Black edge mask and display glass',.2835,.1835,.0099,.00513,.0058,glass)
    box('USB-C socket', (.14251, .0028, 0), (.00025, .0026, .0084), TUNNEL, .0001)
    box('Volume rocker', (.064, .0027, -.093), (.018, .0027, .0015), aluminium, .0006)
    box('Power button', (.085, .0027, -.093), (.009, .0027, .0015), aluminium, .0006)
    rod('Landscape front camera', (0, .00572, -.0877), (0, .00592, -.0877), .00135, BLACK, sides=16)
    for side in (-1,1):
        for end in (-1,1):
            for i in range(8):
                z=end*(.050+i*.0022)
                rod('Machined speaker aperture', (side*.14235, .0029, z), (side*.14252, .0029, z),
                    .00064, TUNNEL, sides=10)

    # This is a reduced copy of the real portfolio screenshot, not a simulated product UI.
    image = bpy.data.images.load(str(ROOT / 'public/images/work/electrician-app.webp'))
    image.scale(512, 320)
    screen = material('Smythy display', 'fffdf9', .24, texture=image)
    shader = screen.node_tree.nodes.get('Principled BSDF')
    texture = next(node for node in screen.node_tree.nodes if node.type == 'TEX_IMAGE')
    screen.node_tree.links.remove(shader.inputs['Base Color'].links[0])
    shader.inputs['Base Color'].default_value = linear('272a2a')
    screen.node_tree.links.new(texture.outputs['Color'], shader.inputs['Emission Color'])
    shader.inputs['Emission Strength'].default_value = .72
    outline=round_rect(.267,.166875,.0053)
    points=[(x,.00594,z) for x,z in outline]
    uv=[(x/.267+.5,.5-z/.166875) for x,z in outline]
    face=furniture_mesh('Live project screenshot',points,[tuple(reversed(range(len(points))))],screen,uv)
    if face.data.polygons[0].normal.z < 0:
        face.data.flip_normals()


def portfolio_hardware():
    pcb = material('Green FR4 solder mask', '226648', .43)
    gold = material('Gold plated connector pins', 'b99b58', .31, .75)
    mask = material('Silkscreen and ceramic components', 'c1c7ba', .74)
    rubber = material('Carbon rubber feet', '262828', .93)
    glass = material('Dark reflective handheld screen', '243332', .19, .22)
    # Display the documented architecture on a Pi 4 Model B and a Waveshare-sized TFT.
    box('Rounded electronics tray', (0, .012, 0), (.31, .023, .207), BLACK, .008)
    box('Inset anti-static mat', (0, .025, 0), (.29, .005, .185), rubber, .002)
    box('Four-layer single-board computer', (-.052, .04, .012), (.085, .0016, .056), pcb, .00075)
    solder = material('Etched solder mask and component legends','246e4a',.46,
                      texture='reference/finishes/controller-solder-mask.png')
    outline = round_rect(.0846,.0556,.0027)
    face = furniture_mesh('Printed board artwork',[(x-.052,.04082,z+.012) for x,z in outline],
                          [tuple(range(len(outline)))],solder,
                          [(x/.0846+.5,.5-z/.0556) for x,z in outline])
    if face.data.polygons[0].normal.z < 0:
        face.data.flip_normals()
    for x in (-.091,-.033):
        for z in (-.0125,.0365):
            rod('Standoff', (x, .027, z), (x, .039, z), .0025, BRASS, sides=12)
            rod('Mounting annulus',(x,.0408,z),(x,.0411,z),.003, gold,sides=16)
            rod('Mounting screw head',(x,.0411,z),(x,.0421,z),.0018,TERMINAL_STEEL,sides=12)
    box('Nickel-plated processor lid', (-.065, .0423, .010), (.015, .0029, .015),
        TERMINAL_STEEL, .00045)
    box('Radio shield can', (-.083, .0423, -.003), (.013, .0028, .013), TERMINAL_STEEL, .0006)
    for x,z,w,d in ((-.049,.010,.009,.014),(-.035,.018,.008,.008),(-.065,.028,.006,.006)):
        box('Memory or controller package', (x, .0425, z), (w, .003, d), BLACK, .00035)
    blue=material('USB 3 connector tongue','286597',.62)
    for z,insert in ((.029,BLACK),(.011,blue)):
        box('Stacked shielded USB housing', (-.015, .0488, z), (.017, .0157, .0135), TERMINAL_STEEL, .0006)
        for level in (.0455,.0524):
            box('Recessed USB port', (-.0064,level,z), (.00025,.005,.0115), TUNNEL, .0001)
            box('Connector tongue',(-.0062,level-.0011,z),(.0003,.0013,.010),insert,.0001)
    box('Network jack housing', (-.016, .048, -.006), (.019, .014, .016), TERMINAL_STEEL, .0008)
    box('Recessed network jack', (-.0064, .048, -.006), (.0003, .009, .012), TUNNEL, .00015)
    box('GPIO header base', (-.062, .044, -.013), (.052, .003, .005), BLACK, .0004)
    for x in (-.08613 + i * .00254 for i in range(20)):
        for z in (-.014, -.01146):
            rod('Gold GPIO pin', (x, .045, z), (x, .049, z), .00055, gold, sides=6)
    for i in range(10):
        box('SMD component', (-.082 + i * .004, .043, .005), (.0022, .0018, .0015), mask, .0002, segments=1)
    for x,z in ((-.092,.008),(-.043,.028)):
        box('Fine-pitch ribbon socket',(x,.0424,z),(.0027,.003,.017),BLACK,.00025)
        box('Ribbon locking bar',(x-.0014,.044,z),(.0011,.0008,.0164),SEAL,.0002)
    box('Composite jack body',(-.035,.045,.037),(.0067,.0068,.0088),BLACK,.0004)
    rod('Audio jack socket',(-.035,.045,.040),(-.035,.045,.0434),.0031,BLACK,sides=16)
    rod('Audio jack opening',(-.035,.045,.0434),(-.035,.045,.0435),.00175,TUNNEL,sides=16)
    screen_board=material('Blue TFT carrier','254b71',.49)
    box('TFT breakout PCB', (.059, .035, -.011), (.0856,.0016,.0565), screen_board, .0007)
    box('Formed LCD bezel', (.055, .0383, -.011), (.075, .0054, .053), TERMINAL_STEEL, .0006)
    box('LCD black mask', (.055, .0411, -.011), (.073, .0006, .051), BLACK, .0002)
    box('Display glass', (.055, .04155, -.011), (.0662, .0006, .0496), glass, .0002)
    for z in (-.027,-.011,.005):
        box('Tact switch casing',(.097,.037,z),(.0034,.0025,.005),TERMINAL_STEEL,.00025)
        rod('Tact switch cap',(.097,.038,z),(.097,.0397,z),.0014,rubber,sides=12)
    for x,label_width in ((-.077,.008),(-.059,.007),(-.045,.007)):
        box('Power and micro HDMI shields',(x,.0427,.038),(label_width,.0038,.006),
            TERMINAL_STEEL,.0005)
        box('Board edge socket',(x,.0427,.04106),(label_width-.0015,.002,.00035),TUNNEL,.00015)
    for i,color in enumerate(('984939','c0904d','596d47')):
        x=-.08613+(15+i)*.00254
        insulation = material('Insulated jumper ' + color, color, .63)
        end_x=.021+i*.00254
        for xx,yy,zz in ((x,.048,-.014),(end_x,.039,-.0367)):
            box('Female crimp socket',(xx,yy,zz),(.0024,.0065,.0024),BLACK,.0002)
        arc=rounded_path([(x,.051,-.014),(x,.056,-.017),(x+.009,.058,-.033-i*.004),
                          (end_x-.012,.048,-.044-i*.004),(end_x,.046,-.041),
                          (end_x,.042,-.0367)],4)
        bent_tube('Insulated jumper lead',[arc],.0007,insulation)


def publication_shelf():
    paper = material('Cut ivory paper and folded signatures', 'd8c8ad', .92,
                     texture='reference/finishes/publication-paper.jpg')
    oak = material('Shelving oak', 'a98f6f', .48,
                   texture=scaled_texture('reference/finishes/natural-oak.jpg',512),
                   normal=scaled_texture(WOOD + 'nor_gl_1k.jpg', 512), normal_strength=.14)
    box('Solid timber shelf with eased edges', (0, 0, 0), (1.05, .039, .30), oak, .0025, grain='width')
    for x in (-.37, .37):
        box('Powder-coated bracket wall plate',(x,-.092,.147),(.024,.145,.004),BLACK,.0012)
        box('Bracket shelf arm',(x,-.022,.047),(.024,.005,.20),BLACK,.0012)
        rod('Diagonal support brace',(x,-.141,.143),(x,-.025,-.035),.0036,BLACK)
        for level in (-.051,-.15):
            rod('Bracket fixing',(x,level,.144),(x,level,.142),.004,BLACK,sides=14)
    spines=material('Bookcloth stamped for the seven publications','776e60',.85,
                    texture='reference/finishes/publication-cloth.jpg')
    books = [(-.353, .052, .207, .152, '555b4d'), (-.287, .07, .246, .169, '664139'),
             (-.221, .049, .224, .156, '535754'), (-.161, .06, .285, .196, '634c42'),
             (-.086, .067, .257, .176, '806e55'), (-.022, .047, .214, .153, '534a48'),
             (.039, .055, .236, .183, '4e5349')]
    for index, (x, width, height, depth, color) in enumerate(books):
        before = set(scene.objects)
        cover = material('Cloth binding ' + color, color, .82)
        y, z = .021 + height / 2, .02 + (index % 3) * .009
        # A rounded spine draws the gatherings into a shallow hollow at the fore edge.
        block, puv = [], []
        for j in range(13):
            t=j/12
            fore=z+depth/2-.0045-.004*sin(pi*t)
            head=.021+height-.0038-.0006*sin(pi*t)
            for level, end in ((.025,z-depth/2+.010),(.025,fore),(head,fore),(head,z-depth/2+.010)):
                block.append((x+(t-.5)*(width-.006),level,end))
                puv.append((level*3+end*4,t))
        furniture_mesh('Concave paper fore edge',block,closed_rings(4,13),paper,puv)
        for side in (-1, 1):
            box('Book cover', (x + side * (width / 2 - .0015), y, z), (.003, height, depth), cover, .0013)
        # The casing rolls around the spine; an inset title field follows the same surface.
        pts,uvs,quads=[],[],[]
        for row in (0,1):
            for col in range(17):
                t=col/16
                pts.append((x+(t-.5)*width,.021+row*height,z-depth/2+.004-.0095*sin(pi*t)))
                uvs.append(((index+1-.003-t*.994)/7,row))
                if row and col:quads.append((col-1,col,col+17,col+16))
        spine=furniture_mesh('Rounded clothbound spine',pts,quads,spines,uvs)
        if spine.data.polygons[8].normal.y<0:spine.data.flip_normals()
        for face in spine.data.polygons:face.use_smooth=True
        # Woven headbands sit in the recess between the page block and the case.
        rod('Bound headband',(x-width*.42,.021+height-.0038,z-depth/2+.008),
            (x+width*.42,.021+height-.0038,z-depth/2+.008),.0014,cover,sides=10)
        bpy.context.view_layer.update()
        pivot = Vector(xyz((x,.021,z)))
        tilt = (.047,.036,.025,.015,.013,.003,-.003)[index]
        transform = Matrix.Translation(pivot) @ Matrix.Rotation(tilt,4,'Y') @ Matrix.Translation(-pivot)
        for obj in set(scene.objects)-before:
            obj.matrix_world = transform @ obj.matrix_world
    for index, (width, depth) in enumerate(((.25, .153), (.214, .142), (.183, .131))):
        x = .275 + .009 * index
        y = .035 + .025 * index
        cover = material('Stack cover ' + str(index), ('8b6b52', '57736b', 'a08062')[index], .64)
        block=box('Stacked page block', (x, y, .013), (width - .008, .019, depth - .006), paper, .001)
        for face in block.data.polygons:
            for li in face.loop_indices:
                co=block.data.vertices[block.data.loops[li].vertex_index].co
                block.data.uv_layers.active.data[li].uv=(co.x*4+co.y*5,co.z/.038+.47)
        for side in (-1, 1):
            box('Hardback board', (x, y + side * .0108, .012), (width, .003, depth), cover, .0013)
        box('Stacked hardback spine', (x, y, .012 - depth / 2), (width, .023, .006), cover, .0013)


def window_curtain():
    import numpy as np

    fabric = material('Undyed sheer linen', 'e5dece', .91,
                      normal='reference/linen/normal.jpg', normal_strength=.32,
                      texture='reference/linen/color.jpg', roughness_map='reference/linen/roughness.jpg')
    fabric.surface_render_method = 'BLENDED'
    fabric.use_backface_culling = False
    shader = fabric.node_tree.nodes.get('Principled BSDF')
    # Yarn crossings scatter light while open spaces between the yarns transmit it.
    # Use the local contrast of the photograph so its colour and coverage register.
    color_node = shader.inputs['Base Color'].links[0].from_node
    scan = color_node.image
    pixels = np.empty(len(scan.pixels), dtype=np.float32)
    scan.pixels.foreach_get(pixels)
    rgba = pixels.reshape(-1,4)
    variation = rgba[:,1].copy() - np.median(rgba[:,1])
    yarn_color = np.asarray((229,225,215)) / 255
    rgba[:,:3] = np.clip(yarn_color + variation[:,None]*1.35,0,1)
    rgba[:,3] = np.clip(.38 + variation*4.4, .09, .72)
    weave = bpy.data.images.new('Light through undyed linen',width=scan.size[0],height=scan.size[1],alpha=True)
    weave.pixels.foreach_set(pixels)
    weave.file_format = 'PNG'
    weave.pack()
    color_node.image = weave
    fabric.node_tree.links.new(color_node.outputs['Alpha'],shader.inputs['Alpha'])
    shader.inputs['Sheen Weight'].default_value = .28
    shader.inputs['Sheen Roughness'].default_value = .78
    shader.inputs['Specular IOR Level'].default_value = .22
    seam = fabric.copy()
    seam.name = 'Doubled heading tape and linen hems'
    seam_shader = seam.node_tree.nodes.get('Principled BSDF')
    seam_color = seam_shader.inputs['Base Color']
    seam.node_tree.links.remove(seam_color.links[0])
    seam_color.default_value = linear('dfdacc')
    seam_alpha = seam_shader.inputs['Alpha']
    seam.node_tree.links.remove(seam_alpha.links[0])
    seam_alpha.default_value = .64
    height, nx = 2.651, 128
    # Closely spaced rows at the heading and hems carry the pressed and stitched returns.
    drops = sorted({height*j/46 for j in range(47)} |
                   {.004,.063,.066,.070,.073,height-.091,height-.087,height-.084,height-.004})
    vertices, yarn_uv = [], []
    for drop in drops:
        t = drop / height
        relax = t * (1.8 - .8*t)
        unfolded = 0
        for col in range(nx + 1):
            u = col / nx
            # The 80 mm gliders dictate the head. Free of the tape, neighbouring
            # pleats spread and flatten at different rates as their weight falls.
            phase = 6.5*u + relax*(.21*sin(2*pi*u-.7) + .13*sin(4*pi*u+1.2*t)
                                  + .065*sin(9*pi*u+2*t))
            wave = 2*pi*phase
            width = 1.12 + .152*relax
            x = (u-.5)*width + relax*(.026*sin(7*u+1.6*t) + .043*u*u)
            amplitude = .069 + relax*(.029*sin(3*pi*u-.8) + .014*sin(7*pi*u+1.8*t))
            fold = .65*cos(wave) + .35*(2/pi)*asin(.998*cos(wave))
            depth = amplitude*fold + .009*sin(2*wave)
            depth += relax*(.026*sin(8*u-2.7*t) + .019*sin(15*u+4*t))
            depth += .014*t**5*sin(2*pi*u+2.6*t)
            if drop in (.066,.070,height-.087):
                depth += .0018
            if col in (1,nx-1):
                depth += .002
            hem = (.006 + .006*sin(wave+.7) + .005*sin(10*u+1.4)) * t**8
            heading_sag = .004*(1-cos(26*pi*u)) * (1-t)**12
            vertex = xyz((x, -drop+hem-heading_sag, depth))
            if col:
                unfolded += (Vector(vertex)-Vector(vertices[-1])).length
            vertices.append(vertex)
            yarn_uv.append((unfolded/.205, (height-drop)/.205))
    ny = len(drops)-1
    faces = [tuple((r + dr) * (nx + 1) + c + dc for dr, dc in ((0, 0), (1, 0), (1, 1), (0, 1)))
             for r in range(ny) for c in range(nx)]
    mesh = bpy.data.meshes.new('Linen full-length drape')
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    uv = mesh.uv_layers.new().data
    for poly in mesh.polygons:
        poly.use_smooth = True
        for index in poly.loop_indices:
            uv[index].uv = yarn_uv[mesh.loops[index].vertex_index]
    obj = bpy.data.objects.new('Gathered linen panel', mesh)
    scene.collection.objects.link(obj)
    finish(obj, 'Gathered linen panel', fabric)
    obj.data.materials.append(seam)
    for poly in mesh.polygons:
        row, col = divmod(poly.index, nx)
        if drops[row] >= height-.087 or drops[row] < .070 or col in (0,nx-1):
            poly.material_index = 1


def window_joinery():
    """Two coupled sliders. Section depths follow the AWS Vantage 504 drawing."""
    coat = material('Satin powder-coated aluminium', '4c504e', .35, .35)
    gasket = material('EPDM glazing wedge and brush seal', '282a29', .83)
    enamel = material('Warm white enamel on wood reveals', 'eeeadf', .48)
    track = material('Sliding sash runner', 'b4b6b4', .31, .82)
    # Positive depth is towards the room. Frame is recessed behind the painted lining.
    w, h = 4.16, 1.62
    for side in (-1, 1):
        box('Timber reveal jamb', (side*(w/2 - .009), 0, -.033), (.018, h, .134), enamel, .0012)
        box('Painted architrave face', (side*(w/2 + .024), 0, .038), (.056, h+.11, .012), enamel, .0015)
        box('Aluminium outer jamb', (side*(w/2 - .034), 0, -.066), (.032, h-.034, .05), coat, .001)
        box('Reveal head or sill', (0, side*(h/2 - .009), -.029), (w-.036, .018, .142), enamel, .0015)
        box('Head or sill extrusion', (0, side*(h/2 - .033), -.066), (w-.048, .029, .05), coat, .001)
    box('Painted sill nosing', (0, -.812, .052), (w+.11, .022, .039), enamel, .003)
    box('Head architrave', (0, .832, .038), (w+.104, .056, .012), enamel, .0015)
    for z in (-.084,-.058):
        box('Sill runner', (0,-.756,z), (w-.10,.017,.0036),track,.001)
    # Two units share a central coupler. Glazing beads sit against each pane.
    for side in (-1, 1):
        box('Coupled central jamb', (side*.014,0,-.066), (.027,1.54,.052),coat,.0011)
        for centre, depth, moving in ((side*1.533,-.084,False),(side*.522,-.056,True)):
            leaf_w = 1.034
            for sign in (-1,1):
                end = centre + sign*(leaf_w/2 - .017)
                box('Stile extrusion', (end,0,depth), (.034,1.529,.021),coat,.0012)
                box('Glazing wedge', (end-sign*.018,0,depth+.007), (.005,1.49,.007),gasket,.0013)
                box('Rail extrusion', (centre,sign*.744,depth), (leaf_w-.062,.039,.021),coat,.0012)
                box('Horizontal wedge', (centre,sign*.723,depth+.007), (leaf_w-.068,.005,.007),gasket,.0013)
            if moving:
                end = centre - side*(leaf_w/2 - .017)
                # The ANDO thumb key sits nearly flush in a shallow, rounded extrusion.
                box('Sliding lock escutcheon', (end,-.065,depth+.0155), (.025,.141,.010),coat,.0045)
                box('Thumb lever reveal', (end,-.045,depth+.021), (.0158,.052,.002),gasket,.001)
                box('Inset push lever', (end,-.045,depth+.022), (.0136,.050,.0026),coat,.0012)
                rod('Chrome key cylinder', (end,-.114,depth+.020), (end,-.114,depth+.022),
                    .0058,track,sides=32)
                box('Cylinder keyway', (end,-.114,depth+.0222), (.0053,.0013,.00065),gasket,.00022)
    # The low-profile ceiling channel is set clear of the protruding sill and folded fabric.
    ceiling_track = material('Warm ivory extruded curtain channel', 'd4cdc0', .52)
    box('Track spine',(0,1.165,.158),(5.09,.009,.032),ceiling_track,.0012)
    for offset in (-.012,.012):
        box('Glider retaining lip',(0,1.154,.158+offset),(5.09,.016,.008),ceiling_track,.001)
    for centre, width in ((-1.82, 1.12 * 1.2), (2.025, 1.12 * .85)):
        for i in range(13):
            x = centre + ((i + .5) / 13 - .5) * width
            box('Wave glider neck', (x,1.141,.158),(.008,.025,.006),ceiling_track,.001)


def room_mouldings():
    paint = material('Painted semi-gloss skirting', 'eeeae0', .46)
    cove = material('Gypsum cove', 'eeeae3', .89)
    # Each outline is a section in height and inward projection; run it along the three lined walls.
    skirt = [(0,0),(0,.018),(.045,.018),(.066,.006),(.067,.005),(.067,0)]
    cornice = [(2.7,0),(2.645,0),(2.645,.005)]
    for i in range(17):
        theta = pi * i / 32
        cornice.append((2.645 + .05*sin(theta), .055 - .05*cos(theta)))
    cornice.extend(((2.695,.055),(2.7,.055)))
    for name, poly, mat in (('Half-splayed 67 mm skirting',skirt,paint),('55 mm cove cornice',cornice,cove)):
        for wall in ('kitchen','lounge','window'):
            pts = []
            for end in (0,1):
                for y, inset in poly:
                    if wall == 'window':
                        pt = (8.4-inset,y,(7-inset if end else inset))
                    elif wall == 'kitchen':
                        pt = (8.4-inset if end else 0,y,inset)
                    else:
                        pt = (8.4-inset if end else 0,y,7-inset)
                    pts.append(xyz(pt))
            count=len(poly)
            faces=[tuple(range(count)),tuple(range(count,2*count))]
            faces.extend((i,(i+1)%count,(i+1)%count+count,i+count) for i in range(count))
            mesh=bpy.data.meshes.new(name)
            mesh.from_pydata(pts,[],faces)
            bm=bmesh.new()
            bm.from_mesh(mesh)
            bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.00001)
            bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
            bm.to_mesh(mesh)
            bm.free()
            obj=bpy.data.objects.new(name,mesh)
            scene.collection.objects.link(obj)
            finish(obj,name,mat)



def board_door():
    # Measured front outline and side elevation from the MX9SB113F dimension drawing.
    dims = json.loads((ROOT / 'components/effects/switchboard/enclosure-profile.json').read_text())
    w, h = dims['doorWidth'] / 1000, dims['doorHeight'] / 1000
    resin = material('Signal white moulded front', 'eaedea', .34)
    inside = material('Latch liner', '939995', .54)
    # A crowned, hollow skin with integral grooves and a return on all four sides.
    xs = set(w * (i / 28 - .5) for i in range(29))
    for side in (-1, 1):
        for inset in (.0001, .0006, .0015, .003, .005, .007, .008, .009,
                      .020, .021, .022, .036, .037, .038):
            xs.add(side * (w / 2 - inset))
    def surface(x):
        depth = .010 + .0075 * (1 - (2*x / w)**2)
        for inset in (.008, .021, .037):
            depth -= .00085 * exp(-((w/2 - abs(x) - inset) / .0007)**2)
        return depth
    rows = []
    for x in sorted(xs):
        end = max(0, abs(x) - (w/2 - .005))
        half = h/2 - .005 + sqrt(max(0, .005**2 - end**2))
        z = surface(x)
        rows.append([(x, -half, .001), (x, -half, z - .001),
                     (x, -half + .0008, z), (x, half - .0008, z),
                     (x, half, z - .001), (x, half, .001),
                     (x, half - .0018, .001), (x, half - .0018, z - .0023),
                     (x, -half + .0018, z - .0023), (x, -half + .0018, .001)])
    pressed_sheet('Crowned reversible door skin', rows, resin, cap=True)
    for side in (-1, 1):
        x = side * (w / 2 - .0008)
        box('Hollow door edge return', (x, 0, .0053), (.0016,h-.010,.0094),resin,.0007)
        for y in (-h*.33, h*.33):
            box('Moulded hinge seat', (x-side*.003, y, .0024), (.006,.011,.004),resin,.0008)
    # Oval moulding with a swept thumb recess and contrasting central insert.
    x = w / 2 - .039
    z = surface(x)
    ring = []
    for rx, ry, rise in ((.015,.044,-.001),(.014,.043,.002),(.011,.034,.0065),
                         (.0085,.019,.007),(.007,.013,.003),(.0062,.011,.002)):
        ring.append([(x+rx*cos(k*pi/20),ry*sin(k*pi/20),z+rise) for k in range(40)])
    pressed_sheet('Oval latch surround', ring, resin)
    insert = [[(x + rx*cos(k*pi/16), ry*sin(k*pi/16), z+rise) for k in range(32)]
              for rx, ry, rise in ((.0062,.011,.001), (.0062,.011,.0035), (.0057,.0105,.004))]
    pressed_sheet('Recessed latch insert', insert, inside, cap=True)
    box('Latch drive slot', (x,0,z+.0041), (.0068,.0012,.0005), BLACK, .00025)
    box('Rear latch spindle', (x,0,.003), (.015,.012,.014),inside,.0017)
    box('Rear latch tongue', (x+.017,0,.0008), (.041,.009,.003),resin,.001)



def cutout(obj, cutter):
    mod = obj.modifiers.new('Tooling recess', 'BOOLEAN')
    mod.operation = 'DIFFERENCE'
    mod.object = cutter
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cutter, do_unlink=True)


def block_tool(at, size, radius=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=xyz(at))
    tool = bpy.context.object
    tool.scale = (size[0], size[2], size[1])
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if radius:
        mod = tool.modifiers.new('Mould tool corner radius', 'BEVEL')
        mod.width = radius
        mod.segments = 3
        bpy.ops.object.modifier_apply(modifier=mod.name)
    return tool


def round_tool(at, depth, radius):
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=radius, depth=depth, location=xyz(at))
    obj = bpy.context.object
    obj.rotation_euler.x = pi / 2
    return obj


def appliance_steel(name, color='babdbd', rough=.32, grain=False):
    # A measured brush in the colour as well as roughness reads in soft daylight.
    mat = material(name, color, rough, .90, normal='reference/brushed-steel/normal.jpg',
                   texture='reference/brushed-steel/grain.jpg' if grain else None,
                   normal_strength=.18, roughness_map='reference/brushed-steel/satin-roughness.jpg')
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Anisotropic'].default_value = .32
    return mat


def round_rect(w, d, r, cx=0, cz=0):
    points = []
    for corner, (sx, sz) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        for step in range(9):
            angle = (corner + step / 8) * pi / 2
            points.append((cx + sx * (w / 2 - r) + r * cos(angle),
                           cz + sz * (d / 2 - r) + r * sin(angle)))
    return points


def pressed_sheet(name, rows, mat, cap=False):
    """Join ordered contours. Planar UVs are in metres; vertical faces follow the steel grain."""
    points = [xyz(point) for row in rows for point in row]
    width = len(rows[0])
    faces = [(i*width+j, i*width+(j+1)%width, (i+1)*width+(j+1)%width, (i+1)*width+j)
             for i in range(len(rows)-1) for j in range(width)]
    if cap:
        faces += [tuple(reversed(range(width))), tuple(range(len(points)-width, len(points)))]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    if cap:
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bm.to_mesh(mesh)
        bm.free()
    mesh.update()
    uv = mesh.uv_layers.new().data
    for face in mesh.polygons:
        face.use_smooth = len(face.vertices) == 4
        axis = max(range(3), key=lambda i: abs(face.normal[i]))
        u,v = ((1,2),(0,2),(0,1))[axis]
        for idx in face.loop_indices:
            co = mesh.vertices[mesh.loops[idx].vertex_index].co
            uv[idx].uv = (co[u] / .48, co[v] / .48)
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    return finish(obj, name, mat)


def bent_tube(name, paths, radius, mat, bevel_segments=2):
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = radius
    curve.bevel_resolution = bevel_segments
    curve.use_fill_caps = True
    for path in paths:
        spline = curve.splines.new('POLY')
        spline.points.add(len(path)-1)
        for point, coord in zip(spline.points, path):
            point.co = (*xyz(coord), 1)
        spline.use_smooth = True
    obj = bpy.data.objects.new(name, curve)
    scene.collection.objects.link(obj)
    return finish(obj, name, mat)


def casserole():
    """SCANPAN Impact 20 cm stockpot: brushed bowl, raised riveted ears and glass cover."""
    body = appliance_steel('Brushed stainless cookware', grain=True)
    rim = material('Bright rolled cookware edges','dce0df',.18,.95)
    glass = material('Tempered pot cover','abb7b1',.10)
    shader = glass.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Alpha'].default_value = .28
    glass.surface_render_method = 'BLENDED'
    profile('Encapsulated induction base',(0,0,0),
        [(0,.0001),(0,.083),(.002,.088),(.005,.090),(.009,.092)],rim,96)
    profile('Spun steel pan',(0,0,0),
        [(.007,.09),(.011,.093),(.018,.096),(.028,.098),(.125,.100),(.137,.100),
         (.141,.102),(.144,.104),(.146,.104),(.147,.102),(.145,.100),(.141,.098),
         (.030,.096),(.018,.092),(.012,.084),(.012,.0001)],body,96)
    profile('Polished rim on glass lid',(0,0,0),
        [(.141,.097),(.142,.101),(.145,.104),(.148,.1035),(.150,.100),(.149,.096)],rim,96)
    profile('Shallow domed glass',(0,0,0),
        [(.148,.098),(.151,.092),(.158,.067),(.162,.044),(.165,.020),(.165,.0002)],glass,96)
    for side in (-1,1):
        # Raised hollow ear with both ends riveted into the wall.
        points = []
        for i in range(37):
            a=pi*i/36
            points.append((side*(.095+.043*sin(a)),.109+.021*sin(a),.027*cos(a)))
        bent_tube('Loop side grip',[points],.0042,rim,3)
        for z in (-.027,.027):
            rod('Handle rivet',(side*.093,.109,z),(side*.100,.109,z),.0065,rim,sides=24)
    handle = [(-.041,.165,0),(-.037,.166,0),(-.034,.171,0),(-.031,.186,0),
              (-.028,.190,0),(-.023,.191,0),(.023,.191,0),(.028,.190,0),(.031,.186,0),
              (.034,.171,0),(.037,.166,0),(.041,.165,0)]
    bent_tube('Bent lid handle',[handle],.0034,rim,4)
    for x in (-.040,.040):
        profile('Lid handle fastening',(x,.1615,0),[(0,.0065),(.002,.007),(.003,.005)],rim,28)


def bread_slice():
    """Tin loaf slice with a sprung crown, pinched shoulders and a photographic cut face."""
    crust = material('Toasted edge','a57748',.88,texture='reference/finishes/baked-crust.jpg')
    crumb = material('Porous bread crumb','ddc495',.94,texture='reference/finishes/bread-crumb.jpg')
    count = 92
    vertices, uvs = [], []
    for scale,depth in ((.944,-.007),(.977,-.007),(.996,-.006), (1,.003),
                        (.994,.006),(.977,.0068),(.944,.0068)):
        for i in range(count):
            a=2*pi*i/count
            cs,sn=cos(a),sin(a)
            x=.054*copysign(abs(cs)**.48,cs)
            y=.052*copysign(abs(sn)**.49,sn)
            x *= 1-.055*exp(-((y-.024)/.009)**2)
            y += .009*max(sn,0)**5 + .0012*sin(a*5+.6) +.0006*sin(a*12)
            vertices.append((x*scale,y*scale,depth+.0004*cos(a*6+.3)))
            uvs.append((x/.105+.5,y/.101+.48))
    faces=[(j*count+i,j*count+(i+1)%count,(j+1)*count+(i+1)%count,(j+1)*count+i)
           for j in range(6) for i in range(count)]
    obj=furniture_mesh('Thin baked crust',vertices,faces,crust,uvs)
    for face in obj.data.polygons:
        face.use_smooth=True
    for end in (0,6):
        ring=vertices[end*count:(end+1)*count]
        part=furniture_mesh('Slice crumb',ring,[tuple(range(count))],crumb,uvs[:count])
        face=part.data.polygons[0]
        if face.normal.y*(1 if end == 0 else -1) < 0:
            face.flip()


def oven_roast():
    """Oven interior, with its fitted enamel baking tray supporting a photographed half-leg."""
    enamel=material('Black vitreous baking enamel','282b2c',.26,.32)
    wire=material('Rack guide polished steel','c1c4c4',.22,.92)
    pan=[]
    for w,d,r,h in ((.413,.338,.017,-.003),(.422,.347,.017,-.002),(.447,.367,.020,.017),
                      (.451,.369,.021,.018),(.452,.370,.022,.0155),(.447,.366,.020,.0135),
                      (.421,.345,.017,-.005)):
        pan.append([(x,h,z) for x,z in round_rect(w,d,r)])
    pressed_sheet('Pressed baking tray with rolled lip',pan,enamel,True)
    for side in (-1,1):
        for h in (.014,.092,.169):
            bent_tube('Oven shelf side guide',[
                [(side*.234,h+.004,-.164),(side*.223,h,-.152),(side*.223,h,.146),
                 (side*.228,h+.002,.16),(side*.234,h+.008,.16)]],.0028,wire,3)
    skin=material('Glazed scored rind','7c4d38',.36,texture='reference/finishes/glazed-rind.jpg')
    meat=material('Carved face of half-leg','bc827c',.69,texture='reference/finishes/roast-cut.jpg')
    count=72
    # A tapered hock grows into the shoulder; the carved end exposes its complete cross section.
    rings=[(-.125,.020),(-.120,.041),(-.099,.062),(-.074,.080),(-.044,.094),
           (-.008,.104),(.033,.110),(.068,.113),(.093,.110),(.115,.106)]
    verts,uv=[],[]
    for j,(x,radius) in enumerate(rings):
        for i in range(count):
            a=2*pi*i/count
            contour=radius*(1+.032*sin(3*a+j*.12)+.019*sin(5*a-.35*j))
            shoulder=j/(len(rings)-1)
            h=max(-.0028,.028+.033*shoulder+contour*.72*sin(a))
            z=contour*.77*cos(a)+.009*shoulder*sin(a)
            verts.append((x*cos(.69)-z*sin(.69),h,x*sin(.69)+z*cos(.69)))
            uv.append(((x+.125)/.24,.50+.475*cos(a)))
    faces=[(j*count+i,j*count+(i+1)%count,(j+1)*count+(i+1)%count,(j+1)*count+i)
           for j in range(len(rings)-1) for i in range(count)]
    obj=furniture_mesh('Glazed half-leg',verts,faces,skin,uv)
    for face in obj.data.polygons:
        face.use_smooth=True
    for start,mat in ((0,skin),(len(verts)-count,meat)):
        ring=verts[start:start+count]
        centre=tuple(sum(v[k] for v in ring)/count for k in range(3))
        cap_uv=[(.5+.48*cos(i*2*pi/count),.5+.48*sin(i*2*pi/count)) for i in range(count)]
        cap=furniture_mesh('Carved end',[*ring,centre],
                           [(i,(i+1)%count,count) for i in range(count)],mat,[*cap_uv,(.5,.5)])
        for face in cap.data.polygons:
            if face.normal.x*(-1 if start == 0 else 1) < 0:
                face.flip()



def sink_and_mixer():
    """Oliveri Apollo AP1416, with a Caroma Liano II pull-out over the larger bowl."""
    steel = appliance_steel('Brushed 304 sink steel', 'c7c9c8', .32, grain=True)
    satin = appliance_steel('Brushed nickel mixer', 'c9cbca', .26)
    seals = material('Mixer joints and waste gaskets', '2c3230', .67)
    deck = box('Inset sink flange', (0,.001,0), (.750,.002,.465), steel, .0008)
    for cx,cz,w,d in ((-.195,.030,.300,.345),(.1675,0,.355,.405)):
        def level(w,d,r,y):
            return [(x,y,z) for x,z in round_rect(w,d,r,cx,cz)]
        # A through-cut in the deck allows the actual deep bowl and basket to be seen.
        cutter = pressed_sheet('Bowl die', [level(w,d,.018,.025),level(w,d,.018,-.025)], steel, True)
        cutout(deck,cutter)
        rows = [level(w+.001,d+.001,.0185,.002),level(w-.004,d-.004,.0185,0),
                level(w-.007,d-.007,.018,-.004),level(w-.014,d-.014,.017,-.173),
                level(w-.020,d-.020,.019,-.182),level(w-.035,d-.035,.020,-.186)]
        drain_z = cz-d*.16
        # The four facets fall to a waste offset towards the rear, as in the pressed sheet.
        from math import atan2
        rim = rows[-1]
        rows.append([(cx+.046*cos(atan2(z-drain_z,x-cx)), -.198,
                      drain_z+.046*sin(atan2(z-drain_z,x-cx))) for x,_,z in rim])
        bowl = pressed_sheet('Rolled bowl and pressed drainboard', rows, steel)
        # Breaks in the base are folded towards the strainer, while the 18 mm side corners roll smoothly.
        for face in bowl.data.polygons:
            if face.index >= (len(rows)-2)*len(rim):
                face.use_smooth = False
        solid = bowl.modifiers.new('Sheet gauge', 'SOLIDIFY')
        solid.thickness = .0012
        profile('Waste collar',(cx,-.198,drain_z),[(0,.048),(.0018,.045),(-.001,.040),(-.007,.034)], steel)
        profile('Dark waste recess',(cx,-.205,drain_z),[(0,.001),(0,.040)], seals)
        profile('Rolled basket rim',(cx,-.198,drain_z),
                [(-.004,.033),(-.002,.037),(.001,.036),(.002,.034),(-.004,.031)], satin)
        # Alternating punched openings leave the dark well visible behind the stainless basket.
        for spoke in range(16):
            a = spoke*2*pi/16
            rod('Strainer spoke',(cx+.012*cos(a),-.202,drain_z+.012*sin(a)),
                (cx+.032*cos(a),-.200,drain_z+.032*sin(a)),.0018,satin,sides=6)
        profile('Lift-out basket button',(cx,-.198,drain_z),
                [(-.006,.0001),(-.006,.014),(-.001,.014),(.001,.011),(.001,.0001)], satin)

    # Installed basket wastes and a 50 mm telescopic connector, visible through the sink doors.
    plastic = material('Moulded polypropylene waste fittings','d5d8d1',.49)
    basket_body = material('Grey underside of basket waste','757976',.46)
    left_x,left_z=-.195,.030-.345*.16
    right_x,right_z=.1675,-.405*.16
    for cx,cz in ((left_x,left_z),(right_x,right_z)):
        profile('Basket waste underside',(cx,-.199,cz),
                [(0,.051),(-.008,.051),(-.009,.046),(-.030,.04),(-.045,.026),(-.049,.026)],basket_body)
        profile('Waste sealing washer',(cx,-.198,cz),[(0,.050),(-.0025,.051)],seals)
        profile('Hand-tight compression nut',(cx,-.246,cz),
                [(0,.031),(-.002,.033),(-.017,.033),(-.019,.031),(-.019,.024)],plastic,24)
    # The secondary bowl connector falls toward the main downpipe.
    bend = .035
    left = [(left_x,-.263,left_z),(left_x,-.281,left_z)]
    for j in range(1,13):
        angle=j*pi/24
        left.append((left_x+bend*(1-cos(angle)), -.281-bend*sin(angle),left_z))
    left.append((right_x,-.33,right_z))
    bent_tube('Double bowl waste branch',[left],.0245,plastic,4)
    collar_a = (left_x+.165,-.323,left_z+(right_z-left_z)*.42)
    rod('Telescopic union ferrule',collar_a,(collar_a[0]+.024,collar_a[1]-.001,collar_a[2]-.003),
        .031,plastic,sides=24)
    # Swivel P-trap, turned towards the rear wall. Smooth bend between the two parallel legs.
    trap_radius=.051
    trap=[(right_x,-.263,right_z),(right_x,-.444,right_z)]
    for j in range(1,25):
        angle=j*pi/24
        run=trap_radius*(1-cos(angle))
        trap.append((right_x-.78*run,-.444-trap_radius*sin(angle),right_z-.626*run))
    back_x,back_z=trap[-1][0],trap[-1][2]
    trap.append((back_x,-.411,back_z))
    for j in range(1,13):
        angle=j*pi/24
        trap.append((back_x,-.411+.037*sin(angle),back_z-.037*(1-cos(angle))))
    trap.append((back_x,-.374,-.30))
    bent_tube('Waste outlet and swivel return bend',[trap],.025,plastic,4)
    for height in (-.276,-.385):
        profile('Moulded inlet union',(right_x,height,right_z),
                [(0,.025),(-.003,.031),(-.020,.031),(-.022,.025)],plastic,24)
    rod('Wall outlet collar',(back_x,-.374,-.270),(back_x,-.374,-.284),.033,plastic,sides=24)

    x0,z0 = -.062,-.186
    # Swivel the 235 mm spout towards the main bowl, clear of the stone and the divider.
    def mixer_point(h, reach):
        return (x0+.64*reach,h,z0+.768375*reach)
    profile('Deck escutcheon',(x0,.002,z0),[(0,.0225),(.003,.0225),(.005,.021),(.006,.018)],satin)
    profile('Cylindrical mixer body',(x0,.006,z0),[(0,.0178),(.004,.018),(.184,.018),(.187,.017),(.192,.016)],satin)
    profile('Swivel bearing',(x0,.198,z0),[(0,.0165),(.002,.0165)],seals)
    path = [mixer_point(.200,0),mixer_point(.301,0)]
    for step in range(37):
        a = pi * step / 36
        path.append(mixer_point(.301+.1175*sin(a),.1175*(1-cos(a))))
    path.append(mixer_point(.276,.235))
    bent_tube('Gooseneck swivel spout',[path],.0115,satin,5)
    tip_x,_,tip_z=mixer_point(0,.235)
    profile('Pull-out nozzle',(tip_x,.228,tip_z),
            [(0,.013),(.002,.014),(.044,.014),(.047,.0126),(.048,.0116)], satin)
    profile('Nozzle docking seal',(tip_x,.275,tip_z),[(0,.0128),(.002,.0128)],seals)
    profile('Recessed aerator',(tip_x,.228,tip_z),[(.0003,.0001),(.0003,.0113)],seals)
    rod('Side cartridge boss',(x0,.110,z0),(x0+.034,.110,z0),.017,satin,sides=36)
    lever=rod('Operating lever',(x0+.033,.118,z0),(x0+.033,.197,z0+.003),.0036,satin,sides=24)
    cap=rod('Cartridge cap',(x0+.034,.110,z0),(x0+.036,.110,z0),.0155,satin,sides=36)
    lever['mechanism']=cap['mechanism']='mixer-lever'


def built_under_dishwasher():
    """Westinghouse WSF6606XA with its worktop removed. Local Z zero is the rear cable-entry sheet."""
    steel = appliance_steel('Dishwasher folded stainless skin','bac0bf',.34,grain=True)
    for node in steel.node_tree.nodes:
        if node.type == 'TEX_IMAGE' and node.image and node.image.name == 'grain.jpg':
            node.image=bpy.data.images.load(str(MODELS/'reference/brushed-steel/appliance-satin.jpg'),check_existing=True)
    lining = appliance_steel('Dishwasher pressed tub','989e9e',.34)
    gasket = material('EPDM tub seal','303535',.85)
    rails = material('Nylon coated basket wire','939899',.37,.34)
    mould = material('Wash dispenser grey polypropylene','8b9290',.48)
    grip = material('Soft blue basket grips','739bad',.50)
    fascia = material('Control panel glass','171c20',.17,.18)
    # Fit in the 600 mm appliance bay; the removable outer worktop is absent.
    box('Insulated rear sheet',(0,.45,.006),(.595,.768,.012),lining,.003)
    for side in (-1,1):
        x = side*.293
        box('Side panel',(x,.45,.292),(.012,.78,.584),steel,.004)
        box('Continuous jamb seal',(side*.278,.49,.542),(.010,.755,.015),gasket,.004)
    box('Tub roof',(0,.874,.273),(.594,.019,.544),lining,.005)
    box('Pressed tub floor',(0,.153,.28),(.58,.021,.535),lining,.009)
    # WSF6606XA pressed stainless tub with drawn returns, embossed back
    # panels and real gauge rails against each sidewall.
    def tub_contour(w,h,z,r):
        return [(x,y,z) for x,y in round_rect(w,h,r,0,.508)]
    pressed_sheet('Tub drawn corner radii',[
        tub_contour(w,h,z,r) for w,h,z,r in (
            (.563,.702,.541,.025),(.552,.693,.523,.029),
            (.550,.686,.505,.031),(.537,.673,.067,.030),
            (.533,.668,.047,.035),(.516,.651,.026,.037),(.493,.628,.020,.039))
    ],lining)
    for x,w in ((-.172,.102),(-.005,.195),(.170,.111)):
        pressed_sheet('Pressed back stiffener',[
            [(px,py,z) for px,py in round_rect(w-dw,.583-dw,r,x,.509)]
            for dw,r,z in ((0,.022,.020),(.009,.019,.024),(.020,.016,.029))
        ],lining,True)
    for side in (-1,1):
        for y in (.214,.536):
            box('Folded basket wheel guide',(side*.266,y,.282),(.017,.016,.442),lining,.003)
    box('Recessed stainless plinth',(0,.087,.547),(.596,.104,.032),steel,.0035)
    for side in (-1,1):
        rod('Adjustable foot',(side*.247,.002,.474),(side*.247,.068,.474),.022,gasket)
    for y in (.219,.553):
        paths=[]
        # Longitudinal runners fold upwards to form the basket sides.
        for i in range(17):
            x=(i-8)*.031
            paths.append([(x,y+.107,.054),(x,y+.013,.058),(x,y,.071),
                          (x,y,.481),(x,y+.013,.496),(x,y+.11,.500)])
        for i in range(11):
            z=.066+.042*i
            paths.append([(-.26,y+.097,z),(-.255,y+.012,z),(-.247,y-.002,z),
                          (.247,y-.002,z),(.255,y+.012,z),(.26,y+.097,z)])
        for high in (.067,.108):
            perimeter=[(x,y+high,z) for x,z in round_rect(.523,.451,.024,0,.276)]
            paths.append(perimeter+[perimeter[0]])
        for x in ((-.190,-.106,-.018,.192) if y<.4 else (-.154,-.059,.066,.152)):
            for i in range(10):
                z=.091+.039*i
                if y<.4 and x>0 and z>.215:
                    continue
                paths.append([(x,y+.003,z),(x+.004,y+.023,z+.004),(x+.016,y+.09,z+.02)])
        bent_tube('Racks, plate tines and rolled basket rims',paths,.0023,rails,1)
        for x in (-.261,.261):
            for z in (.13,.43):
                rod('Rack wheel',(x-.005,y,z),(x+.005,y,z),.014,mould,sides=18)
    for side in (-1,1):
        # Folding stemware ledges perch on each side of the upper rack.
        paths=[]
        for i in range(13):
            z=.122+i*.026
            paths.append([(side*.251,.662,z),(side*.235,.674,z),(side*.165,.688,z)])
        paths.append([(side*.166,.688,.115),(side*.166,.688,.444)])
        bent_tube('Upper basket folding cup shelf',paths,.0026,rails,1)
    box('Upper basket sliding grip',(0,.652,.505),(.128,.030,.014),grip,.005)
    # Moulded lower cutlery insert. The small squares are open through both
    # walls, so the drawers and tub remain visible through the polypropylene.
    basket = material('Perforated cutlery basket','a7abad',.49)
    cx,cz=.116,.343
    bw,bd,bh=.129,.213,.153
    points,faces=[],[]
    def lattice(cols,rows,sample):
        u=[0]
        v=[0]
        for seq,count,web in ((u,cols,.23),(v,rows,.24)):
            for i in range(count):
                seq.extend(((i+web/2)/count,(i+1-web/2)/count))
            seq.append(1)
        offset=len(points)
        points.extend(xyz(sample(a,b)) for b in v for a in u)
        for j in range(len(v)-1):
            for i in range(len(u)-1):
                if i%2 and j%2:
                    continue
                k=offset+j*len(u)+i
                faces.append((k,k+1,k+len(u)+1,k+len(u)))
    for side in (-1,1):
        lattice(9,8,lambda u,v:(cx+(u-.5)*(bw-.009+.009*v),.222+bh*v,cz+side*(bd-.011+.011*v)/2))
        lattice(14,8,lambda u,v:(cx+side*(bw-.009+.009*v)/2,.222+bh*v,cz+(u-.5)*(bd-.011+.011*v)))
    lattice(7,11,lambda u,v:(cx+(u-.5)*bw,.375,cz+(v-.5)*bd))
    mesh=bpy.data.meshes.new('Basket perforations')
    mesh.from_pydata(points,[],faces)
    obj=bpy.data.objects.new('Basket perforations',mesh)
    scene.collection.objects.link(obj)
    finish(obj,obj.name,basket)
    for y in (.227,.374):
        path=[(x,y,z) for x,z in round_rect(bw+.0005,bd+.0005,.007,cx,cz)]
        bent_tube('Basket rim',[path+[path[0]]],.0032,basket,2)
    for z in (cz-.049,cz+.049):
        bent_tube('Cutlery carrier handle', [[
            (cx,.376,z),(cx,.420,z),(cx-.028,.455,z),(cx-.032,.465,z),
            (cx-.026,.471,z),(cx+.026,.471,z),(cx+.032,.465,z),
            (cx+.028,.455,z),(cx,.420,z)
        ]],.0048,grip,2)
    sprayer=box('Spray arm',(0,.184,.265),(.405,.018,.037),mould,.008)
    sprayer.rotation_euler.z=.36
    profile('Pump filter',(0,.163,.266),[(0,.072),(.004,.069),(.005,.018)],gasket)
    # All following metalwork belongs to the hinged assembly, including the handle return.
    cabinet = set(scene.objects)
    pressed_sheet('Recessed inner door pressing',[
        [(x,y,z) for x,y in round_rect(w,h,r,0,.508)]
        for w,h,r,z in ((.571,.714,.012,.566),(.571,.714,.012,.536),
                        (.556,.700,.016,.528),(.538,.682,.022,.528),(.513,.658,.031,.541),
                        (.488,.629,.031,.546))],lining,True)
    for side in (-1,1):
        box('Door rolled gasket land',(side*.278,.513,.533),(.018,.702,.025),lining,.008)
    # The mouth is part of the sheet outline. Keeping the cut in the silhouette also preserves it at low LOD.
    lip_shape = [(-.123,.790),(.123,.790),(.117,.784),(.106,.770),(.099,.762),
                 (.093,.757),(.086,.754),(.076,.752),(.057,.751),(-.057,.751),
                 (-.076,.752),(-.086,.754),(-.093,.757),(-.099,.762),(-.106,.770),(-.117,.784)]
    def cup_plane(profile,z):
        return [(x,y,z) for x,y in profile]
    outline=[(-.297,.144),(.297,.144),(.298,.146),(.298,.788),(.296,.790),
             *lip_shape[1:],lip_shape[0],(-.296,.790),(-.298,.788),(-.298,.146)]
    skin=pressed_sheet('Door skin with drawn grip opening',
                       [cup_plane(outline,.580),cup_plane(outline,.596)],steel,True)
    bevel(skin,.0009,3)
    brushed_cup=appliance_steel('Satin steel inside finger recess','81878a',.41)
    pocket=pressed_sheet('Handle cup drawn into steel',
                         [cup_plane([(x*k,.785+(y-.785)*s) for x,y in lip_shape],z)
                          for k,s,z in ((1,1,.596),(.985,.98,.594),(.958,.90,.588),
                                        (.851,.72,.560),(.820,.67,.554),(.766,.62,.552))],brushed_cup,True)
    # Leave both ends of the recess open at its outer face and close only the back.
    bm=bmesh.new();bm.from_mesh(pocket.data)
    front=[f for f in bm.faces if len(f.verts)>4 and all(abs(v.co.y+.596)<.00001 for v in f.verts)]
    bmesh.ops.delete(bm,geom=front,context='FACES');bm.to_mesh(pocket.data);bm.free()
    box('Folded fascia and upper grip lip',(0,.834,.577),(.596,.084,.042),steel,.004)
    box('Finger return',(0,.791,.584),(.236,.006,.025),steel,.0028)
    box('Control glass',(0,.837,.599),(.272,.061,.006),fascia,.003)
    ink = material('Dishwasher ceramic print','c2c7c6',.49)
    def legend(label,x,y,size,mat=ink,z=.6024):
        curve = bpy.data.curves.new(label,'FONT')
        curve.body,curve.size,curve.align_x = label,size,'CENTER'
        curve.resolution_u = 3
        obj = bpy.data.objects.new(label,curve)
        scene.collection.objects.link(obj)
        obj.location=xyz((x,y,z))
        obj.rotation_euler.x=pi/2
        finish(obj,label,mat)
    legend('Westinghouse',-.211,.834,.009,material('Dishwasher dark chrome badge','616566',.36,.66),.599)
    for x in (-.093,.091):
        for y,height in ((.856,.021),(.832,.013),(.816,.012)):
            box('Capacitive membrane key',(x,y,.6024),(.019,height,.0015),gasket,.001)
    for x,words in ((-.093,('Program','Delay')), (.091,('Option','Select'))):
        for y,label in zip((.8295,.814),words):
            legend(label,x,y,.0034,z=.6034)
    legend('O',-.093,.850,.010,z=.6034)
    legend('>II',.091,.851,.009,z=.6034)
    for x,labels in ((-.069,('Prewash','Eco')) ,(-.046,('Fast','TimeSave')),(-.025,('Delicate','Heavy')),
                     (.041,('Tablet','Hygiene')),(.060,('Upper','Extra rinse')),(.073,('Lower','Extra dry'))):
        for y,label in zip((.833,.819),labels):
            legend(label,x,y,.0036)
    legend('8:88',.009,.832,.019,gasket)
    box('Detergent dispenser tray',(-.10,.67,.532),(.129,.103,.025),mould,.009)
    box('Detergent dispenser sliding lid',(-.112,.672,.516),(.092,.078,.012),mould,.004)
    for y in (.648,.659,.670):
        box('Thumb ridge',(-.125,y,.508),(.044,.002,.003),mould,.001)
    for obj in set(scene.objects)-cabinet:
        obj['mechanism']='dishwasher-door'


def module_shell(isolator):
    # Local metre origin matches DIN_Z.rear in the live board.
    d = {key: value / 1000 for key, value in DIN_PROFILE.items()}
    half, nose_half = d['height'] / 2, d['noseHeight'] / 2
    shoulder, nose = d['shoulderDepth'], d['noseDepth']
    chamfer = d['shoulderChamfer']
    section = [
        (-half, 0), (-half, shoulder - chamfer), (-half + chamfer, shoulder),
        (-nose_half, shoulder), (-nose_half, nose - .0047), (-nose_half + .0026, nose - .001),
        (-nose_half + .0042, nose - .00065), (-.0008, nose - .00065),
        (.0003, nose), (nose_half - .0015, nose), (nose_half, nose - .002), (nose_half, shoulder),
        (half - chamfer, shoulder), (half, shoulder - chamfer), (half, 0),
        (.0177, 0), (.0177, .0027), (-.0177, .0027), (-.0177, 0),
    ]
    n = len(section)
    vertices = [xyz((side * d['width'] / 2, y, z)) for side in (-1, 1) for y, z in section]
    faces = [tuple(reversed(range(n))), tuple(range(n, n * 2))]
    faces += [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
    mesh = bpy.data.meshes.new('Split case')
    mesh.from_pydata(vertices, [], faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    shell = bpy.data.objects.new('Insulating shell with drilled recesses', mesh)
    bpy.context.collection.objects.link(shell)
    finish(shell, shell.name, DEVICE_PC)

    toggle_y = d['toggleY']
    cutout(shell, block_tool((0, toggle_y, nose - .002),
            (d['toggleOpeningWidth'], d['toggleOpeningHeight'], .013), .0014))
    box('Moulded back of rocker well', (0, toggle_y, nose - .0082),
        (d['toggleOpeningWidth'] - .00085, d['toggleOpeningHeight'] - .00085, .0009), DEVICE_SEAM, .00042, segments=1)

    if not isolator:
        cutout(shell, round_tool((d['testX'], d['testY'], nose), .008, d['testSize'] / 2 + .00048))
        well = round_tool((d['testX'], d['testY'], nose - .0027), .0015, d['testSize'] / 2 + .00034)
        finish(well, 'Test plunger well', TUNNEL)

    for side in (-1, 1):
        for x in ([0] if isolator else [-d['terminalOffset'], d['terminalOffset']]):
            r = d['screwRadius'] + (.0005 if isolator else 0)
            screw_y = side * d['screwY']
            cutout(shell, round_tool((x, screw_y, shoulder - .0024), .014, r))
            # The flared mouth leaves a ring of shaded plastic around the recessed head.
            bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=r-.00012, radius2=r+.00065,
                depth=.0023, location=xyz((x, screw_y, shoulder-.0009)), rotation=(pi/2, 0, 0))
            cutout(shell, bpy.context.object)
            # The lip rolls into the counterbore. Intermediate rings let the baked
            # contact falloff stay inside the well even on the low-detail renderer.
            rings = [(r+.00072, .00002), (r+.00053, .00023), (r+.00026, .00013),
                     (r-.00004, -.00053), (r-.00016, -.00145), (r-.00019, -.00225)]
            pressed_sheet('Rolled edge of screw well', [
                [(x+radius*cos(2*pi*j/24), screw_y+radius*sin(2*pi*j/24), shoulder+depth)
                 for j in range(24)] for radius, depth in rings], DEVICE_PC)
            clamp_z = shoulder - d['clampBehindShoulder']
            throat = .0078 if isolator else .0061
            cutout(shell, block_tool((x, side * (half - .004), clamp_z), (throat, .017, .0066)))
            cage_x = throat / 2 - .00045
            for lip in (-1, 1):
                box('Tunnel terminal side wall', (x + lip * cage_x, side * (half - .0055), clamp_z),
                    (.00065, .007, .0054), CLAMP, .00012, segments=1)
            box('Serrated terminal clamp bed', (x, side * (half - .0055), clamp_z - .00255),
                (throat - .001, .007, .00065), CLAMP, .00012, segments=1)
            box('Captive pressure plate', (x, screw_y, clamp_z + .0022),
                (throat - .0013, .00435, .00082), CLAMP, .00028, segments=2)
            shaft = round_tool((x, screw_y, shoulder - .0072), .0058, r * .52)
            finish(shaft, 'Clamp screw shank', TERMINAL_STEEL)
            for tooth in range(4):
                box('Terminal clamp serration', (x, side * (half - .0033 - tooth * .00125), clamp_z - .0021),
                    (throat - .0014, .00038, .00035), CLAMP, .00008, segments=1)
            screw = round_tool((x, screw_y, shoulder - .0042), .0026, r - .00044)
            finish(screw, 'Recessed combination screw', TERMINAL_STEEL)
            angle = (.58 if x >= 0 else -.31) + side * .39
            for dims in ((r * 1.64, .00097, .0022), (.00092, r * 1.17, .0022)):
                drive = block_tool((x, screw_y, shoulder - .0029), dims)
                drive.rotation_euler.y = angle
                cutout(screw, drive)
                floor = box('Drive recess floor', (x, screw_y, shoulder - .00397),
                    (dims[0] * .96, dims[1] * .94, .00011), RECESS_STEEL, .00002, segments=1)
                floor.rotation_euler.y = angle
            bevel(screw, .00024, 2)

    # Case weld lines, small tooling bosses and a clipped-on rail latch are separate parts.
    for side in (-1, 1):
        for y, z in ((.032, .011), (-.032, .012), (.027, .030), (-.027, .031)):
            plug = rod('Housing rivet recess', (side * .00864, y, z), (side * .00893, y, z),
                       .00112, DEVICE_SEAM, sides=12)
            bevel(plug, .00008, 1)
    for side in (-1, 1):
        box('Case weld witness line', (0, side * .045, .015), (.00032, .0011, .024),
            DEVICE_SEAM, .0001, segments=1)
    box('DIN catch slider', (0, -.0404, .0062), (.009, .012, .007), DIN_TAB, .0008, segments=1)
    box('DIN release tool lip', (0, -.0467, .0097), (.011, .0048, .0048), DIN_TAB, .00075, segments=1)
    bevel(shell, .00036, 2)


def module_grip(isolator):
    # The MAX9 product photo shows a drum flowing into a broad curved paddle, with
    # the coloured thumb insert at its lip. Keep the hinge origin shared by both throws.
    grip = GRIP_RED if isolator else GRIP_GREEN
    rod('Rounded rocker drum', (-.0059, 0, 0), (.0059, 0, 0), .0068, DEVICE_PC, sides=40)
    # Cross sections from pivot to fingertip: depth, centre height, half-height and half-width.
    contour = []
    for z, y, h, w in ((.002, .0003, .0043, .0054), (.005, .0001, .0036, .0058),
                        (.008, -.00035, .0027, .0062), (.0098, -.00065, .00245, .0075),
                        (.0114, -.00065, .00235, .00805), (.0122, -.0006, .00205, .00785)):
        ring = round_rect(w*2, h*2, min(.00095,h/2))
        contour.append([(rx, y+ry, z) for rx,ry in ring])
    pressed_sheet('Curved moulded thumb paddle', contour, DEVICE_PC, cap=True)
    box('Coloured grip insert', (0, -.0006, .01222), (.01465, .00305, .00054),
        grip, .00025, segments=3)
    # Two staggered rows of moulded chevrons break up the glossy green face at grazing angles.
    for row in (-1, 1):
        for i in range(5):
            x = (i-2)*.00252 + row*.00035
            y = -.0006 + row*.00067
            for side in (-1, 1):
                ridge = box('Paddle traction chevron', (x+side*.00042,y,.01251),
                    (.00114,.00031,.00020), DEVICE_PC, .00009, segments=1)
                ridge.rotation_euler.y = side * row * .66


def test_plunger():
    r = DIN_PROFILE['testSize'] / 2000
    cap = round_tool((0, 0, 0), .0032, r)
    finish(cap, 'Green test plunger', GRIP_GREEN)
    bevel(cap, .00032, 2)
    box('Test pad stem', (0, -.00012, .001625), (.00035, .00165, .000075), DEVICE_PC, .00002, segments=1)
    box('Test pad crossbar', (0, .00065, .001625), (.00146, .00032, .000075), DEVICE_PC, .00002, segments=1)


def bake_contact_shading(parts, layer_name, radius=.19, strength=.66, bias=.002, flat_area=None):
    """Bake short-range visibility within a rigid assembly for the phone renderer."""
    points = []
    faces = []
    for part in parts:
        mesh = part.data
        offset = len(points)
        points.extend(v.co.copy() for v in mesh.vertices)
        faces.extend(tuple(offset + i for i in poly.vertices) for poly in mesh.polygons)
    surface = BVHTree.FromPolygons(points, faces)
    hemisphere = []
    for i in range(32):
        ring = sqrt((i + .5) / 32)
        azimuth = i * pi * (3 - sqrt(5))
        hemisphere.append((ring * cos(azimuth), ring * sin(azimuth), sqrt(1 - ring * ring)))
    for part in parts:
        mesh = part.data
        colors = mesh.color_attributes.new(name=layer_name, type='BYTE_COLOR', domain='POINT')
        mesh.color_attributes.active_color = colors
        # A shared vertex on a broad flat face must not spread a screw-well shadow
        # across the entire triangle. Those exposed planes receive light in the scene.
        flat = ({i for p in mesh.polygons if p.area > flat_area for i in p.vertices}
                if flat_area is not None else set())
        values = []
        for v in mesh.vertices:
            if v.index in flat:
                values.extend((1, 1, 1, 1))
                continue
            normal = v.normal.normalized()
            tangent = normal.orthogonal().normalized()
            bitangent = normal.cross(tangent)
            start = v.co + normal * bias
            blocked = 0
            for x, y, z in hemisphere:
                distance = surface.ray_cast(start, tangent * x + bitangent * y + normal * z, radius)[3]
                if distance is not None:
                    blocked += 1 - distance / radius
            value = 1 - strength * blocked / len(hemisphere)
            values.extend((value, value, value, 1))
        colors.data.foreach_set('color', values)


def export_asset(name, build, placement):
    before = set(scene.objects)
    build()
    objects = sorted(set(scene.objects) - before, key=lambda obj: obj.name)
    collection = bpy.data.collections.new(name.replace('-', ' ').title())
    scene.collection.children.link(collection)
    for obj in objects:
        collection.objects.link(obj)
        for old in list(obj.users_collection):
            if old != collection:
                old.objects.unlink(obj)

    # Keep the editable components in the blend. Batch evaluated meshes by material in GLB.
    depsgraph = bpy.context.evaluated_depsgraph_get()
    batches = {}
    for obj in objects:
        mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(depsgraph), depsgraph=depsgraph)
        mesh.transform(obj.matrix_world)
        batch = bpy.data.objects.new(obj.name + ' (export)', mesh)
        scene.collection.objects.link(batch)
        batches.setdefault(obj.get('mechanism', mesh.materials[0].name), []).append(batch)
    merged = []
    for mat_name, batch in batches.items():
        bpy.ops.object.select_all(action='DESELECT')
        for obj in batch:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = batch[0]
        if len(batch) > 1:
            bpy.ops.object.join()
        batch[0].name = mat_name
        merged.append(batch[0])
    if name == 'sofa':
        bake_contact_shading(merged, 'Upholstery contact')
    if name in ('rcbo-body', 'isolator-body'):
        bake_contact_shading(merged, 'Terminal well contact', radius=.009, strength=.88,
                             bias=.00014, flat_area=.000009)
    if name == 'dishwasher':
        door = next(part for part in merged if part.name == 'dishwasher-door')
        bake_contact_shading([part for part in merged if part != door], 'Tub contact', .42, .85, .0005)
        bake_contact_shading([door], 'Door contact', .085, .85, .0003)
    bpy.ops.object.select_all(action='DESELECT')
    for obj in merged:
        obj.select_set(True)
    image_format = 'JPEG' if name in ('kitchen-island', 'sofa', 'hardwood-floor', 'publications-shelf',
                                        'dining-table', 'dining-chair', 'coffee-table') else 'AUTO'
    compress_geometry = name in ('sofa', 'portfolio-tablet', 'portfolio-hardware', 'publications-shelf',
                                 'window-curtain', 'window-joinery', 'room-mouldings', 'kitchen-island',
                                 'dining-table', 'dining-chair', 'coffee-table', 'rcbo-body', 'isolator-body',
                                 'rcbo-toggle', 'isolator-toggle', 'rcbo-test', 'board-door')
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT / (name + '.glb')), export_format='GLB',
                              use_selection=True, export_vertex_color='ACTIVE',
                              export_meshopt_compression_enable=compress_geometry,
                              export_image_format=image_format, export_image_quality=85)
    for obj in merged:
        bpy.data.objects.remove(obj, do_unlink=True)
    for obj in objects:
        obj.location += Vector(xyz(placement))


ASSETS = (
    ('casserole', casserole, (1.83,.94,.3)),
    ('bread-slice', bread_slice, (4.08,1.1,.34)),
    ('oven-roast', oven_roast, (1.83,.36,.42)),
    ('sink-mixer', sink_and_mixer, (.68,.93,.30)),
    ('dishwasher', built_under_dishwasher, (3.33,0,.0527)),
    ('hardwood-floor', hardwood_floor, (0, 0, 0)),
    ('kitchen-island', island, (2.67, 0, 2.15)),
    ('dining-table', dining, (6.85, 0, 2.6)),
    ('dining-chair', chair, (6.46, 0, 3.27)),
    ('sofa', sofa, (2.855, 0, 4.5)),
    ('coffee-table', coffee, (2.92, 0, 5.657)),
    ('media-console', console, (2.92, 0, 6.78)),
    ('pendant', pendant, (2.23, 2.7, 2.15)),
    ('potted-gum', gum, (7.76, 0, 5.95)),
    ('board-door', board_door, (0, 1.5, 5.35)),
    ('rcbo-body', lambda: module_shell(False), (7.16, .9, 6.9)),
    ('isolator-body', lambda: module_shell(True), (7.08, .9, 6.9)),
    ('rcbo-toggle', lambda: module_grip(False), (7.16, .885, 7.015)),
    ('isolator-toggle', lambda: module_grip(True), (7.08, .885, 7.015)),
    ('rcbo-test', test_plunger, (7.18, .925, 7.015)),
    ('portfolio-tablet', portfolio_tablet, (6.51, .77, 2.6)),
    ('portfolio-hardware', portfolio_hardware, (3.01, .399, 5.607)),
    ('publications-shelf', publication_shelf, (6.62, 1.16, 6.84)),
    ('window-joinery', window_joinery, (0, 0, 0)),
    ('room-mouldings', room_mouldings, (0, 0, 0)),
    ('window-curtain', window_curtain, (7.84, 2.44, 5.55)),
)

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--asset', action='append', choices=[name for name, _, _ in ASSETS],
                    help='Export a specific asset. Repeat to export more than one.')
requested = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []).asset
for name, build, placement in ASSETS:
    if not requested or name in requested:
        export_asset(name, build, placement)

bpy.ops.outliner.orphans_purge(do_recursive=True)
bpy.ops.file.pack_all()
bpy.context.preferences.filepaths.save_version = 0
source = SOURCE.with_name('learning-house-selected.blend') if requested else SOURCE
bpy.ops.wm.save_as_mainfile(filepath=str(source), compress=True)
