"""Build an articulated refrigerator in Blender using the WHE6170SB product photographs.

Dimensions from Westinghouse's installation drawing: 913 × 750 × 1782 mm.
Coordinates below use X, height and depth in metres, with the front facing +depth.
"""

from pathlib import Path
from math import pi, cos, sin

import bmesh
import bpy


ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "public/models/learning-room/optimized/reference/fridge.glb"
CACHE = ROOT / ".cache/room-reference/fridge-rig.blend"
HINGE_DEPTH = 0.671


def xyz(x, h, d):
    return (x, -d, h)


def material(name, color, roughness, metal=0.0, alpha=1.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1.0)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Alpha"].default_value = alpha
    if alpha < 1:
        mat.surface_render_method = "BLENDED"
    return mat


def surface_map(mat, file, channel, strength=None):
    nodes = mat.node_tree.nodes
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(str(OUTPUT.parent / file), check_existing=True)
    tex.image.colorspace_settings.name = "sRGB" if channel == "Base Color" else "Non-Color"
    source = tex.outputs["Color"]
    if channel == "Normal":
        bump = nodes.new("ShaderNodeNormalMap")
        bump.inputs["Strength"].default_value = strength
        mat.node_tree.links.new(source, bump.inputs["Color"])
        source = bump.outputs["Normal"]
    mat.node_tree.links.new(source, nodes.get("Principled BSDF").inputs[channel])


def locate(name, x=0.0, h=0.0, d=0.0):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.location = xyz(x, h, d)
    return obj


def bevel(obj, radius):
    if radius:
        edge = obj.modifiers.new("Tool radius", "BEVEL")
        edge.width = radius
        edge.segments = 3
        normals = obj.modifiers.new("Weighted rolled-edge normals", "WEIGHTED_NORMAL")
        normals.keep_sharp = True
        for p in obj.data.polygons:
            p.use_smooth = True


def box(name, root, mat, x, h, d, w, tall, deep, edge=0.004):
    bpy.ops.mesh.primitive_cube_add(size=1)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = (w, deep, tall)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.parent = root
    obj.location = xyz(x, h, d)
    if mat:
        obj.data.materials.append(mat)
    bevel(obj, edge)
    return obj


def pocket(panel, root, name, x, h, w, tall, back, front, radius):
    cutter = box(name, root, None, x, h, (back + front) / 2, w, tall, front - back, radius)
    op = panel.modifiers.new(name, "BOOLEAN")
    op.operation = "DIFFERENCE"
    op.object = cutter
    panel.modifiers.move(len(panel.modifiers) - 1, 0)
    bpy.context.view_layer.objects.active = panel
    bpy.ops.object.modifier_apply(modifier=op.name)
    bpy.data.objects.remove(cutter, do_unlink=True)


def loft(name, root, mat, rings, edge=0, open_first=False):
    n = len(rings[0])
    faces = [
        (i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j)
        for i in range(len(rings) - 1)
        for j in range(n)
    ]
    if not open_first:
        faces.append(tuple(reversed(range(n))))
    faces.append(tuple((len(rings) - 1) * n + j for j in range(n)))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([v for ring in rings for v in ring], [], faces)
    edit = bmesh.new()
    edit.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(edit, faces=list(edit.faces))
    edit.to_mesh(mesh)
    edit.free()
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = root
    obj.data.materials.append(mat)
    bevel(obj, edge)
    return obj


