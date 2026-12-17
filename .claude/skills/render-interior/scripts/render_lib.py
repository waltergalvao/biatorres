"""Building blocks for photoreal interior renders from a SketchUp GLB export.

Blender 5.2+ with Cycles. Imported by a per-project scene script, which is run as:

    blender -b --factory-startup --python render/<project>/scene.py -- [--quality preview|final]
        [--glb PATH] [--out DIR] [--name NAME] [--set key=value] [--border x0,y0,x1,y1] [--scale PCT]
        [--save-blend PATH]

A scene script calls `start(__file__, {...project settings...})` first. After that the module-level
`scene`, `MESHES`, `BOUNDS`, `M` and `CFG` are live: always read them as `rl.MESHES` and so on,
never with `from render_lib import MESHES`, because `start()` rebinds them.

Everything here is generic. Anything that names an object, a material or a coordinate of one
particular model belongs in the scene script.
"""
import argparse
import glob
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector

IN = 0.0254  # SketchUp reports camera positions in inches

# The house look: low warm sun through sheer curtains, lamps on at their real colour temperature,
# drapes held back so they keep their folds, film-like finishing. Projects override what differs.
DEFAULTS = dict(
    res=(1600, 900),
    # --- daylight
    sky_strength=0.8,
    sky_sat=1.0,  # below 1 = a hazier, whiter sky: shadows in an open space turn less blue
    sun_strength=120.0,
    sun_dir=(0.86, -0.28, -0.42),  # direction the light TRAVELS; set per project from the window wall
    sun_angle_deg=5.0,  # wide disc = soft shadow edges, as if diffused by fabric
    sun_color=(1.0, 0.84, 0.66),
    # --- sheer curtains
    sheer_clear=0.22,  # share of light that passes straight through the fabric
    sheer_tint=(0.80, 0.77, 0.72),
    sheer_view=0.42,  # how bright drapes look to the camera only; 1 = physically exact
    # --- lamps
    lights=1.0,  # master dimmer: 0 = all off, 1 = the per-lamp powers set by the project
    kelvin=2700,  # real colour temperature of the fixtures; ask, do not assume
    # --- cloth-simulated cushions
    pillow_thickness=0.12,  # cut thickness before filling, metres
    pillow_pressure=4.0,  # how firmly the cushion is filled
    pillow_mass=0.004,  # fabric weight per simulation point, kg
    pillow_gravity=0.14,  # how much it slumps under its own weight
    pillow_bending=16.0,  # fabric stiffness: lower = more, finer wrinkles
    pillow_slack=0.02,  # extra fabric as a fraction: more = looser cover
    # --- finishing, applied by post.py on the saved EXR (change these without re-rendering)
    exposure=-0.7,
    look="High Contrast",
    wb_temp=5800.0,  # scene white point in kelvin: higher warms, lower cools, 0 = off
    wb_tint=0.0,
    bloom=0.05,
    bloom_thr=2.0,
    veil=0.004,
    vignette=0.14,
    grain=0.006,  # use about 0.009 for a final at 200 %
    hl_thr=1.0,
    hl_soft=3.0,
)

CFG = {}
ARGS = None
PROJECT_DIR = None
scene = None
MESHES = []
BOUNDS = {}
M = {}


# =========================================================================== start-up
def _parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument("--glb", default=None, help="model file; default: the only .glb in the project folder")
    p.add_argument("--out", default=None, help="output folder; default: <project>/out")
    p.add_argument("--quality", default="preview", choices=["preview", "final"])
    p.add_argument("--name", default=None)
    p.add_argument("--save-blend", default=None)
    p.add_argument("--set", action="append", default=[], help="override a setting, e.g. --set exposure=-0.4")
    p.add_argument("--border", default=None, help="crop to x0,y0,x1,y1 as fractions, origin top-left")
    p.add_argument("--scale", type=int, default=None, help="resolution percentage override")
    return p.parse_args(argv)


def start(scene_file, overrides=None):
    """Read the command line, merge settings, import the model and apply the fixes every model needs."""
    global CFG, ARGS, PROJECT_DIR, scene, MESHES, BOUNDS, M
    PROJECT_DIR = os.path.dirname(os.path.abspath(scene_file))
    CFG = dict(DEFAULTS)
    CFG.update(overrides or {})
    ARGS = _parse_args()
    for kv in ARGS.set:
        k, v = kv.split("=", 1)
        if k not in CFG:
            raise SystemExit("unknown setting: %s (known: %s)" % (k, ", ".join(sorted(CFG))))
        cur = CFG[k]
        if isinstance(cur, tuple):
            CFG[k] = tuple(float(x) for x in v.split(","))
        elif isinstance(cur, (int, float)):
            CFG[k] = float(v)
        else:
            CFG[k] = v

    glb = ARGS.glb
    if not glb:
        found = sorted(glob.glob(os.path.join(PROJECT_DIR, "*.glb")))
        if len(found) != 1:
            raise SystemExit("pass --glb: found %d .glb files in %s" % (len(found), PROJECT_DIR))
        glb = found[0]
    # Blender resolves relative paths against the drive root, not the working folder: make them absolute.
    glb = os.path.abspath(glb)
    ARGS.out = os.path.abspath(ARGS.out) if ARGS.out else os.path.join(PROJECT_DIR, "out")

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=glb)
    scene = bpy.context.scene
    MESHES = [o for o in scene.objects if o.type == "MESH"]
    BOUNDS = {o.name: bounds(o) for o in MESHES}
    M = {}
    print("MODEL", os.path.basename(glb), "meshes", len(MESHES))
    print("MIRRORED meshes with custom normals removed:", fix_mirrored_normals())
    std_materials()
    return CFG


# =========================================================================== object queries
def bounds(o):
    pts = [o.matrix_world @ Vector(c) for c in o.bound_box]
    mn = Vector([min(p[i] for p in pts) for i in range(3)])
    mx = Vector([max(p[i] for p in pts) for i in range(3)])
    return mn, mx


def center(o):
    mn, mx = BOUNDS[o.name] if o.name in BOUNDS else bounds(o)
    return (mn + mx) / 2


def in_subtree(o, root_name):
    """True if `o` is `root_name` or sits anywhere below it."""
    p = o
    while p is not None:
        if p.name == root_name:
            return True
        p = p.parent
    return False


def has_ancestor_prefix(o, prefix):
    p = o.parent
    while p is not None:
        if p.name.startswith(prefix):
            return True
        p = p.parent
    return False


def slot_names(o):
    return [s.material.name if s.material else None for s in o.material_slots]


def uses_material(o, *prefixes):
    return any(n and n.startswith(prefixes) for n in slot_names(o))


def has_no_material(o):
    return not any(s.material for s in o.material_slots)


def set_all_slots(o, mat):
    if len(o.material_slots) == 0:
        o.data.materials.append(mat)
    else:
        for s in o.material_slots:
            s.material = mat


def replace_slots(o, pred, mat):
    for s in o.material_slots:
        if s.material and pred(s.material.name):
            s.material = mat


def find_mat(prefix):
    for m in bpy.data.materials:
        if m.name.startswith(prefix):
            return m
    return None


def mats_with_prefix(*prefixes):
    return [m for m in bpy.data.materials if m.name.startswith(prefixes)]


def objects_with_material(*prefixes):
    return [o for o in MESHES if uses_material(o, *prefixes)]


def remove_objects(pred):
    """Delete every mesh for which pred(o, mn, mx) is true. Returns the removed names."""
    removed = []
    for o in list(MESHES):
        mn, mx = BOUNDS[o.name]
        if pred(o, mn, mx):
            removed.append(o.name)
            MESHES.remove(o)
            BOUNDS.pop(o.name, None)
            bpy.data.objects.remove(o, do_unlink=True)
    return removed


def lift(o, dz):
    """Move an object up by dz metres in world space (for coplanar layers that band or flicker)."""
    mw = o.matrix_world.copy()
    mw.translation.z += dz
    o.matrix_world = mw
    bpy.context.view_layer.update()