def cabinet():
    root = locate("case")
    for side in (-1, 1):
        box(
            "Powder-coated cabinet side",
            root,
            chassis,
            side * 0.432,
            0.899,
            0.314,
            0.043,
            1.708,
            0.622,
            0.006,
        )
        box("Cabinet magnetic strike", root, liner, side * 0.417, 0.898, 0.623, 0.031, 1.695, 0.037, 0.0045)
        box("Freezer liner side", root, liner, side * 0.403, 0.441, 0.365, 0.014, 0.766, 0.524, 0.009)
        box("Covered pintle hinge", root, chassis, side * 0.410, 1.769, 0.636, 0.084, 0.026, 0.114, 0.009)
        box("Levelling foot", root, recess, side * 0.362, 0.022, 0.534, 0.061, 0.044, 0.065, 0.007)
        for y in (0.267, 0.601):
            box(
                "Drawer slide outer channel",
                root,
                edge_metal,
                side * 0.389,
                y,
                0.359,
                0.017,
                0.022,
                0.474,
                0.002,
            )
    # Leave the fixed back 2 mm from the placement origin at the cable-grommet contact.
    box("Cabinet back sheet", root, chassis, 0, 0.905, 0.039, 0.878, 1.690, 0.074, 0.006)
    box("Finished cabinet top", root, chassis, 0, 1.739, 0.3135, 0.908, 0.034, 0.623, 0.007)
    # The refrigerator liner is one deep-drawn tub. Continuous radii wrap the
    # sidewalls into the roof and back, with a step at the magnetic strike.
    tub = []
    for w, height, d, r in (
        (.841, .881, .639, .010), (.818, .863, .635, .012),
        (.797, .846, .622, .015), (.793, .842, .600, .017),
        (.790, .840, .549, .019), (.783, .834, .364, .022),
        (.772, .823, .189, .029), (.768, .819, .166, .030),
        (.758, .809, .152, .032), (.733, .784, .142, .034),
        (.704, .755, .139, .036),
    ):
        tub.append([xyz(px, 1.265 + py, d) for px, py in rounded_rect(w, height, r)])
    shell = loft("Single-piece drawn food compartment", root, liner, tub, open_first=True)
    for face in shell.data.polygons:
        if face.normal.y > 0 and len(face.vertices) > 4:
            face.flip()
        face.use_smooth = len(face.vertices) == 4
    # Darken the curved corners and deep returns, where the diffuse sky cannot reach.
    colors = shell.data.color_attributes.new(name="Cavity", type="BYTE_COLOR", domain="POINT")
    shell.data.color_attributes.active_color = colors
    for v in shell.data.vertices:
        x, depth, y = v.co.x, -v.co.y, v.co.z
        corner = min(1, abs(x) / .39) ** 5 * min(1, abs(y - 1.265) / .42) ** 5
        falloff = min(1, max(0, (.63 - depth) / .48))
        value = 1 - .15 * falloff - .21 * corner
        colors.data[v.index].color = (value, value, value, 1)
    box("Overhead LED lens", root, diffuser, 0.070, 1.675, 0.414, 0.286, 0.009, 0.051, 0.004)
    box("Freezer back liner", root, liner, 0, 0.431, 0.106, 0.807, 0.747, 0.031, 0.012)
    for y, thickness in ((0.820, 0.046), (0.553, 0.028), (0.068, 0.032)):
        box("Insulated compartment floor", root, liner, 0, y, 0.357, 0.811, thickness, 0.532, 0.008)
    box("Compressor plinth", root, chassis, 0, 0.040, 0.310, 0.862, 0.069, 0.584, 0.009)
    for x in (-0.112, 0, 0.112):
        box("Lower ventilation slot", root, recess, x, 0.040, 0.602, 0.091, 0.010, 0.008, 0.003)
    cover = loft("Drawn evaporator manifold", root, liner, [
        [xyz(.061+px,1.429+py,d) for px,py in rounded_rect(w,h,r)]
        for w,h,d,r in ((.591,.352,.139,.020),(.587,.348,.144,.022),(.567,.328,.152,.025))
    ])
    for face in cover.data.polygons:
        face.use_smooth = len(face.vertices) == 4
    box("Cooling manifold lid", root, liner, 0.042, 1.450, 0.157, 0.124, 0.061, 0.014, 0.006)
    lettering(root, "DUAL COOLING", trim_dark, 0.042, 1.451, 0.1644, 0.057, 0.0065)
    for x in (-0.114, 0.157):
        for y in (1.215, 1.234, 1.372, 1.389):
            box("Return air louvre", root, trim_dark, x, y, 0.153, 0.063, 0.005, 0.004, 0.002)
            box("Louvre upper lip", root, liner, x, y+.005, .154, .066,.006,.009,.002)
    box("Insulated ice maker", root, liner, -0.295, 1.555, 0.352, 0.192, 0.274, 0.357, 0.012)
    box("Removable ice bin face", root, liner, -0.295, 1.521, 0.535, 0.190, 0.275, 0.021, 0.008)
    lettering(root, "ICE MAKER", trim_dark, -0.294, 1.44, 0.546, 0.038, 0.0055)
    for side in (-1, 1):
        box("Side lamp housing", root, trim, side * 0.391, 1.347, 0.475, 0.014, 0.598, 0.030, 0.005)
        box("Side LED diffuser", root, diffuser, side * 0.383, 1.347, 0.475, 0.003, 0.580, 0.019, 0.001)
    for x in (-0.377, -0.095, 0.375):
        box("Shelf indexing strip", root, trim, x, 1.312, 0.168, 0.012, 0.48, 0.009, 0.002)
        for level in range(10):
            box(
                "Adjustable shelf notch",
                root,
                recess,
                x,
                1.11 + 0.042 * level,
                0.173,
                0.004,
                0.010,
                0.002,
                0.001,
            )
    for y in (1.033, 1.215, 1.372):
        # Leave clearance for the bottle bin below and the shallower upper door bins when shut.
        front = 0.473 if y == 1.033 else 0.501
        depth = front - 0.162
        mid = front - depth / 2
        for x, w in ((-0.245, 0.290), (0.145, 0.481)):
            box("Split spill-safe glass shelf", root, glass, x, y, mid, w, 0.005, depth, 0.002)
            box("Shelf rim return", root, liner, x - w / 2, y - 0.004, mid, 0.008, 0.016, depth, 0.003)
            box("Shelf front band", root, edge_metal, x, y, front, w, 0.010, 0.011, 0.003)
            box(
                "Polished green glass edge",
                root,
                glass_edge,
                x,
                y + 0.006,
                front - 0.006,
                w - 0.009,
                0.002,
                0.005,
                0.001,
            )
    for x, w in ((-0.250, 0.278), (0.145, 0.481)):
        tray("Clear humidity crisper", root, clear_bin, x, 0.854, 0.324, w, 0.160, 0.360, 0.0032)
        box("Crisper moulded grip", root, pull_metal, x, 1.009, 0.502, w - 0.005, 0.020, 0.014, 0.004)
        for side in (-1,1):
            box("Crisper returned handle end", root, pull_metal, x+side*(w/2-.008), 1.009, .469, .012,.019,.068,.004)
        box("Crisper clear bottom bead",root,glass_edge,x,.862,.495,w-.027,.004,.005,.0015)
        for y in (0.874, 0.882):
            box(
                "Moulded crisper stiffening rib",
                root,
                clear_bin,
                x,
                y,
                0.498,
                w - 0.030,
                0.0018,
                0.0025,
                0.0008,
            )
        lettering(root, "FRESH SEAL", trim_dark, x, 0.923, 0.502, 0.060, 0.006)
    return root


def rounded_rect(width, height, radius):
    a, b = width / 2 - radius, height / 2 - radius
    return [
        (x + radius * cos((angle + j * 22.5) * pi / 180), y + radius * sin((angle + j * 22.5) * pi / 180))
        for x, y, angle in ((a, b, 0), (-a, b, 90), (-a, -b, 180), (a, -b, 270))
        for j in range(5)
    ]


def tray(name, root, mat, x, h, d, w, tall, depth, wall):
    """Moulded open bin with an actual thickness, bottom radius and tapered return lip."""
    rings = [
        [xyz(x + px, h + y, d + pz) for px, pz in rounded_rect(w - dw, depth - dw, r)]
        for dw, y, r in (
            (0.018, 0, 0.017),
            (0, tall - 0.005, 0.021),
            (0, tall, 0.021),
            (wall * 2, tall, 0.018),
            (wall * 2 + 0.016, wall, 0.014),
        )
    ]
    return loft(name, root, mat, rings, 0.001)


def front_grain(obj):
    layer = obj.data.uv_layers.active or obj.data.uv_layers.new()
    for loop in obj.data.loops:
        v = obj.data.vertices[loop.vertex_index].co
        layer.data[loop.index].uv = (v.x * 3.2 + v.y * 1.9, v.z * 3.2)