def section_cut(point, normal, cap_mat=None, keep_light=True):
    """Reproduce a SketchUp section cut, which the GLB never carries.

    Keeps what lies on the side `normal` points to, as SketchUp does. Meshes that cross the plane
    are split there, and the cut is capped with `cap_mat` (SketchUp's dark section fill) where the
    cut edges close into a loop. With keep_light, the part cut away stays in the scene hidden from
    the camera, so it still shades and bounces light as the real building would.
    Point and normal are in metres, world space. Returns (cut, hidden) counts."""
    import bmesh

    p0 = Vector(point)
    n = Vector(normal).normalized()
    bpy.context.view_layer.update()

    def bisect(o, keep_positive, cap):
        mw = o.matrix_world
        lp = mw.inverted() @ p0
        ln = (mw.to_3x3().transposed() @ n).normalized()
        bm = bmesh.new()
        bm.from_mesh(o.data)
        res = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-6,
                                     plane_co=lp, plane_no=ln,
                                     clear_inner=keep_positive, clear_outer=not keep_positive)
        if cap is not None:
            # Imported meshes are unwelded triangles: the cut edges only close into loops once the
            # vertices on the plane are merged. Without this no cap is made and the camera looks
            # into the hollow wall, which renders black.
            on_plane = [v for v in bm.verts if abs((v.co - lp).dot(ln)) < 1e-5]
            bmesh.ops.remove_doubles(bm, verts=on_plane, dist=2e-5)
            edges = [e for e in bm.edges if e.is_boundary and all(abs((v.co - lp).dot(ln)) < 1e-5 for v in e.verts)]
            faces = []
            if edges:
                filled = bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=edges, normal=ln)
                faces = [f for f in filled["geom"] if isinstance(f, bmesh.types.BMFace)]
            if faces:
                mats = o.data.materials
                if cap.name not in [m.name for m in mats if m]:
                    mats.append(cap)
                idx = [m.name if m else None for m in mats].index(cap.name)
                bm.normal_update()
                for f in faces:
                    f.material_index = idx
                    if f.normal.dot(ln) > 0:  # face the removed side, where the camera looks from
                        f.normal_flip()
        bm.to_mesh(o.data)
        bm.free()
        o.data.update()

    cut = hidden = 0
    for o in list(MESHES):
        mn, mx = BOUNDS[o.name]
        d = [(Vector((x, y, z)) - p0).dot(n) for x in (mn.x, mx.x) for y in (mn.y, mx.y) for z in (mn.z, mx.z)]
        if min(d) >= 0:
            continue
        if max(d) <= 0:
            if keep_light:
                o.visible_camera = False
            else:
                o.hide_render = True
            hidden += 1
            continue
        if o.data.users > 1:
            o.data = o.data.copy()
        if keep_light:
            ghost = o.copy()
            ghost.data = o.data.copy()
            for c in o.users_collection:
                c.objects.link(ghost)
            ghost.visible_camera = False
            bisect(ghost, keep_positive=False, cap=None)
        bisect(o, keep_positive=True, cap=cap_mat)
        BOUNDS[o.name] = bounds(o)
        cut += 1
    bpy.context.view_layer.update()
    return cut, hidden


def fix_mirrored_normals():
    """Mirrored components (negative scale) import with custom normals that point inward and
    render black. Dropping the custom normals lets Blender rebuild them from the geometry."""
    fixed = 0
    for o in MESHES:
        if o.matrix_world.to_3x3().determinant() < 0:
            attr = o.data.attributes.get("custom_normal")
            if attr is not None:
                o.data.attributes.remove(attr)
                fixed += 1
    return fixed


# =========================================================================== shader node helpers
def ensure_nodes(idblock):
    try:
        idblock.use_nodes = True
    except Exception:
        pass
    return idblock.node_tree


def capture_image(mat):
    """(image, mapping(loc, rot, scale) or None, extension) of a material's first image texture."""
    if not mat or not mat.node_tree:
        return None
    for n in mat.node_tree.nodes:
        if n.type == "TEX_IMAGE" and n.image:
            mp = None
            if n.inputs["Vector"].is_linked:
                src = n.inputs["Vector"].links[0].from_node
                if src.type == "MAPPING":
                    mp = (
                        tuple(src.inputs["Location"].default_value),
                        tuple(src.inputs["Rotation"].default_value),
                        tuple(src.inputs["Scale"].default_value),
                    )
            return n.image, mp, n.extension
    return None


def fresh(mat):
    nt = ensure_nodes(mat)
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (900, 0)
    return nt, out


def add_uv_image(nt, image, mapping, extension="REPEAT"):
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    if mapping:
        mp.inputs["Location"].default_value = mapping[0]
        mp.inputs["Rotation"].default_value = mapping[1]
        mp.inputs["Scale"].default_value = mapping[2]
    img = nt.nodes.new("ShaderNodeTexImage")
    img.image = image
    img.extension = extension
    nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], img.inputs["Vector"])
    return img, mp


def add_box_image(nt, image, scale, rot=(0.0, 0.0, 0.0), blend=0.15):
    """World-space box projection, for parts that have no usable UVs."""
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = scale
    mp.inputs["Rotation"].default_value = rot
    img = nt.nodes.new("ShaderNodeTexImage")
    img.image = image
    img.projection = "BOX"
    img.projection_blend = blend
    nt.links.new(geo.outputs["Position"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], img.inputs["Vector"])
    return img, mp


def hsv(nt, color_out, sat=1.0, val=1.0, hue=0.5):
    n = nt.nodes.new("ShaderNodeHueSaturation")
    n.inputs[0].default_value = hue
    n.inputs[1].default_value = sat
    n.inputs[2].default_value = val
    n.inputs[3].default_value = 1.0
    nt.links.new(color_out, n.inputs[4])
    return n.outputs[0]


def luminance(nt, color_out):
    n = nt.nodes.new("ShaderNodeRGBToBW")
    nt.links.new(color_out, n.inputs[0])
    return n.outputs[0]


def map_range(nt, value_out, f0, f1, t0, t1, smooth=False):
    n = nt.nodes.new("ShaderNodeMapRange")
    n.clamp = True
    if smooth:
        n.interpolation_type = "SMOOTHSTEP"
    nt.links.new(value_out, n.inputs[0])
    n.inputs[1].default_value = f0
    n.inputs[2].default_value = f1
    n.inputs[3].default_value = t0
    n.inputs[4].default_value = t1
    return n.outputs[0]


def math_node(nt, op, a, b=None):
    n = nt.nodes.new("ShaderNodeMath")
    n.operation = op
    for i, v in enumerate((a, b)):
        if v is None:
            continue
        if isinstance(v, (int, float)):
            n.inputs[i].default_value = v
        else:
            nt.links.new(v, n.inputs[i])
    return n.outputs[0]


def mix_color(nt, fac, a, b):
    n = nt.nodes.new("ShaderNodeMix")
    n.data_type = "RGBA"
    for idx, v in ((0, fac), (6, a), (7, b)):
        if isinstance(v, (int, float, tuple)):
            n.inputs[idx].default_value = v
        else:
            nt.links.new(v, n.inputs[idx])
    return n.outputs[2]


def mix_float(nt, fac, a, b):
    n = nt.nodes.new("ShaderNodeMix")
    n.data_type = "FLOAT"
    for idx, v in ((0, fac), (2, a), (3, b)):
        if isinstance(v, (int, float)):
            n.inputs[idx].default_value = v
        else:
            nt.links.new(v, n.inputs[idx])
    return n.outputs[0]


def bump(nt, height_out, strength, distance):
    n = nt.nodes.new("ShaderNodeBump")
    n.inputs["Strength"].default_value = strength
    n.inputs["Distance"].default_value = distance
    nt.links.new(height_out, n.inputs["Height"])
    return n.outputs["Normal"]


def principled(nt, out, **vals):
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    b.location = (600, 0)
    for k, v in vals.items():
        sock = b.inputs[k]
        if isinstance(v, (int, float, tuple)):
            sock.default_value = v
        else:
            nt.links.new(v, sock)
    nt.links.new(b.outputs[0], out.inputs["Surface"])
    return b


def rgba(r, g, b):
    return (r, g, b, 1.0)


# =========================================================================== material builders
def new_mat(name):
    m = bpy.data.materials.new(name)
    ensure_nodes(m)
    return m