def rolled_section(name, root, mat, left, right, section, edge):
    """Sweep a sheet section across a shallow crown and close both end returns."""
    rings = []
    for u in sorted({i / 24 for i in range(25)} | {.002,.007,.016,.984,.993,.998}):
        rings.append([xyz(left + (right - left) * u, h, d) for h, d in section(u)])
    obj = loft(name, root, mat, rings, edge)
    front_grain(obj)
    return obj


def pressed_skin(root, left, right, bottom, top, drawer=False):
    def profile(u):
        crown = 4 * u * (1 - u)
        edge_roll = max(0, 1 - min(u,1-u)/.018) ** 2
        face = 0.068 + (0.010 if drawer else 0.008) * crown - .003 * edge_roll
        hem = bottom + (0.008 if drawer else 0.0015) * (1 - crown)
        height = top - hem
        return [
            (hem + 0.009, -0.038),
            (hem + 0.0015, -0.030),
            (hem, face - 0.007),
            (hem + 0.0015, face - 0.002),
            (hem + 0.006, face),
            (hem + height * .08, face+.0016),
            (hem + height * .22, face+.0032),
            (hem + height * .48, face+.0045),
            (hem + height * .72, face+.0037),
            (hem + height * .91, face+.0018),
            (top - 0.005, face),
            (top - 0.001, face - 0.002),
            (top, face - 0.005),
            (top, -0.033),
            (top - 0.005, -0.038),
        ]

    return rolled_section(
        "Folded stainless skin with pressed crown", root, steel, left, right, profile, 0.0018
    )


def drawer_channel(root, top):
    # Two independent folded edges surround the finger space. The upper cowl
    # overhangs the black back of the channel so the mouth stays legible in sun.
    def bottom_lip(u):
        front = 0.067 + 0.011 * 4 * u * (1 - u)
        scallop = 0.006 * min(1, max(0, (0.37 - abs(u - 0.5)) * 15))
        lip = top - 0.035 - scallop
        return [
            (top - 0.047, -0.018),
            (top - 0.047, front - 0.002),
            (lip - 0.002, front),
            (lip, front - 0.002),
            (lip, front - 0.007),
            (lip - 0.003, front - 0.012),
            (top - 0.041, front - 0.022),
            (top - 0.039, 0.009),
            (top - 0.038, -0.018),
        ]

    def upper_cowl(u):
        front = 0.052 + 0.010 * 4 * u * (1 - u)
        # The manufacturer's front view shows the broad, rolled aluminium pull
        # facing the room. The finger space is behind its underslung lip.
        return [
            (top - 0.001, -0.037),
            (top - 0.001, front - 0.009),
            (top - 0.003, front - 0.003),
            (top - 0.007, front),
            (top - 0.013, front + 0.001),
            (top - 0.021, front),
            (top - 0.026, front - 0.003),
            (top - 0.028, front - 0.008),
            (top - 0.027, front - 0.012),
            (top - 0.022, front - 0.015),
            (top - 0.010, front - 0.019),
            (top - 0.007, -0.037),
        ]

    rolled_section(
        "Silver radius below the finger well", root, pull_metal, -0.431, 0.431, bottom_lip, 0.0012
    )
    rolled_section("Overhanging silver thumb cap", root, pull_metal, -0.423, 0.423, upper_cowl, 0.0009)

    def finger_well(u):
        return [
            (top - 0.039, 0.036),
            (top - 0.039, -0.032),
            (top - 0.007, -0.032),
            (top - 0.007, 0.030),
            (top - 0.011, 0.024),
            (top - 0.014, 0.018),
            (top - 0.030, 0.018),
            (top - 0.035, 0.021),
        ]

    rolled_section("Recessed graphite finger space", root, rubber, -0.432, 0.432, finger_well, 0.002)
    for side in (-1, 1):
        x0, x1 = sorted((side * 0.431, side * 0.454))

        # The return drops towards the front tip and folds into the lower rim.
        def end_return(u):
            d = 0.067
            return [
                (top - 0.045, -0.033),
                (top - 0.045, d),
                (top - 0.039, d),
                (top - 0.036, d - 0.003),
                (top - 0.026, d - 0.012),
                (top - 0.006, 0.049),
                (top - 0.001, 0.043),
                (top - 0.001, -0.033),
            ]

        rolled_section("Graphite die-cast channel return", root, rubber, x0, x1, end_return, 0.002)


def lettering(root, label, mat, x, h, d, w, tall, on_top=False):
    """Original pad-printed markings at the physical scale of the control fascia."""
    font = bpy.data.curves.new("Printed legend", "FONT")
    font.body = label
    font.align_x = "CENTER"
    font.align_y = "CENTER"
    font.resolution_u = 2
    obj = bpy.data.objects.new(label, font)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.ops.object.convert(target="MESH")
    xx = [v.co.x for v in obj.data.vertices]
    yy = [v.co.y for v in obj.data.vertices]
    obj.scale = (w / (max(xx) - min(xx)), tall / (max(yy) - min(yy)), 1.0)
    obj.rotation_euler.x = 0 if on_top else pi / 2
    obj.location = xyz(x, h, d)
    obj.parent = root
    obj.data.materials.append(mat)


def dispenser(root, panel, x):
    y, w, h = 0.323, 0.234, 0.420
    pocket(panel, root, "Stamped dispenser opening", x, y, w, h, -0.033, 0.143, 0.005)
    rings = []
    for dw, dh, d, r in (
            (0.001, 0.001, 0.0775, 0.0055),
            (-0.006, -0.006, 0.078, 0.005),
            (-0.011, -0.014, 0.069, 0.005),
            (-0.019, -0.019, 0.049, 0.009),
            (-0.026, -0.027, 0.018, 0.015),
            (-0.039, -0.035, -0.010, 0.021),
            (-0.052, -0.047, -0.015, 0.024),
            (-0.065, -0.068, -0.016, 0.020),
            (-0.095, -0.103, -0.016, 0.018),
            (-0.165, -0.260, -0.016, 0.013),
        ):
        ring = rounded_rect(w + dw, h + dh, r)
        points = []
        for i, (ax, ay) in enumerate(ring):
            bx, by = ring[(i+1)%len(ring)]
            for t in (0, .25, .5, .75):
                points.append(xyz(x+ax*(1-t)+bx*t,y+ay*(1-t)+by*t,d))
        rings.append(points)
    well = loft("Tapered satin dispenser bowl", root, bowl_metal, rings, 0, open_first=True)
    # This shell has its front opening exposed to the viewer.
    for polygon in well.data.polygons:
        polygon.use_smooth = len(polygon.vertices) == 4
        if polygon.normal.y > 0.9 and len(polygon.vertices) > 10:
            polygon.flip()
    # Self-occlusion of the deep stamping, including the narrow overhang
    # under the control fascia. It is fixed to the moving metal shell.
    colors = well.data.color_attributes.new(name="Cavity",type="BYTE_COLOR",domain="POINT")
    well.data.color_attributes.active_color = colors
    for v in well.data.vertices:
        deep = max(0,min(1,(.076+v.co.y)/.085))
        side = min(1,abs(v.co.x-x)/.10)
        canopy = max(0,min(1,(v.co.z-.356)/.028))
        value = 1 - deep * (.46 + .28*side**2 + .13*canopy)
        colors.data[v.index].color = (value,value,value,1)
    box("Bonded platinum control glass", root, fascia, x, 0.4655, 0.074, 0.226, 0.127, 0.010, 0.003)
    box("Lower bevel of touch panel", root, edge_metal, x, 0.398, 0.069, 0.226, 0.008, 0.016, 0.002)
    for dx, value in ((-0.041, "-18°"), (0.043, "4°")):
        lettering(root, value, indicator, x + dx, 0.489, 0.0794, 0.027, 0.014)
    for dx, words in ((-0.084, "FREEZER"), (0.084, "FRIDGE")):
        lettering(root, words, recess, x + dx, 0.461, 0.0794, 0.028, 0.0048)
    for dx, symbol in ((-.065,"−"),(-.016,"+"),(.017,"−"),(.069,"+")):
        lettering(root, symbol, recess, x + dx, 0.489, 0.0794, 0.006, 0.005)
    for dx, words in (
        (-0.084, "LOCK"),
        (-0.034, "WATER"),
        (0.014, "CUBED"),
        (0.059, "CRUSHED"),
        (0.092, "LIGHT"),
    ):
        lettering(root, words, recess, x + dx, 0.416, 0.0794, 0.030 if len(words) > 4 else 0.022, 0.0044)
    box("Actuator surround", root, recess, x, 0.255, -0.006, 0.089, 0.246, 0.019, 0.009)
    # Pressed return and raised thumb pad catch light across the recess shown in the detail photograph.
    def paddle_section(u):
        crown=.0024*4*u*(1-u)
        return [(.143,-.004),(.137,.001),(.139,.008+crown),(.148,.014+crown),
                (.343,.011+crown),(.360,.006+crown),(.363,.001),(.360,-.005)]
    rolled_section("Crowned dispense paddle",root,edge_metal,x-.0365,x+.0365,paddle_section,.002)
    box("Water paddle finger plate", root, bowl_metal, x, 0.301, 0.015, 0.050, 0.087, 0.005, 0.005)
    box("Dispensing head canopy", root, trim_dark, x, .389, .034, .132,.024,.061,.006)
    box("Valve nozzle ferrule", root, edge_metal, x, 0.375, 0.032, 0.043, 0.011, 0.033, 0.005)
    box("Drip grid insert", root, recess, x, 0.123, 0.024, 0.200, 0.006, 0.065, 0.003)
    for i in range(13):
        box(
            "Removable drip grid rib",
            root,
            trim_dark,
            x + (i - 6) * 0.0145,
            0.127,
            0.026,
            0.0026,
            0.003,
            0.055,
            0.001,
        )