def build_textured(mat, image, mapping=None, box_scale=None, box_rot=(0, 0, 0), sat=1.0, val=1.0, tint=None,
                   rough=0.5, rough_var=0.05, bump_strength=0.1, bump_dist=0.001, bevel=0.0, soft=None,
                   disp_scale=0.0, **extra):
    """Physically based material around an image texture.

    mapping     keep the model's own UV mapping (pass what capture_image returned)
    box_scale   or project the image in world space instead: repeats per metre on (x, y, z)
    sat/val/tint  colour correction of the texture
    rough, rough_var  roughness and how much it varies with the texture brightness
    bump_strength, bump_dist  fine relief taken from the texture brightness
    bevel       radius in metres of a shading-only rounded edge, so furniture edges catch light
    soft        (features per metre, depth, strength) broad undulation for upholstery
    disp_scale  metres of true displacement; the mesh must be finely subdivided (see stone_relief)
    extra       any Principled BSDF input by name, e.g. {"Coat Weight": 0.08}
    """
    nt, out = fresh(mat)
    if box_scale is not None:
        img, _ = add_box_image(nt, image, box_scale, box_rot)
    else:
        img, _ = add_uv_image(nt, image, mapping)
    col = img.outputs["Color"]
    base = hsv(nt, col, sat=sat, val=val) if (sat != 1.0 or val != 1.0) else col
    if tint is not None:
        base = mix_color(nt, 1.0, base, rgba(*tint))
        base.node.blend_type = "MULTIPLY"
    lum = luminance(nt, col)
    r = map_range(nt, lum, 0.0, 1.0, rough + rough_var, rough - rough_var)
    vals = {"Base Color": base, "Roughness": r}
    normal = None
    if bevel > 0:
        bv = nt.nodes.new("ShaderNodeBevel")
        bv.samples = 4
        bv.inputs["Radius"].default_value = bevel
        normal = bv.outputs[0]
    if bump_strength > 0:
        bn = nt.nodes.new("ShaderNodeBump")
        bn.inputs["Strength"].default_value = bump_strength
        bn.inputs["Distance"].default_value = bump_dist
        nt.links.new(lum, bn.inputs["Height"])
        if normal is not None:
            nt.links.new(normal, bn.inputs["Normal"])
        normal = bn.outputs["Normal"]
    if soft is not None:
        geo = nt.nodes.new("ShaderNodeNewGeometry")
        nz = nt.nodes.new("ShaderNodeTexNoise")
        nz.inputs["Scale"].default_value = soft[0]
        nz.inputs["Detail"].default_value = 3.0
        nt.links.new(geo.outputs["Position"], nz.inputs["Vector"])
        sb = nt.nodes.new("ShaderNodeBump")
        sb.inputs["Strength"].default_value = soft[2]
        sb.inputs["Distance"].default_value = soft[1]
        nt.links.new(nz.outputs[0], sb.inputs["Height"])
        if normal is not None:
            nt.links.new(normal, sb.inputs["Normal"])
        normal = sb.outputs["Normal"]
    if normal is not None:
        vals["Normal"] = normal
    vals.update(extra)
    principled(nt, out, **vals)
    if disp_scale > 0:
        # Driven by texture brightness: joints are dark, so they recess
        dn = nt.nodes.new("ShaderNodeDisplacement")
        dn.inputs["Midlevel"].default_value = 0.5
        dn.inputs["Scale"].default_value = disp_scale
        nt.links.new(map_range(nt, lum, 0.2, 0.9, 0.0, 1.0), dn.inputs["Height"])
        nt.links.new(dn.outputs[0], out.inputs["Displacement"])
        try:
            mat.displacement_method = "BOTH"
        except Exception:
            mat.cycles.displacement_method = "BOTH"
    return mat


def retexture(prefix, **kw):
    """Rebuild the model material whose name starts with `prefix` as a physically based one,
    keeping its own image and UV mapping. Returns (material, image, mapping), or None if absent."""
    m = find_mat(prefix)
    cap = capture_image(m)
    if not cap:
        print("RETEXTURE: no textured material starts with", repr(prefix))
        return None
    build_textured(m, cap[0], cap[1], **kw)
    return m, cap[0], cap[1]


def build_plain(mat, color, rough=0.5, **extra):
    nt, out = fresh(mat)
    vals = {"Base Color": rgba(*color), "Roughness": rough}
    vals.update(extra)
    principled(nt, out, **vals)
    return mat


def build_paint(mat, color, rough=0.62, stipple=0.25, uneven=0.05):
    """Matte wall paint that is not a perfect CG plane: a fine roller stipple in the relief and
    a slow drift in sheen and tone, as on a real painted wall. Shows mostly where light rakes.

    stipple  strength of the fine relief (0 = flat)
    uneven   how far roughness drifts across the wall; the tone drifts a fifth as much"""
    nt, out = fresh(mat)
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    fine = nt.nodes.new("ShaderNodeTexNoise")
    fine.inputs["Scale"].default_value = 420.0
    fine.inputs["Detail"].default_value = 2.0
    slow = nt.nodes.new("ShaderNodeTexNoise")
    slow.inputs["Scale"].default_value = 1.3
    slow.inputs["Detail"].default_value = 5.0
    for n in (fine, slow):
        nt.links.new(geo.outputs["Position"], n.inputs["Vector"])
    r = map_range(nt, slow.outputs[0], 0.3, 0.7, rough - uneven, rough + uneven)
    dark = tuple(c * (1.0 - uneven * 0.2) for c in color)
    base = mix_color(nt, map_range(nt, slow.outputs[0], 0.3, 0.7, 0.0, 1.0), rgba(*color), rgba(*dark))
    vals = {"Base Color": base, "Roughness": r}
    if stipple > 0:
        vals["Normal"] = bump(nt, fine.outputs[0], stipple, 0.0004)
    principled(nt, out, **vals)
    return mat


def add_smudges(mat, amount=0.06, scale=5.0, streak=1.0):
    """Give a finished material the uneven sheen of a surface that is used and wiped: roughness
    drifts by up to `amount` in soft patches about 1/scale metres across. `streak` above 1
    stretches the patches vertically, as wiping does on a cabinet front."""
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bsdf is None:
        return False
    sock = bsdf.inputs["Roughness"]
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (scale, scale, scale / streak)
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 1.0
    nz.inputs["Detail"].default_value = 6.0
    nz.inputs["Roughness"].default_value = 0.65
    nt.links.new(geo.outputs["Position"], mp.inputs["Vector"])
    nt.links.new(mp.outputs[0], nz.inputs["Vector"])
    delta = map_range(nt, nz.outputs[0], 0.35, 0.75, -amount * 0.3, amount)
    if sock.is_linked:
        src = sock.links[0].from_socket
        nt.links.new(math_node(nt, "ADD", src, delta), sock)
    else:
        nt.links.new(math_node(nt, "ADD", sock.default_value, delta), sock)
    return True


def build_glazed_tile(glaze, grout, color=(0.84, 0.84, 0.825), rough=0.07, tone_var=0.02, tilt=0.012,
                      grout_color=(0.66, 0.65, 0.63)):
    """Glossy ceramic glaze and its grout, for tiles made by bevel_tile(). Each tile object gets
    its own slight tone and a tiny tilt of its face, so reflections break from tile to tile as
    they do on a real hand-set wall. Returns (glaze, grout)."""
    nt, out = fresh(glaze)
    info = nt.nodes.new("ShaderNodeObjectInfo")
    wn = nt.nodes.new("ShaderNodeTexWhiteNoise")
    wn.noise_dimensions = "1D"
    nt.links.new(info.outputs["Random"], wn.inputs["W"])
    dark = tuple(c * (1.0 - tone_var) for c in color)
    base = mix_color(nt, info.outputs["Random"], rgba(*color), rgba(*dark))
    # normal = bevelled face normal + a small random vector per object
    bv = nt.nodes.new("ShaderNodeBevel")
    bv.samples = 4
    bv.inputs["Radius"].default_value = 0.0012
    off = nt.nodes.new("ShaderNodeVectorMath")
    off.operation = "SUBTRACT"
    nt.links.new(wn.outputs["Color"], off.inputs[0])
    off.inputs[1].default_value = (0.5, 0.5, 0.5)
    sc = nt.nodes.new("ShaderNodeVectorMath")
    sc.operation = "SCALE"
    nt.links.new(off.outputs[0], sc.inputs[0])
    sc.inputs["Scale"].default_value = 2.0 * tilt
    add = nt.nodes.new("ShaderNodeVectorMath")
    add.operation = "ADD"
    nt.links.new(bv.outputs[0], add.inputs[0])
    nt.links.new(sc.outputs[0], add.inputs[1])
    nrm = nt.nodes.new("ShaderNodeVectorMath")
    nrm.operation = "NORMALIZE"
    nt.links.new(add.outputs[0], nrm.inputs[0])
    # a slow waviness in the glaze itself
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 38.0
    nz.inputs["Detail"].default_value = 1.0
    nt.links.new(geo.outputs["Position"], nz.inputs["Vector"])
    bn = nt.nodes.new("ShaderNodeBump")
    bn.inputs["Strength"].default_value = 0.06
    bn.inputs["Distance"].default_value = 0.002
    nt.links.new(nz.outputs[0], bn.inputs["Height"])
    nt.links.new(nrm.outputs[0], bn.inputs["Normal"])
    principled(nt, out, **{"Base Color": base, "Roughness": rough, "Normal": bn.outputs["Normal"],
                           "Coat Weight": 0.5, "Coat Roughness": 0.03})
    build_plain(grout, grout_color, rough=0.9)
    return glaze, grout