def door(side):
    left, right = (-0.4565, -0.101) if side == -1 else (-0.090, 0.4565)
    pivot = side * 0.443
    root = locate("door-left" if side == -1 else "door-right", x=pivot, h=0.815, d=HINGE_DEPTH)
    left -= pivot
    right -= pivot
    x, width = (left + right) / 2, right - left
    panel = pressed_skin(root, left, right, 0.008, 0.964)
    # The meeting stiles have a dark polymer return inside the folded outer steel.
    meeting_edge = right if side == -1 else left
    box(
        "Graphite edge behind rolled centre stile",
        root,
        rubber,
        meeting_edge,
        0.485,
        0.015,
        0.003,
        0.951,
        0.100,
        0.0014,
    )
    if side == -1:
        box(
            "Flexible full-height centre seal",
            root,
            rubber,
            right + 0.005,
            0.484,
            0.041,
            0.014,
            0.958,
            0.027,
            0.003,
        )
    # The finger return lies beneath the leading edge of the uninterrupted skin.
    box("Undercut door grip", root, rubber, x, 0.004, 0.023, width - 0.012, 0.030, 0.058, 0.005)
    box("Rounded grip return", root, edge_metal, x, 0.0105, 0.060, width - 0.024, 0.006, 0.018, 0.002)
    if side == -1:
        dispenser(root, panel, x)
        front_grain(panel)
    else:
        lettering(root, "Westinghouse", badge, right - 0.084, 0.901, 0.075, 0.074, 0.010)
    box(
        "Vacuum-formed insulated door liner",
        root,
        liner,
        x,
        0.480,
        -0.039,
        width - 0.027,
        0.922,
        0.044,
        0.014,
    )
    for y in (0.031, 0.930):
        box("Magnetic seal bellows", root, rubber, x, y, -0.056, width - 0.018, 0.015, 0.016, 0.006)
    for ex in (left + 0.013, right - 0.013):
        box("Magnetic seal bellows", root, rubber, ex, 0.481, -0.056, 0.014, 0.902, 0.016, 0.005)
        box(
            "Moulded bin rack",
            root,
            liner,
            ex + (x - ex) * 0.075,
            0.455,
            -0.075,
            0.015,
            0.816,
            0.032,
            0.006,
        )
    if side == -1:
        box("Ice chute enclosure", root, liner, x, 0.500, -0.084, width - 0.084, 0.315, 0.092, 0.021)
        box("Upper chute coupling", root, rubber, x, 0.653, -0.090, 0.082, 0.026, 0.075, 0.011)
        bins = ((0.068, 0.113, 0.089), (0.265, 0.073, 0.075))
    else:
        bins = ((0.062, 0.133, 0.116), (0.354, 0.100, 0.076), (0.516, 0.088, 0.071),
                (0.633, 0.086, 0.073), (0.787, 0.081, 0.080))
    for y, depth, tall in bins:
        w = width - 0.067 if y != 0.516 else width * 0.56
        centre = x if y != 0.516 else x + width * 0.17
        tray("Tapered door bin", root, clear_bin, centre, y, -0.060 - depth / 2, w, tall, depth, 0.003)
        for side_x in (-1,1):
            box("Moulded strap mounting lug",root,liner,centre+side_x*(w/2-.006), y+tall-.014,
                -.080,.012,.032,.042,.004)
            box("Retaining rail bent side return",root,pull_metal,centre+side_x*(w/2-.004),
                y+tall-.008,-.060-depth/2,.006,.013,depth-.015,.002)
        box("Thick transparent front bead",root,glass_edge,centre,y+.006,-.060-depth+.008,
            w-.026,.004,.006,.0015)
        box(
            "Satin retaining rail",
            root,
            edge_metal,
            centre,
            y + tall - 0.008,
            -0.060 - depth,
            w - 0.011,
            0.013,
            0.006,
            0.002,
        )
    if side == 1:
        box(
            "Articulating centre mullion",
            root,
            trim,
            left + 0.015,
            0.477,
            -0.060,
            0.029,
            0.877,
            0.029,
            0.006,
        )
    return root