def build_emission(mat, kelvin, strength):
    nt, out = fresh(mat)
    bb = nt.nodes.new("ShaderNodeBlackbody")
    bb.inputs[0].default_value = kelvin
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Strength"].default_value = strength
    nt.links.new(bb.outputs[0], em.inputs["Color"])
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    return mat


def build_glass(mat, color=(1.0, 1.0, 1.0), rough=0.02, ior=1.5):
    """Real refracting glass that still lets light through to what sits behind it."""
    nt, out = fresh(mat)
    glass = nt.nodes.new("ShaderNodeBsdfGlass")
    glass.inputs["Color"].default_value = rgba(*color)
    glass.inputs["Roughness"].default_value = rough
    glass.inputs["IOR"].default_value = ior
    clear = nt.nodes.new("ShaderNodeBsdfTransparent")
    clear.inputs["Color"].default_value = rgba(*[0.5 + 0.5 * c for c in color])
    lp = nt.nodes.new("ShaderNodeLightPath")
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(lp.outputs["Is Shadow Ray"], mix.inputs[0])
    nt.links.new(glass.outputs[0], mix.inputs[1])
    nt.links.new(clear.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    return mat


def build_floor(mat, image, mapping, sat=0.35, val=1.32, grout_uv=0.0035, grout_color=(0.52, 0.51, 0.49),
                rough_range=(0.16, 0.27), tile_var=0.0):
    """Tiled floor with real joints. Joints follow the tile texture's own UV repeat, so the layout
    the architect drew is kept. One UV unit must equal one tile: check with uv_per_meter().

    sat/val     colour correction (the defaults turn a light gray tile image into white porcelain)
    grout_uv    half-width of the joint in UV units (0.0035 is about 3 mm on a 90 cm tile)
    rough_range lower = glossier; (0.16, 0.27) is a satin finish
    tile_var    how much each tile differs in brightness from its neighbours (0.03 = up to 3 %), as
                tiles from different boxes do. 0 = every tile identical, which reads as a repeat
    """
    nt, out = fresh(mat)
    img, mp = add_uv_image(nt, image, mapping)
    tile = hsv(nt, img.outputs["Color"], sat=sat, val=val)
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(mp.outputs["Vector"], sep.inputs[0])
    if tile_var > 0:
        cell = nt.nodes.new("ShaderNodeCombineXYZ")
        for axis in (0, 1):
            nt.links.new(math_node(nt, "FLOOR", sep.outputs[axis]), cell.inputs[axis])
        wn = nt.nodes.new("ShaderNodeTexWhiteNoise")
        wn.noise_dimensions = "3D"
        nt.links.new(cell.outputs[0], wn.inputs["Vector"])
        tile = hsv(nt, tile)
        nt.links.new(map_range(nt, wn.outputs["Value"], 0.0, 1.0, 1.0 - tile_var, 1.0 + tile_var), tile.node.inputs[2])
    edges = []
    for axis in (0, 1):
        f = math_node(nt, "FRACT", sep.outputs[axis])
        inv = math_node(nt, "SUBTRACT", 1.0, f)
        edges.append(math_node(nt, "MINIMUM", f, inv))
    d = math_node(nt, "MINIMUM", edges[0], edges[1])
    grout = map_range(nt, d, 0.0, grout_uv, 1.0, 0.0, smooth=True)
    base = mix_color(nt, grout, tile, rgba(*grout_color))
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 3.0
    noise.inputs["Detail"].default_value = 4.0
    nt.links.new(mp.outputs["Vector"], noise.inputs["Vector"])
    r_tile = map_range(nt, noise.outputs[0], 0.3, 0.7, rough_range[0], rough_range[1])
    r = mix_float(nt, grout, r_tile, 0.85)
    height = math_node(nt, "SUBTRACT", 1.0, grout)
    principled(nt, out, **{"Base Color": base, "Roughness": r, "Normal": bump(nt, height, 0.35, 0.0015)})
    return mat


def build_sheer(mat, image, mapping, tint=None, view=None, clear=None):
    """Sheer curtain: part of the light passes straight through, the rest scatters.

    `view` below 1 makes the fabric look darker to the camera only. The light it lets into the
    room is unchanged, which is how a photographer holds back a bright window."""
    tint = CFG["sheer_tint"] if tint is None else tint
    view = CFG["sheer_view"] if view is None else view
    clear = CFG["sheer_clear"] if clear is None else clear
    nt, out = fresh(mat)
    img, _ = add_uv_image(nt, image, mapping)
    col = mix_color(nt, 1.0, img.outputs["Color"], rgba(*tint))
    col.node.blend_type = "MULTIPLY"
    lp = nt.nodes.new("ShaderNodeLightPath")
    cam = lp.outputs["Is Camera Ray"]
    if view < 1.0:
        dim = mix_color(nt, 1.0, col, rgba(view, view, view))
        dim.node.blend_type = "MULTIPLY"
        col = mix_color(nt, cam, col, dim)
    diff = nt.nodes.new("ShaderNodeBsdfDiffuse")
    trans = nt.nodes.new("ShaderNodeBsdfTranslucent")
    through = nt.nodes.new("ShaderNodeBsdfTransparent")
    nt.links.new(col, diff.inputs["Color"])
    nt.links.new(col, trans.inputs["Color"])
    scatter = nt.nodes.new("ShaderNodeMixShader")
    scatter.inputs[0].default_value = 0.5
    nt.links.new(diff.outputs[0], scatter.inputs[1])
    nt.links.new(trans.outputs[0], scatter.inputs[2])
    final = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(mix_float(nt, cam, clear, clear * view), final.inputs[0])
    nt.links.new(scatter.outputs[0], final.inputs[1])
    nt.links.new(through.outputs[0], final.inputs[2])
    nt.links.new(final.outputs[0], out.inputs["Surface"])
    return mat


def adjust_existing(mat, sat=1.0, val=1.0):
    """Colour-correct a material the importer made, without rebuilding it (keeps leaf cut-outs)."""
    if not mat or not mat.node_tree:
        return False
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if not bsdf or not bsdf.inputs["Base Color"].is_linked:
        return False
    src = bsdf.inputs["Base Color"].links[0].from_socket
    nt.links.new(hsv(nt, src, sat=sat, val=val), bsdf.inputs["Base Color"])
    return True


def std_materials():
    """Plain materials nearly every room needs. Stored in M."""
    M["paint"] = build_plain(new_mat("RN_wall_paint_white"), (0.86, 0.855, 0.84), rough=0.62)
    M["black_metal"] = build_plain(new_mat("RN_black_aluminium"), (0.016, 0.016, 0.017), rough=0.42)
    M["black_plastic"] = build_plain(new_mat("RN_black_plastic"), (0.02, 0.02, 0.02), rough=0.5)
    # For small black parts close to a light source, where a glossier black picks up a metallic sheen
    M["black_matte"] = build_plain(new_mat("RN_black_matte"), (0.012, 0.012, 0.013), rough=0.8,
                                   **{"Specular IOR Level": 0.2})
    M["blocker"] = build_plain(new_mat("RN_light_blocker"), (0.02, 0.02, 0.02), rough=1.0)
    M["ground"] = build_plain(new_mat("RN_exterior_ground"), (0.45, 0.44, 0.42), rough=1.0)


def paint_unassigned(mat=None, skip=None):
    """SketchUp's default material exports as 'no material'. Give those meshes wall paint.
    `skip(o, mn, mx)` returning true leaves an object for the scene script to handle."""
    mat = mat or M["paint"]
    n = 0
    for o in MESHES:
        if not has_no_material(o):
            continue
        mn, mx = BOUNDS[o.name]
        if skip and skip(o, mn, mx):
            continue
        set_all_slots(o, mat)
        n += 1
    return n


def uv_per_meter(o):
    """UV units per metre along an object's longest polygon edge. For a tiled floor, 1 / tile size."""
    me = o.data
    if not me.uv_layers:
        return None
    uv = me.uv_layers.active.data
    best = None
    for p in me.polygons:
        li = list(p.loop_indices)
        for a, b in zip(li, li[1:] + li[:1]):
            va = o.matrix_world @ me.vertices[me.loops[a].vertex_index].co
            vb = o.matrix_world @ me.vertices[me.loops[b].vertex_index].co
            dist = (vb - va).length
            if dist < 0.3:
                continue
            duv = (uv[b].uv - uv[a].uv).length
            if best is None or dist > best[0]:
                best = (dist, duv / dist)
    return best[1] if best else None


def uv_density_avg(o):
    """Average UV units per metre over a mesh's edges. Use it to match new geometry to the
    texture scale of the furniture it sits on."""
    me = o.data
    if not me.uv_layers:
        return None
    uv = me.uv_layers.active.data
    mw = o.matrix_world
    tot_uv = tot_len = 0.0
    for p in list(me.polygons)[:3000]:
        li = list(p.loop_indices)
        for a, b in zip(li, li[1:] + li[:1]):
            va = mw @ me.vertices[me.loops[a].vertex_index].co
            vb = mw @ me.vertices[me.loops[b].vertex_index].co
            tot_len += (vb - va).length
            tot_uv += (uv[b].uv - uv[a].uv).length
    return tot_uv / tot_len if tot_len > 0 else None


# =========================================================================== added geometry
def add_plane(name, verts, mat, camera_visible=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], [(0, 1, 2, 3)])
    me.update()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    me.materials.append(mat)
    ob.visible_camera = camera_visible
    return ob