def drawer(name, bottom, top, travel_depth, tall):
    root = locate(name, h=(bottom + top) / 2, d=HINGE_DEPTH)
    h = (top - bottom) / 2
    pressed_skin(root, -0.4545, 0.4545, -h, h - 0.040, drawer=True)
    drawer_channel(root, h)
    box("Seal behind drawer bottom hem", root, rubber, 0, -h + 0.001, 0.037, 0.882, 0.018, 0.023, 0.003)
    if name == "drawer-upper":
        box("Convertible drawer controls", root, fascia, 0, h - 0.0004, -0.002, 0.182, 0.003, 0.037, 0.0015)
        lettering(
            root,
            "FREEZER    MEAT    DELI    DRINKS",
            recess,
            0,
            h + 0.0014,
            -0.002,
            0.151,
            0.0055,
            on_top=True,
        )
    box("Insulated drawer liner", root, liner, 0, -0.007, -0.031, 0.840, h * 2 - 0.072, 0.044, 0.010)
    box("Drawer magnetic seal", root, rubber, 0, h - 0.023, -0.049, 0.841, 0.009, 0.017, 0.003)
    tray("Moulded freezer bin", root, liner, 0, -h + 0.036, -0.313, 0.739, tall, travel_depth, 0.010)
    for side in (-1, 1):
        box(
            "Ball-bearing slide",
            root,
            edge_metal,
            side * 0.379,
            -h + 0.059,
            -0.298,
            0.016,
            0.024,
            0.502,
            0.003,
        )
    if name == "drawer-lower":
        tray("Upper freezer basket", root, clear_bin, 0, 0.063, -0.267, 0.688, 0.096, 0.380, 0.006)
    else:
        box("Convertible drawer divider", root, liner, -0.013, -0.007, -0.316, 0.014, 0.118, 0.443, 0.005)
    return root


def pack_sections(sections):
    """Merge evaluated parts within each moving assembly, preserving its authored pivot."""
    graph = bpy.context.evaluated_depsgraph_get()
    for root in sections:
        meshes = [obj for obj in root.children if obj.type == "MESH"]
        for obj in meshes:
            data = bpy.data.meshes.new_from_object(obj.evaluated_get(graph))
            if root.name in ("case","door-left") and not data.color_attributes:
                white = data.color_attributes.new(name="Cavity", type="BYTE_COLOR", domain="POINT")
                data.color_attributes.active_color = white
                white.data.foreach_set("color", [1.0] * (4 * len(data.vertices)))
            obj.modifiers.clear()
            obj.data = data
        bpy.ops.object.select_all(action="DESELECT")
        for obj in meshes:
            obj.select_set(True)
        # A label can be first alphabetically. Its nonuniform letter scaling would
        # distort the entire assembly's exported normals if it became the join origin.
        anchor = bpy.data.objects.new(root.name + " batch", bpy.data.meshes.new(root.name + " batch"))
        bpy.context.collection.objects.link(anchor)
        anchor.parent = root
        anchor.select_set(True)
        bpy.context.view_layer.objects.active = anchor
        bpy.ops.object.join()
        bpy.context.object.name = f"{root.name} geometry"
        bpy.context.object.data.name = f"{root.name} geometry"