def add_box(name, mn, mx, mat):
    x0, y0, z0 = mn
    x1, y1, z1 = mx
    verts = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    faces = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    me.materials.append(mat)
    return ob


def bevel_tile(o, glaze, grout, bevel=0.012, rise=0.004, joint=0.0012):
    """Turn a flat rectangular tile face into a real bevelled tile: a thin grout joint around it,
    four sloping sides and a raised flat centre. Painted bevels in a texture do not catch light;
    these do. `o` must be a flat rectangle (two triangles or one quad); it is rebuilt in world
    space, facing the way it faced. Returns False when it is not a rectangle."""
    mw = o.matrix_world
    me = o.data
    if not me.polygons:
        return False
    n = Vector((0.0, 0.0, 0.0))
    for p in me.polygons:
        n += (mw.to_3x3() @ p.normal).normalized() * p.area
    n.normalize()
    pts = []
    for v in me.vertices:
        w = mw @ v.co
        if not any((w - q).length < 1e-5 for q in pts):
            pts.append(w)
    if len(pts) != 4:
        return False
    c = sum(pts, Vector()) / 4
    u = pts[0] - c
    u = (u - n * u.dot(n)).normalized()
    v = n.cross(u)
    pts.sort(key=lambda q: math.atan2((q - c).dot(v), (q - c).dot(u)))  # counter-clockwise seen from the front
    e1 = (pts[1] - pts[0]).normalized()
    e2 = (pts[3] - pts[0]).normalized()
    w1, w2 = (pts[1] - pts[0]).length, (pts[3] - pts[0]).length
    if min(w1, w2) < 2 * (joint + bevel) + 0.004:
        bevel = max(0.002, min(w1, w2) / 2 - joint - 0.004)

    def ring(inset, lift_by):
        return [pts[0] + e1 * inset + e2 * inset + n * lift_by,
                pts[0] + e1 * (w1 - inset) + e2 * inset + n * lift_by,
                pts[0] + e1 * (w1 - inset) + e2 * (w2 - inset) + n * lift_by,
                pts[0] + e1 * inset + e2 * (w2 - inset) + n * lift_by]

    verts = ring(0.0, 0.0) + ring(joint, 0.0) + ring(joint + bevel, rise)
    faces, mats = [], []
    for k, mi in ((0, 1), (4, 0)):
        for i in range(4):
            j = (i + 1) % 4
            faces.append((k + i, k + j, k + 4 + j, k + 4 + i))
            mats.append(mi)
    faces.append((8, 9, 10, 11))
    mats.append(0)
    new = bpy.data.meshes.new(me.name + "_bevel")
    new.from_pydata([tuple(p) for p in verts], [], faces)
    new.materials.append(glaze)
    new.materials.append(grout)
    for p, mi in zip(new.polygons, mats):
        p.material_index = mi
    new.update()
    if new.polygons[-1].normal.dot(n) < 0:  # keep the face pointing the way it did
        new.flip_normals()
    o.data = new
    o.matrix_world = mw.Identity(4)
    return True


def rounded(profile, r, steps=5):
    """Round every inner corner of a 2D polyline [(a, b), ...] with radius r. For lathe profiles."""
    out = [profile[0]]
    for i in range(1, len(profile) - 1):
        p0, p1, p2 = (Vector((q[0], q[1])) for q in profile[i - 1:i + 2])
        d0, d1 = (p0 - p1), (p2 - p1)
        rr = min(r, d0.length * 0.45, d1.length * 0.45)
        a, b = p1 + d0.normalized() * rr, p1 + d1.normalized() * rr
        for k in range(steps + 1):
            t = k / steps
            q = a.lerp(p1, t).lerp(p1.lerp(b, t), t)  # quadratic Bezier through the corner
            out.append((q.x, q.y))
    out.append(profile[-1])
    return out


def lathe_part(profile, origin, axis=(0.0, 0.0, 1.0), segments=48):
    """Solid of revolution: profile is [(radius, height), ...] along `axis` from `origin`.
    A radius of 0 at either end closes it with a pole. Returns (verts, faces) for add_mesh()."""
    rot = Vector(axis).normalized().to_track_quat("Z", "Y").to_matrix()
    o = Vector(origin)
    verts, faces, rings = [], [], []
    for r, h in profile:
        if r <= 1e-7:
            rings.append([len(verts)])
            verts.append(o + rot @ Vector((0.0, 0.0, h)))
        else:
            rings.append(list(range(len(verts), len(verts) + segments)))
            for s in range(segments):
                a = 2 * math.pi * s / segments
                verts.append(o + rot @ Vector((r * math.cos(a), r * math.sin(a), h)))
    for ra, rb in zip(rings, rings[1:]):
        for s in range(segments):
            t = (s + 1) % segments
            if len(ra) == 1 and len(rb) == 1:
                continue
            if len(ra) == 1:
                faces.append((ra[0], rb[t], rb[s]))
            elif len(rb) == 1:
                faces.append((ra[s], ra[t], rb[0]))
            else:
                faces.append((ra[s], ra[t], rb[t], rb[s]))
    return verts, faces


def tube_part(path, radius, segments=32):
    """Round tube swept along a list of points (open ends: hide them inside other parts).
    Returns (verts, faces) for add_mesh()."""
    pts = [Vector(p) for p in path]
    verts, faces = [], []
    prev_t = (pts[1] - pts[0]).normalized()
    nrm = prev_t.orthogonal().normalized()
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        nrm = (prev_t.rotation_difference(t) @ nrm).normalized()  # carry the frame along without twisting
        prev_t = t
        b = t.cross(nrm)
        for s in range(segments):
            a = 2 * math.pi * s / segments
            verts.append(p + (nrm * math.cos(a) + b * math.sin(a)) * radius)
    for i in range(len(pts) - 1):
        for s in range(segments):
            u = (s + 1) % segments
            faces.append((i * segments + s, i * segments + u, (i + 1) * segments + u, (i + 1) * segments + s))
    return verts, faces


def add_mesh(name, parts, mat, smooth=True):
    """One object from several (verts, faces) parts, e.g. from lathe_part() and tube_part()."""
    verts, faces = [], []
    for pv, pf in parts:
        base = len(verts)
        verts.extend(tuple(v) for v in pv)
        faces.extend(tuple(base + i for i in f) for f in pf)
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.materials.append(mat)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    me.update()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    return ob


def light_blockers(x0, x1, y0, y1, z1, open_sides=("x-",), z0=-0.5):
    """Dark planes around the model on every side except the window side(s), so daylight only
    enters through the window and not through gaps around doors. Sides: x-, x+, y-, y+, top."""
    sides = {
        "top": [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)],
        "x+": [(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)],
        "x-": [(x0, y0, z0), (x0, y1, z0), (x0, y1, z1), (x0, y0, z1)],
        "y+": [(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)],
        "y-": [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)],
    }
    for side, verts in sides.items():
        if side not in open_sides:
            add_plane("RN_block_" + side, verts, M["blocker"])


def window_frame(axis, depth, span, z, leaves=4, jamb=0.05, rail=0.06, stile=0.07, mat=None):
    """A plain sliding-door frame, so sheers show a window behind them and not a blank glow.
    This is an ASSUMPTION about the building unless the user confirmed the window type: say so.

    axis   "x" for a window in a wall of constant x, "y" for a wall of constant y
    depth  (near, far) position of the frame along that axis, a few centimetres thick
    span   (start, end) of the opening along the wall
    z      (bottom, top) of the opening
    """
    mat = mat or M.get("frame") or M.setdefault(
        "frame", build_plain(new_mat("RN_window_frame"), (0.2, 0.2, 0.21), rough=0.5))

    def box(name, s0, s1, z0, z1):
        if axis == "x":
            add_box(name, (depth[0], s0, z0), (depth[1], s1, z1), mat)
        else:
            add_box(name, (s0, depth[0], z0), (s1, depth[1], z1), mat)

    box("RN_frame_start", span[0], span[0] + jamb, z[0], z[1])
    box("RN_frame_end", span[1] - jamb, span[1], z[0], z[1])
    box("RN_frame_top", span[0], span[1], z[1] - rail, z[1])
    box("RN_frame_bottom", span[0], span[1], z[0], z[0] + 0.05)
    leaf = (span[1] - span[0]) / leaves
    for i in range(1, leaves):
        c = span[0] + leaf * i
        box("RN_frame_stile_%d" % i, c - stile / 2, c + stile / 2, z[0], z[1])


# --------------------------------------------------------------------------- stone relief
def rebuild_as_grid(o, cell=0.006, margin=0.015):
    """Replace a flat rectangular face with a fine grid of quads, keeping its texture mapping.

    The grid overshoots the rectangle by `margin` on every side so two faces meeting at a corner
    overlap once displaced, instead of leaving a gap. (A subdivision modifier on the imported
    triangles bends the texture, which is why the grid is built by hand.)"""
    me = o.data
    if not me.uv_layers:
        return False
    uv = me.uv_layers.active.data
    corners = {}
    for lp in me.loops:
        co = me.vertices[lp.vertex_index].co
        corners.setdefault(tuple(round(c, 4) for c in co), (co.copy(), uv[lp.index].uv.copy()))
    pts = list(corners.values())
    if len(pts) != 4:
        return False
    p0, uv0 = pts[0]
    near = sorted(pts[1:], key=lambda t: (t[0] - p0).length)
    (p1, uv1), (p2, uv2) = near[0], near[1]  # the two nearest corners are the adjacent ones
    e1, e2 = p1 - p0, p2 - p0
    m3 = o.matrix_world.to_3x3()
    len1, len2 = (m3 @ e1).length, (m3 @ e2).length
    f1, f2 = margin / len1, margin / len2
    n1 = max(2, int(math.ceil(len1 * (1 + 2 * f1) / cell)))
    n2 = max(2, int(math.ceil(len2 * (1 + 2 * f2) / cell)))
    s_, t_ = np.meshgrid(np.linspace(-f1, 1 + f1, n1 + 1), np.linspace(-f2, 1 + f2, n2 + 1), indexing="ij")
    pos = np.array(p0)[None, None, :] + s_[..., None] * np.array(e1) + t_[..., None] * np.array(e2)
    uvs = np.array(uv0)[None, None, :] + s_[..., None] * np.array(uv1 - uv0) + t_[..., None] * np.array(uv2 - uv0)
    idx = np.arange((n1 + 1) * (n2 + 1)).reshape(n1 + 1, n2 + 1)
    quads = np.stack([idx[:-1, :-1], idx[1:, :-1], idx[1:, 1:], idx[:-1, 1:]], axis=-1).reshape(-1, 4)
    new = bpy.data.meshes.new(me.name + "_grid")
    new.from_pydata(pos.reshape(-1, 3).tolist(), [], quads.tolist())
    new.update()
    layer = new.uv_layers.new(name="UVMap")
    loop_vert = np.empty(len(new.loops), dtype=np.int32)
    new.loops.foreach_get("vertex_index", loop_vert)
    layer.data.foreach_set("uv", uvs.reshape(-1, 2)[loop_vert].astype(np.float32).ravel())
    for m_ in me.materials:
        new.materials.append(m_)
    o.data = new
    return True


def stone_relief(objs, block_centre, depth):
    """Give flat stone-clad faces real depth. Their material must be built with
    build_textured(..., disp_scale=depth). `block_centre` is a point inside the clad volume:
    every face is made to point away from it."""
    block_centre = Vector(block_centre)
    for o in objs:
        if not rebuild_as_grid(o):
            print("STONE", o.name, "is not a simple rectangle; left flat")
            continue
        me = o.data
        m3 = o.matrix_world.to_3x3()
        n = (m3 @ me.polygons[0].normal).normalized()
        if m3.determinant() < 0:
            n = -n
        if n.dot(center(o) - block_centre) < 0:
            me.flip_normals()
            n = -n
        mw = o.matrix_world.copy()
        mw.translation += n * (depth * 0.5 + 0.001)  # keep the deepest recess in front of the wall
        o.matrix_world = mw
        print("STONE relief on", o.name, "facing", tuple(round(v, 1) for v in n), "quads", len(me.polygons))
    bpy.context.view_layer.update()


# --------------------------------------------------------------------------- soft cushions
def box_cushion_mesh(name, sx, sy, sz, nx, ny, nz, uv_density):
    """Closed box of quads, origin at the centre of its base. Returns mesh, base vertices, seam loops."""
    index, verts, faces, uvs = {}, [], [], []

    def vid(i, j, k):
        key = (i, j, k)
        if key not in index:
            index[key] = len(verts)
            verts.append(((i / nx - 0.5) * sx, (j / ny - 0.5) * sy, (k / nz) * sz))
        return index[key]

    def quad(corners, uv_axes):
        faces.append(tuple(vid(*c) for c in corners))
        for c in corners:
            p = ((c[0] / nx - 0.5) * sx, (c[1] / ny - 0.5) * sy, (c[2] / nz) * sz)
            uvs.append((p[uv_axes[0]] * uv_density, p[uv_axes[1]] * uv_density))

    for i in range(nx):
        for k in range(nz):
            quad([(i, 0, k), (i + 1, 0, k), (i + 1, 0, k + 1), (i, 0, k + 1)], (0, 2))
            quad([(i, ny, k), (i, ny, k + 1), (i + 1, ny, k + 1), (i + 1, ny, k)], (0, 2))
    for j in range(ny):
        for k in range(nz):
            quad([(0, j, k), (0, j, k + 1), (0, j + 1, k + 1), (0, j + 1, k)], (1, 2))
            quad([(nx, j, k), (nx, j + 1, k), (nx, j + 1, k + 1), (nx, j, k + 1)], (1, 2))
    for i in range(nx):
        for j in range(ny):
            quad([(i, j, 0), (i, j + 1, 0), (i + 1, j + 1, 0), (i + 1, j, 0)], (0, 1))
            quad([(i, j, nz), (i + 1, j, nz), (i + 1, j + 1, nz), (i, j + 1, nz)], (0, 1))

    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    layer = me.uv_layers.new(name="UVMap")
    layer.data.foreach_set("uv", np.array(uvs, dtype=np.float32).ravel())
    for p in me.polygons:
        p.use_smooth = True
    base = [v for (i, j, k), v in index.items() if k == 0]
    seams = []
    for j in (0, ny):
        loop = [vid(i, j, 0) for i in range(nx + 1)]
        loop += [vid(nx, j, k) for k in range(1, nz + 1)]
        loop += [vid(i, j, nz) for i in range(nx - 1, -1, -1)]
        loop += [vid(0, j, k) for k in range(nz - 1, 0, -1)]
        seams.append(loop)
    return me, base, seams