def generate():
    global \
        steel, \
        chassis, \
        liner, \
        trim, \
        edge_metal, \
        rubber, \
        recess, \
        trim_dark, \
        glass, \
        glass_edge, \
        clear_bin, \
        diffuser, \
        indicator, \
        fascia, \
        badge, \
        pull_metal, \
        bowl_metal
    bpy.ops.wm.read_factory_settings(use_empty=True)
    steel = material("Fingerprint-resistant brushed stainless", (0.65, 0.67, 0.67), 0.37, 0.90)
    shader = steel.node_tree.nodes.get("Principled BSDF")
    anisotropy = shader.inputs.get("Anisotropic") or shader.inputs["Anisotropic IOR Level"]
    anisotropy.default_value = 0.55
    shader.inputs["Coat Weight"].default_value = 0.09
    shader.inputs["Coat Roughness"].default_value = 0.39
    surface_map(steel, "brushed-steel/appliance-satin.jpg", "Base Color")
    surface_map(steel, "brushed-steel/normal.jpg", "Normal", 0.23)
    surface_map(steel, "brushed-steel/satin-roughness.jpg", "Roughness")
    chassis = material("Graphite powder-coat", (0.077, 0.085, 0.088), 0.46, 0.22)
    liner = material("Thermoformed satin ABS liner", (0.77, 0.80, 0.79), 0.36)
    surface_map(liner, "finishes/resin-roughness.jpg", "Roughness")
    trim = material("Cool-grey liner trim", (0.55, 0.59, 0.60), 0.40)
    edge_metal = material("Satin hardware edge", (0.46, 0.48, 0.49), 0.26, 0.77)
    rubber = material("Graphite magnetic seal and channel inserts", (0.006, 0.007, 0.008), 0.82)
    pull_metal = material("Satin silver pull extrusion", (0.58, 0.60, 0.61), 0.36, 0.53)
    recess = material("Graphite recess", (0.025, 0.029, 0.032), 0.42)
    trim_dark = material("Pressed dispenser satin metal", (0.118, 0.13, 0.142), 0.28, 0.74)
    bowl_metal = material("Drawn dispenser liner", (.30,.32,.33), .33, .64)
    glass = material("Tempered glass shelf", (0.75, 0.86, 0.84), 0.055, alpha=0.13)
    glass_edge = material("Polished shelf edge", (0.21, 0.43, 0.39), 0.11, alpha=0.65)
    clear_bin = material("Clear moulded SAN", (0.71, 0.82, 0.85), 0.13, alpha=0.26)
    diffuser = material("Fridge LED diffuser", (0.81, 0.89, 0.92), 0.32)
    indicator = material("Frosted display segments", (0.80, 0.86, 0.89), 0.36)
    fascia = material("Satin platinum fascia", (0.37, 0.39, 0.40), 0.34, 0.70)
    badge = material("Dark chrome model badge", (0.13, 0.14, 0.14), 0.27, 0.78)
    sections = (
        cabinet(),
        door(-1),
        door(1),
        drawer("drawer-upper", 0.566, 0.805, 0.490, 0.156),
        drawer("drawer-lower", 0.014, 0.554, 0.505, 0.300),
    )
    CACHE.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(CACHE))
    pack_sections(sections)
    bpy.ops.export_scene.gltf(
        filepath=str(OUTPUT),
        export_format="GLB",
        export_vertex_color="ACTIVE",
        export_meshopt_compression_enable=True,
        export_image_format="AUTO",
    )


if __name__ == "__main__":
    generate()