def soft_pillow(name, location, fabric, piping_mat, uv_density, width=1.0, height=0.50, tilt_deg=8.0,
                rot_z_deg=0.0, seed=1, firmness=1.0, grid=(48, 7, 24)):
    """A back cushion shaped by a cloth simulation: a fabric box is filled, slumps under its own
    weight, then gets a piping cord along both seams.

    location  centre of the cushion's base, metres. Thickness runs along local Y, so with
              rot_z_deg=0 the cushion's faces look along +Y and -Y.
    tilt_deg  how far it leans back (top towards local -Y)
    seed, firmness  vary both between neighbouring cushions so they do not settle as identical twins
    Shape dials are in CFG: pillow_thickness, _pressure, _gravity, _bending, _slack, _mass.
    If a cushion collapses into a heap the fabric is too heavy (pillow_mass) for the pressure.
    """
    me, base, seams = box_cushion_mesh(name, width, CFG["pillow_thickness"], height, *grid, uv_density=uv_density)
    rng = np.random.default_rng(seed)
    co = np.empty(len(me.vertices) * 3, dtype=np.float32)
    me.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    co[:, 1] += rng.normal(0.0, 0.002, len(co)).astype(np.float32)
    co[:, 2] += (rng.normal(0.0, 0.0015, len(co)) * (co[:, 2] > 0.01)).astype(np.float32)
    me.vertices.foreach_set("co", co.ravel())
    me.update()
    me.materials.append(fabric)
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    ob.location = location
    ob.rotation_euler = (math.radians(tilt_deg), 0.0, math.radians(rot_z_deg))

    pin = ob.vertex_groups.new(name="pin")
    pin.add(base, 1.0, "REPLACE")
    cloth = ob.modifiers.new("RN_cloth", "CLOTH")
    cs = cloth.settings
    cs.quality = 10
    cs.mass = CFG["pillow_mass"]
    cs.air_damping = 3.0
    cs.tension_stiffness = 60.0
    cs.compression_stiffness = 60.0
    cs.shear_stiffness = 20.0
    cs.bending_stiffness = CFG["pillow_bending"]
    cs.use_pressure = True
    cs.uniform_pressure_force = CFG["pillow_pressure"] * firmness
    cs.shrink_min = -CFG["pillow_slack"]
    cs.vertex_group_mass = "pin"
    cs.effector_weights.gravity = CFG["pillow_gravity"]
    cloth.collision_settings.use_collision = False
    cloth.collision_settings.use_self_collision = False
    scene.frame_start, scene.frame_end = 1, 60
    scene.frame_set(1)
    for f in range(1, 46):
        scene.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get()
    settled = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    ob.modifiers.remove(cloth)
    ob.data = settled
    for p in settled.polygons:
        p.use_smooth = True
    smooth = ob.modifiers.new("RN_smooth", "SUBSURF")
    smooth.levels = 1
    smooth.render_levels = 2

    # Piping: a thin cord following each seam, read from the smoothed surface
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg)
    ev_me = ev.to_mesh()
    world = [ob.matrix_world @ ev_me.vertices[i].co for i in range(len(settled.vertices))]
    ev.to_mesh_clear()
    for n, loop in enumerate(seams):
        cu = bpy.data.curves.new("%s_piping_%d" % (name, n), "CURVE")
        cu.dimensions = "3D"
        cu.bevel_depth = 0.0038
        cu.bevel_resolution = 3
        sp = cu.splines.new("POLY")
        sp.points.add(len(loop) - 1)
        for pt, vi in zip(sp.points, loop):
            pt.co = (world[vi].x, world[vi].y, world[vi].z, 1.0)
        sp.use_cyclic_u = True
        cu.materials.append(piping_mat)
        scene.collection.objects.link(bpy.data.objects.new(cu.name, cu))
    scene.frame_set(1)
    xs, ys, zs = [p.x for p in world], [p.y for p in world], [p.z for p in world]
    print("PILLOW", name, "size %.3f x %.3f" % (max(xs) - min(xs), max(ys) - min(ys)), "top z %.3f" % max(zs))
    return ob


# =========================================================================== camera
def sketchup_camera(eye_in, target_in=None, direction=None, fov_v_deg=35.0, see_through_wall=True):
    """Reproduce a SketchUp view from the Ruby console line (eye and target in inches, vertical fov).

    Architects often place the camera outside the room and look through a wall that is hidden or
    cut in SketchUp but present in the export. With see_through_wall, camera rays start just past
    the inner face of the first wall they meet: the wall still blocks and bounces light but is
    not seen."""
    eye = Vector(eye_in) * IN
    if direction is None:
        direction = Vector(target_in) * IN - eye
    d = Vector(direction).normalized()
    cam_data = bpy.data.cameras.new("SU_Camera")
    cam_data.sensor_fit = "VERTICAL"
    cam_data.sensor_height = 24.0
    cam_data.lens = 12.0 / math.tan(math.radians(fov_v_deg) / 2)
    cam = bpy.data.objects.new("SU_Camera", cam_data)
    scene.collection.objects.link(cam)
    cam.location = eye
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam

    clip = 0.05
    if see_through_wall:
        bpy.context.view_layer.update()
        dg = bpy.context.evaluated_depsgraph_get()
        hit1, loc1, *_ = scene.ray_cast(dg, eye, d)
        if hit1:
            hit2, loc2, *_ = scene.ray_cast(dg, loc1 + d * 0.003, d)
            if hit2 and 0.02 < (loc2 - loc1).length < 0.6:
                clip = (loc2 - eye).dot(d) + 0.012
    cam_data.clip_start = clip
    cam_data.clip_end = 200.0
    print("CAMERA eye", tuple(round(v, 3) for v in eye), "looking", tuple(round(v, 2) for v in d),
          "clip_start", round(clip, 3), "(through a wall)" if clip > 0.06 else "(inside the room)")
    return cam


def level_camera(eye, target, fov_v_deg=50.0, clip_start=0.05):
    """A camera held level, as an architectural photographer holds it: walls stay vertical in the
    picture. It points horizontally towards `target` and reaches the target's height with a lens
    shift instead of a tilt. eye and target in metres. fov_v_deg is the vertical field of view."""
    eye, target = Vector(eye), Vector(target)
    d = target - eye
    flat = Vector((d.x, d.y, 0.0))
    cam_data = bpy.data.cameras.new("RN_Level_Camera")
    cam_data.sensor_fit = "VERTICAL"
    cam_data.sensor_height = 24.0
    cam_data.lens = 12.0 / math.tan(math.radians(fov_v_deg) / 2)
    # Blender measures shift in units of the larger side of the frame
    rx, ry = CFG["res"]
    half_v = math.tan(math.radians(fov_v_deg) / 2)
    cam_data.shift_y = (d.z / flat.length) / (2.0 * half_v) * (ry / max(rx, ry))
    cam_data.clip_start = clip_start
    cam_data.clip_end = 200.0
    cam = bpy.data.objects.new("RN_Level_Camera", cam_data)
    scene.collection.objects.link(cam)
    cam.location = eye
    cam.rotation_euler = flat.normalized().to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam
    print("CAMERA level, eye", tuple(round(v, 3) for v in eye), "towards", tuple(round(v, 2) for v in flat.normalized()),
          "shift_y", round(cam_data.shift_y, 3))
    return cam


def backdrop(color, horizon=None):
    """Show the camera a plain backdrop instead of the sky, as a studio photograph of a model has.
    The sky still lights the scene and still shows in reflections. Call it after daylight().
    With `horizon`, the backdrop fades from `color` at the top of the view to `horizon` low down."""
    wnt = scene.world.node_tree
    bg = next(n for n in wnt.nodes if n.type == "BACKGROUND")
    wout = next(n for n in wnt.nodes if n.type == "OUTPUT_WORLD")
    flat = wnt.nodes.new("ShaderNodeBackground")
    flat.inputs["Color"].default_value = rgba(*color)
    if horizon is not None:
        geo = wnt.nodes.new("ShaderNodeNewGeometry")
        sep = wnt.nodes.new("ShaderNodeSeparateXYZ")
        wnt.links.new(geo.outputs["Incoming"], sep.inputs[0])
        # Incoming points back at the camera: its z is high where the camera looks down
        wnt.links.new(mix_color(wnt, map_range(wnt, sep.outputs[2], -0.1, 0.6, 0.0, 1.0, smooth=True),
                                rgba(*color), rgba(*horizon)), flat.inputs["Color"])
    lp = wnt.nodes.new("ShaderNodeLightPath")
    mix = wnt.nodes.new("ShaderNodeMixShader")
    wnt.links.new(lp.outputs["Is Camera Ray"], mix.inputs[0])
    wnt.links.new(bg.outputs[0], mix.inputs[1])
    wnt.links.new(flat.outputs[0], mix.inputs[2])
    wnt.links.new(mix.outputs[0], wout.inputs["Surface"])


# =========================================================================== light
def daylight():
    """Sky plus a separate sun whose direction, strength, softness and colour come from CFG."""
    world = bpy.data.worlds.new("RN_Sky")
    scene.world = world
    wnt = ensure_nodes(world)
    wnt.nodes.clear()
    sky = wnt.nodes.new("ShaderNodeTexSky")
    sky.sky_type = "MULTIPLE_SCATTERING"
    sun_dir = Vector(CFG["sun_dir"]).normalized()
    for attr, val in (("sun_disc", False), ("sun_elevation", math.asin(-sun_dir.z))):
        try:
            setattr(sky, attr, val)
        except Exception as ex:
            print("sky attr skipped", attr, ex)
    bg = wnt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = CFG["sky_strength"]
    wout = wnt.nodes.new("ShaderNodeOutputWorld")
    sky_col = sky.outputs[0]
    if CFG.get("sky_sat", 1.0) != 1.0:
        sky_col = hsv(wnt, sky_col, sat=CFG["sky_sat"])
    wnt.links.new(sky_col, bg.inputs["Color"])
    wnt.links.new(bg.outputs[0], wout.inputs["Surface"])

    sun_data = bpy.data.lights.new("RN_Sun", "SUN")
    sun_data.energy = CFG["sun_strength"]
    sun_data.angle = math.radians(CFG["sun_angle_deg"])
    sun_data.color = CFG["sun_color"]
    sun = bpy.data.objects.new("RN_Sun", sun_data)
    scene.collection.objects.link(sun)
    sun.rotation_euler = sun_dir.to_track_quat("-Z", "Y").to_euler()
    return sun


def set_temperature(light, kelvin):
    try:
        light.use_temperature = True
        light.temperature = kelvin
    except Exception:
        light.color = (1.0, 0.486, 0.149)


def area_lamp(name, loc, size_x, size_y, power, shape="RECTANGLE", direction=None, kelvin=None,
              camera_visible=False, glossy_visible=True):
    """LED strips, pendants and other diffuse fixtures. Emits straight down unless `direction` is
    given. `power` is multiplied by the master dimmer CFG["lights"]; nothing is made when it is 0."""
    if CFG["lights"] <= 0:
        return None
    ld = bpy.data.lights.new(name, "AREA")
    ld.shape = shape
    ld.size = size_x
    if shape in ("RECTANGLE", "ELLIPSE"):
        ld.size_y = size_y
    ld.energy = power * CFG["lights"]
    set_temperature(ld, kelvin or CFG["kelvin"])
    ob = bpy.data.objects.new(name, ld)
    scene.collection.objects.link(ob)
    ob.location = loc
    if direction is not None:
        ob.rotation_euler = Vector(direction).normalized().to_track_quat("-Z", "Y").to_euler()
    ob.visible_camera = camera_visible
    ob.visible_glossy = glossy_visible
    return ob


def spot_lamp(name, loc, direction, power, cone_deg=40.0, blend=0.45, kelvin=None):
    if CFG["lights"] <= 0:
        return None
    ld = bpy.data.lights.new(name, "SPOT")
    ld.energy = power * CFG["lights"]
    ld.spot_size = math.radians(cone_deg)
    ld.spot_blend = blend
    ld.shadow_soft_size = 0.02
    set_temperature(ld, kelvin or CFG["kelvin"])
    ob = bpy.data.objects.new(name, ld)
    scene.collection.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = Vector(direction).normalized().to_track_quat("-Z", "Y").to_euler()
    return ob


def fill_light(loc, direction, size=(6.0, 2.2), power=8.0, kelvin=5600):
    """Soft daylight fill that is invisible to the camera and in reflections. Use it where a
    cutaway leaves a deep unlit space in front of the room. Keep it weak: at 120 W this washed a
    sofa 1.4 m away to white, 8 to 30 W was right. Not affected by the lamp dimmer."""
    if power <= 0:
        return None
    ld = bpy.data.lights.new("RN_fill", "AREA")
    ld.shape = "RECTANGLE"
    ld.size, ld.size_y = size
    ld.energy = power
    set_temperature(ld, kelvin)
    ob = bpy.data.objects.new("RN_fill", ld)
    scene.collection.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = Vector(direction).normalized().to_track_quat("-Z", "Y").to_euler()
    ob.visible_camera = False
    ob.visible_glossy = False
    return ob


def emitter_materials(*prefixes, strength=6.0, off_color=(0.7, 0.7, 0.68)):
    """Model materials that stand for a glowing surface (LED diffusers, lamp discs). They glow at
    CFG["kelvin"] when the lamps are on and turn into a plain diffuser when they are off.
    The real illumination should come from area_lamp(): tiny emissive faces render noisily."""
    for m in bpy.data.materials:
        if any(p in m.name for p in prefixes):
            if CFG["lights"] > 0:
                build_emission(m, CFG["kelvin"], strength * min(CFG["lights"], 1.5))
            else:
                build_plain(m, off_color, rough=0.45)


def lens_disc(name, loc, direction, radius=0.016, strength=30.0):
    """Small glowing disc for the front of a spotlight head, so a lit spot reads as lit."""
    if "lens" not in M:
        if CFG["lights"] > 0:
            M["lens"] = build_emission(new_mat("RN_spot_lens"), CFG["kelvin"], strength * min(CFG["lights"], 1.5))
        else:
            M["lens"] = build_plain(new_mat("RN_spot_lens"), (0.05, 0.05, 0.05), rough=0.12)
    d = Vector(direction).normalized()
    n_seg = 24
    ring = [(radius * math.cos(2 * math.pi * i / n_seg), radius * math.sin(2 * math.pi * i / n_seg), 0.0) for i in range(n_seg)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(ring, [], [tuple(range(n_seg))])
    me.update()
    me.materials.append(M["lens"])
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    mw = d.to_track_quat("Z", "Y").to_matrix().to_4x4()
    mw.translation = Vector(loc)
    ob.matrix_world = mw
    return ob


# =========================================================================== render
def setup_render():
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    device_ok = False
    for dev_type in ("OPTIX", "CUDA", "METAL", "HIP", "ONEAPI"):
        try:
            prefs.compute_device_type = dev_type
            prefs.get_devices()
            gpus = [d for d in prefs.devices if d.type == dev_type]
            if gpus:
                for d in prefs.devices:
                    d.use = d.type == dev_type
                device_ok = True
                print("GPU", dev_type, [d.name for d in gpus])
                break
        except Exception:
            continue
    scene.cycles.device = "GPU" if device_ok else "CPU"
    if not device_ok:
        print("GPU not available: rendering on CPU, expect it to be much slower")

    final = ARGS.quality == "final"
    scene.render.resolution_x, scene.render.resolution_y = (int(v) for v in CFG["res"])
    scene.render.resolution_percentage = ARGS.scale or (200 if final else 100)
    if ARGS.border:
        bx0, by0, bx1, by1 = (float(v) for v in ARGS.border.split(","))
        scene.render.use_border = True
        scene.render.use_crop_to_border = True
        scene.render.border_min_x, scene.render.border_max_x = bx0, bx1
        scene.render.border_min_y, scene.render.border_max_y = 1.0 - by1, 1.0 - by0
    scene.cycles.samples = 1024 if final else 160
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.01 if final else 0.03
    scene.cycles.use_denoising = True
    try:
        scene.cycles.denoiser = "OPENIMAGEDENOISE"
        scene.cycles.denoising_use_gpu = device_ok
    except Exception as ex:
        print("denoiser setting skipped", ex)
    scene.cycles.max_bounces = 12
    scene.cycles.diffuse_bounces = 6
    scene.cycles.glossy_bounces = 6
    scene.cycles.transmission_bounces = 12
    # A scene that sets more (layered foliage seen or crossed by the sun) keeps its value
    scene.cycles.transparent_max_bounces = max(24, scene.cycles.transparent_max_bounces)
    scene.cycles.caustics_reflective = False
    scene.cycles.caustics_refractive = False
    scene.cycles.sample_clamp_indirect = 8.0
    scene.cycles.blur_glossy = 1.0

    # Stored in the .blend for anyone who opens it; the PNG's look is applied by post.py
    vs = scene.view_settings
    vs.view_transform = "AgX"
    for look in (CFG["look"], "AgX - " + CFG["look"], "None"):
        try:
            vs.look = look
            break
        except Exception:
            continue
    vs.exposure = CFG["exposure"]


def finish():
    """Render to a linear EXR, then run the photographic finishing into a PNG beside it."""
    setup_render()
    final = ARGS.quality == "final"
    name = ARGS.name or ("final" if final else "preview")
    exr_dir = os.path.join(ARGS.out, "exr")
    os.makedirs(exr_dir, exist_ok=True)
    exr_path = os.path.join(exr_dir, name + ".exr")
    png_path = os.path.join(ARGS.out, name + ".png")
    scene.render.image_settings.file_format = "OPEN_EXR"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "16"
    try:
        scene.render.image_settings.exr_codec = "ZIP"
    except Exception:
        pass
    scene.render.filepath = exr_path

    if ARGS.save_blend:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(ARGS.save_blend), compress=True)
        print("SAVED blend", ARGS.save_blend)

    bpy.ops.render.render(write_still=True)
    print("RENDERED", exr_path)

    here = os.path.dirname(os.path.abspath(__file__))
    if here not in sys.path:
        sys.path.insert(0, here)
    import post

    post.process(exr_path, png_path, CFG)
    return png_path
