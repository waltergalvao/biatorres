"""Inspect a SketchUp GLB export before building a render scene. Changes nothing.

    blender -b --factory-startup --python inspect_model.py -- --glb <model.glb> --out <dir>
        [--sketchup <sketchup.json> --view active]  (what sketchup_export.rb wrote: camera, materials)
        [--eye x,y,z --target x,y,z --fov 35]       (or the camera from the SketchUp Ruby console, inches)

Writes into <dir>:
  report.txt      everything printed below, to read and to quote from when asking the user
  report.json     the same data, machine readable
  tex/*.png       every texture in the model, shrunk, named after its material
  view_top.png    plan view with the ceiling cut away
  view_camera.png the SketchUp view, if a camera was given (looks through a wall when needed)

In the two views, materials without a texture show as plain gray whatever their real colour is.
"""
import argparse
import json
import math
import os
import re
import sys

import bpy
from mathutils import Vector

IN = 0.0254
# Names that mark a light source. Kept narrow on purpose: "light", "lamp" and "spot" also match
# cushions, lamp bodies and track rails.
LIGHT_RE = re.compile(r"kelvin|\bled\b|\bluz\b|emiss|ilumin", re.IGNORECASE)
GLASS_WORDS = ("glass", "vidro", "translucent", "transl")

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--glb", required=True)
ap.add_argument("--out", required=True)
ap.add_argument("--eye", default=None)
ap.add_argument("--target", default=None)
ap.add_argument("--fov", type=float, default=35.0)
ap.add_argument("--sketchup", default=None, help="sketchup.json written by sketchup_export.rb")
ap.add_argument("--view", default="active", help="'active' (what was on screen) or a scene name")
A = ap.parse_args(argv)
# Blender resolves relative paths against the drive root, not the working folder: make them absolute.
A.out = os.path.abspath(A.out)
A.glb = os.path.abspath(A.glb)
os.makedirs(os.path.join(A.out, "tex"), exist_ok=True)

# What SketchUp itself said about the model, when the export came through sketchup_export.rb.
SU = SU_VIEW = None
if A.sketchup:
    with open(os.path.abspath(A.sketchup), encoding="utf-8") as f:
        SU = json.load(f)
    if SU.get("status") != "done":
        sys.exit("sketchup.json is not finished: status %s %s" % (SU.get("status"), SU.get("error", "")))
    want = A.view.lower()
    SU_VIEW = (next((v for v in SU["views"] if v["name"].lower() == want), None)
               or next((v for v in SU["views"] if want in v["name"].lower()), None))
    if SU_VIEW and SU_VIEW["perspective"] and not A.eye:
        A.eye = ",".join(str(v) for v in SU_VIEW["eye_in"])
        A.target = ",".join(str(v) for v in SU_VIEW["target_in"])
        A.fov = SU_VIEW["fov_v_deg"]

LINES = []


def say(*parts):
    line = " ".join(str(p) for p in parts)
    print(line)
    LINES.append(line)


bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=A.glb)
scene = bpy.context.scene
meshes = [o for o in scene.objects if o.type == "MESH"]


def bounds(o):
    pts = [o.matrix_world @ Vector(c) for c in o.bound_box]
    return [min(p[i] for p in pts) for i in range(3)], [max(p[i] for p in pts) for i in range(3)]


B = {o.name: bounds(o) for o in meshes}


def fmt(v):
    return "(%.2f, %.2f, %.2f)" % tuple(v)


def slot_mats(o):
    return [s.material for s in o.material_slots if s.material]


# --------------------------------------------------------------------------- overall
mn = [min(B[o.name][0][i] for o in meshes) for i in range(3)]
mx = [max(B[o.name][1][i] for o in meshes) for i in range(3)]
tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in meshes)
say("=== MODEL ===")
say("file", os.path.basename(A.glb))
say("objects", len(scene.objects), "meshes", len(meshes), "triangles", tris)
say("extent  min", fmt(mn), "max", fmt(mx), "size", fmt([mx[i] - mn[i] for i in range(3)]), "metres")
cams = [o.name for o in scene.objects if o.type == "CAMERA"]
lights = [o.name for o in scene.objects if o.type == "LIGHT"]
say("cameras in file:", cams or "none (SketchUp exports none: it comes from sketchup.json or the Ruby console line)")
say("lights in file:", lights or "none (SketchUp exports none: look for light-like materials below)")

mirrored = 0
for o in meshes:
    if o.matrix_world.to_3x3().determinant() < 0:
        a = o.data.attributes.get("custom_normal")
        if a is not None:
            o.data.attributes.remove(a)
            mirrored += 1
say("mirrored meshes with custom normals:", mirrored, "(render black unless fixed; render_lib.start() fixes them)")

# --------------------------------------------------------------------------- materials
use = {}
for o in meshes:
    names = [m.name for m in slot_mats(o)] or ["<no material>"]
    for n in names:
        e = use.setdefault(n, {"objects": 0, "faces": 0, "mn": [1e9] * 3, "mx": [-1e9] * 3})
        e["objects"] += 1
        e["faces"] += len(o.data.polygons)
        for i in range(3):
            e["mn"][i] = min(e["mn"][i], B[o.name][0][i])
            e["mx"][i] = max(e["mx"][i], B[o.name][1][i])

mat_rows = []
for m in bpy.data.materials:
    if m.name not in use:
        continue
    col = alpha = tex = None
    emit = 0.0
    if m.node_tree:
        for n in m.node_tree.nodes:
            if n.type == "TEX_IMAGE" and n.image and tex is None:
                tex = "%dx%d" % (n.image.size[0], n.image.size[1])
                img = n.image.copy()
                w, h = img.size
                s = 512 / max(w, h, 1)
                if s < 1:
                    img.scale(max(1, int(w * s)), max(1, int(h * s)))
                safe = re.sub(r"[^A-Za-z0-9]+", "_", m.name).strip("_")[:40] or "material"
                img.filepath_raw = os.path.join(A.out, "tex", safe + ".png")
                img.file_format = "PNG"
                try:
                    img.save()
                except Exception as ex:
                    print("texture not saved", m.name, ex)
                bpy.data.images.remove(img)
            if n.type == "BSDF_PRINCIPLED":
                col = [round(v, 3) for v in n.inputs["Base Color"].default_value][:3]
                alpha = round(n.inputs["Alpha"].default_value, 3)
                try:
                    emit = float(n.inputs["Emission Strength"].default_value)
                    ec = n.inputs["Emission Color"].default_value
                    if max(ec[0], ec[1], ec[2]) <= 0.0:
                        emit = 0.0
                except Exception:
                    emit = 0.0
    low = m.name.lower()
    flags = []
    if emit > 0 or LIGHT_RE.search(m.name):
        flags.append("LIGHT?")
    if (alpha is not None and alpha < 0.95) or any(w in low for w in GLASS_WORDS):
        flags.append("GLASS?")
    e = use[m.name]
    mat_rows.append({"name": m.name, "objects": e["objects"], "faces": e["faces"], "color": col, "alpha": alpha,
                     "texture": tex, "flags": flags, "min": [round(v, 2) for v in e["mn"]], "max": [round(v, 2) for v in e["mx"]]})
mat_rows.sort(key=lambda r: -r["faces"])

say("")
say("=== MATERIALS (%d in use; where = bounding box of everything using it) ===" % len(mat_rows))
for r in mat_rows:
    say("%-44s objs %4d faces %7d  %s  %-9s %-13s x[%.2f..%.2f] y[%.2f..%.2f] z[%.2f..%.2f]" % (
        r["name"][:44], r["objects"], r["faces"], "tex " + r["texture"] if r["texture"] else "color " + str(r["color"]),
        "a=%s" % r["alpha"], " ".join(r["flags"]), r["min"][0], r["max"][0], r["min"][1], r["max"][1], r["min"][2], r["max"][2]))

none = use.get("<no material>")
say("")
say("=== MESHES WITHOUT A MATERIAL ===")
if none:
    say("%d meshes, %d faces. SketchUp's default material exports like this: usually walls, ceiling and" % (none["objects"], none["faces"]))
    say("skirting, which should become wall paint, but check the small ones (feet, caps, trims).")
    rows = sorted((o for o in meshes if not slot_mats(o)),
                  key=lambda o: -max(B[o.name][1][i] - B[o.name][0][i] for i in range(3)))
    for o in rows[:20]:
        a, b = B[o.name]
        say("  %-18s min %s size %s faces %d" % (o.name[:18], fmt(a), fmt([b[i] - a[i] for i in range(3)]), len(o.data.polygons)))
else:
    say("none")

# --------------------------------------------------------------------------- what SketchUp says
# A name that says nothing about the material: Material44, *44, [Color M07], [Color_007]3.
GENERIC_RE = re.compile(r"^(\*\d+|material\s?\d+|\[colou?r[ _][\w ]*\]\d*|<.*>|\d+)$", re.IGNORECASE)
su_rows = []
if SU:
    glb_names = {r["name"] for r in mat_rows}

    def glb_name(m):
        # SketchUp's automatic names change on export: Material44 becomes *44.
        auto = re.fullmatch(r"Material(\d+)", m["name"])
        for cand in (m["name"], m["display_name"], "*" + auto.group(1) if auto else None):
            if cand in glb_names:
                return cand
        return None

    info = SU["model"]
    say("")
    say("=== WHAT SKETCHUP SAYS (sketchup.json, export %s) ===" % SU.get("export_id"))
    say("model:", info["title"], "| SketchUp", info["sketchup_version"], "| units", info["length_unit"])
    if info["georeferenced"] or info["north_angle_deg"]:
        say("north: the +Y axis turned %.1f degrees clockwise" % info["north_angle_deg"])
    else:
        say("north: not set in the model. Ask which way the window faces, or assume and say so.")
    if info["active_section_cut"]:
        say("a section cut was active on screen. The GLB is NOT cut: whatever the cut hid is still in it.")
    if info["unsaved_changes"]:
        say("the model had unsaved changes when it was exported.")
    say("hidden tags, left out of the GLB:", [t["name"] for t in SU["tags"] if not t["visible"]] or "none")
    for v in SU["views"]:
        kind = "perspective, vertical fov %.1f" % v["fov_v_deg"] if v["perspective"] else "parallel projection"
        say("  view %-30s %s%s" % (v["name"][:30], kind, ", two-point" if v.get("two_point_perspective") else ""))
    if SU_VIEW is None:
        say("  No view named %r in sketchup.json." % A.view)
    elif not SU_VIEW["perspective"]:
        say("  The view %r is a parallel projection, a plan or an elevation. A photo needs a perspective" % SU_VIEW["name"])
        say("  view: ask the user to frame the shot in SketchUp (Camera > Perspective), then read the camera")
        say("  again with RenderInteriorExport.run(out, glb: false).")
    elif SU_VIEW.get("two_point_perspective"):
        say("  The view %r uses two-point perspective. render_lib has no lens shift: expect verticals to lean." % SU_VIEW["name"])

    say("")
    say("=== MATERIALS AS SKETCHUP HAS THEM (visible area; the finish is there only if set in Enscape) ===")
    for m in SU["materials"]:
        e = m.get("enscape")
        if e:
            finish = "rough %.2f metal %.2f" % (e.get("Roughness", 0.5), e.get("Metallic", 0.0))
            if e.get("IsSolidGlass") == "true" or e.get("Opacity", 1.0) < 0.95:
                finish += " GLASS opacity %.2f" % e.get("Opacity", 1.0)
            if e.get("EmissiveStrength", 0.0) > 0:
                finish += " GLOWS %s x%s" % (e.get("EmissiveColor"), e.get("EmissiveStrength"))
        else:
            finish = "no finish data"
        tex = m.get("texture")
        look = ("tex %s, repeat %.2fx%.2f m" % (tex["file"][:22], tex["repeat_m"][0], tex["repeat_m"][1]) if tex
                else "rgb %s" % (m["color"],))
        # Nothing to go on: a plain colour, a name that says nothing, no Enscape data, and big enough to show.
        ask = not e and not tex and GENERIC_RE.match(m["name"]) and m["area_m2"] >= 0.5
        row = dict(m, glb_name=glb_name(m), ask=bool(ask))
        su_rows.append(row)
        label = m["name"] + (" = " + row["glb_name"] if row["glb_name"] not in (None, m["name"]) else "")
        say("%-4s%-34s %7.2f m2  %-28s %-42s tags %s | in %s" % (
            "ASK" if ask else "", label[:34], m["area_m2"], finish, look[:42], m["tags"][:3], (m["components"] or m["in"])[:3]))
    d = SU.get("default_material")
    if d:
        say("    %-34s %7.2f m2  SketchUp's default material: no colour and no finish. tags %s" % (
            "<default>", d["area_m2"], d["tags"][:4]))
    missing = sorted(glb_names - {r["glb_name"] for r in su_rows})
    if missing:
        say("in the GLB but not in sketchup.json:", missing)
    say("ASK marks a surface with a plain colour, a name that says nothing and no Enscape data: the model")
    say("does not say what it is. Ask the user about those only. For the rest, the name, the texture (its")
    say("file name too) and the Enscape numbers are the spec.")

    say("")
    say("=== LIGHT FIXTURE HINTS FROM SKETCHUP (components that look like lamps, by name or plugin data) ===")
    for h in SU.get("light_hints", []):
        say("  %-40s x%-3d (%s) at %s" % (h["component"][:40], h["count"], h["why"], h["positions_m"][:4]))
    if not SU.get("light_hints"):
        say("  none")

# --------------------------------------------------------------------------- big surfaces
say("")
say("=== LARGEST SURFACES ===")
big = []
for o in meshes:
    a, b = B[o.name]
    s = [b[i] - a[i] for i in range(3)]
    area = max(s[0] * s[1], s[0] * s[2], s[1] * s[2])
    if area > 1.0:
        big.append((area, o, a, s))
big.sort(key=lambda t: -t[0])
for area, o, a, s in big[:30]:
    par = o.parent.name[:16] if o.parent else ""
    say("  %-18s %5.1f m2 min %s size %s mats %s parent %s" % (
        o.name[:18], area, fmt(a), fmt(s), [m.name[:26] for m in slot_mats(o)] or ["<none>"], par))

# coplanar flat layers: a classic source of banding on floors
flat = [(o, a, s) for area, o, a, s in big if s[2] < 0.03]
pairs = []
for i in range(len(flat)):
    for j in range(i + 1, len(flat)):
        (o1, a1, s1), (o2, a2, s2) = flat[i], flat[j]
        top1, top2 = a1[2] + s1[2], a2[2] + s2[2]
        overlap_x = min(a1[0] + s1[0], a2[0] + s2[0]) - max(a1[0], a2[0])
        overlap_y = min(a1[1] + s1[1], a2[1] + s2[1]) - max(a1[1], a2[1])
        if abs(top1 - top2) < 0.001 and overlap_x > 0.5 and overlap_y > 0.5:
            pairs.append((o1.name, o2.name, round(top1, 4)))
if pairs:
    say("")
    say("=== COPLANAR FLAT LAYERS (will band or flicker; lift the upper finish by 0.6 mm with rl.lift) ===")
    for p in pairs[:10]:
        say("  %s and %s share a top at z=%s" % p)

# --------------------------------------------------------------------------- light-like geometry
say("")
say("=== LIGHT-LIKE GEOMETRY (grouped by height; these mark where fixtures are) ===")
light_mats = {r["name"] for r in mat_rows if "LIGHT?" in r["flags"]}
groups = {}
for o in meshes:
    me = o.data
    if not any(m.name in light_mats for m in slot_mats(o)):
        continue
    m3 = o.matrix_world.to_3x3()
    for p in me.polygons:
        mat = me.materials[p.material_index] if me.materials else None
        if not mat or mat.name not in light_mats:
            continue
        c = o.matrix_world @ p.center
        key = (mat.name[:26], round(c.z, 1))
        g = groups.setdefault(key, {"n": 0, "mn": [1e9] * 3, "mx": [-1e9] * 3, "nrm": Vector((0, 0, 0))})
        g["n"] += 1
        g["nrm"] += (m3 @ p.normal).normalized()
        for i in range(3):
            g["mn"][i] = min(g["mn"][i], c[i])
            g["mx"][i] = max(g["mx"][i], c[i])
if groups:
    for (name, z), g in sorted(groups.items(), key=lambda kv: (-kv[0][1], kv[0][0])):
        nn = g["nrm"].normalized() if g["nrm"].length > 0 else g["nrm"]
        say("  %-26s z~%.1f faces %4d  x[%.2f..%.2f] y[%.2f..%.2f] z[%.2f..%.2f] facing %s" % (
            name, z, g["n"], g["mn"][0], g["mx"][0], g["mn"][1], g["mx"][1], g["mn"][2], g["mx"][2], fmt(nn)))
    say("  A material's NAME often carries the colour temperature the architect chose (e.g. 3000Kelvins).")
    say("  Groups of only a few faces are usually colour swatches inside a lamp component: ignore them.")
else:
    say("  none found by name or emission. Ask the user where the lamps are.")

# --------------------------------------------------------------------------- top-level structure
say("")
say("=== TOP-LEVEL GROUPS ===")
roots = [o for o in scene.objects if o.parent is None]
level = roots[0].children if len(roots) == 1 else roots
shown = 0
for o in level:
    stack, n_mesh = [o], 0
    while stack:
        cur = stack.pop()
        stack.extend(cur.children)
        n_mesh += cur.type == "MESH"
    if n_mesh and shown < 60 and not re.fullmatch(r"(Node_\d+|3DGeom-\d+(\.\d+)?)", o.name):
        say("  %-40s meshes %d" % (o.name[:40], n_mesh))
        shown += 1
if not shown:
    say("  (no named groups: the model's components are unnamed)")
empties = [o.name for o in level if o.type == "EMPTY" and not o.children
           and not re.fullmatch(r"Node_\d+", o.name)]
if empties:
    say("  empty nodes, usually SketchUp scene (saved view) names:", empties[:20])

# --------------------------------------------------------------------------- views
scene.render.engine = "BLENDER_WORKBENCH"
sh = scene.display.shading
sh.light = "STUDIO"
sh.color_type = "TEXTURE"
sh.show_cavity = True
scene.display.render_aa = "8"
scene.world = bpy.data.worlds.new("W")
scene.render.image_settings.file_format = "PNG"

size = [mx[i] - mn[i] for i in range(3)]
top_data = bpy.data.cameras.new("Top")
top_data.type = "ORTHO"
top_data.ortho_scale = max(size[0], size[1] * 1.5) * 1.15
cut = mn[2] + size[2] * 0.8  # start below the ceiling
top_data.clip_start = (mx[2] + 5.0) - cut
top_data.clip_end = 60
top = bpy.data.objects.new("Top", top_data)
scene.collection.objects.link(top)
top.location = ((mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, mx[2] + 5.0)
scene.camera = top
scene.render.resolution_x, scene.render.resolution_y = 1500, 1000
scene.render.filepath = os.path.join(A.out, "view_top.png")
bpy.ops.render.render(write_still=True)
say("")
say("=== VIEWS ===")
say("view_top.png: plan, +X to the right and +Y up, cut at z=%.2f" % cut)

cam_info = None
if A.eye and A.target:
    eye = Vector([float(v) for v in A.eye.split(",")]) * IN
    tgt = Vector([float(v) for v in A.target.split(",")]) * IN
    d = (tgt - eye).normalized()
    dg = bpy.context.evaluated_depsgraph_get()
    hits, origin = [], eye.copy()
    for _ in range(4):
        hit, loc, nrm, idx, obj, _m = scene.ray_cast(dg, origin, d)
        if not hit:
            break
        hits.append((round((loc - eye).dot(d), 3), obj.name))
        origin = loc + d * 0.003
    clip = 0.05
    if len(hits) >= 2 and 0.02 < hits[1][0] - hits[0][0] < 0.6:
        clip = hits[1][0] + 0.012
    cd = bpy.data.cameras.new("SU")
    cd.sensor_fit = "VERTICAL"
    cd.sensor_height = 24.0
    cd.lens = 12.0 / math.tan(math.radians(A.fov) / 2)
    cd.clip_start = clip
    cd.clip_end = 200
    cam = bpy.data.objects.new("SU", cd)
    scene.collection.objects.link(cam)
    cam.location = eye
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam
    aspect = SU_VIEW["aspect"] if SU_VIEW else 1400 / 788
    scene.render.resolution_x, scene.render.resolution_y = 1400, round(1400 / aspect)
    scene.render.filepath = os.path.join(A.out, "view_camera.png")
    bpy.ops.render.render(write_still=True)
    inside = all(mn[i] <= eye[i] <= mx[i] for i in range(3))
    cam_info = {"eye_m": [round(v, 3) for v in eye], "direction": [round(v, 3) for v in d], "clip_start": round(clip, 3),
                "inside_model_bounds": inside, "first_hits": hits}
    say("view_camera.png: eye", fmt(eye), "m, height %.2f m, looking" % eye.z, fmt(d))
    say("  first surfaces along the view (distance m, object):", hits)
    if clip > 0.06:
        say("  The camera is OUTSIDE the room and looks through a wall: this view is a cutaway.")
        say("  render_lib.sketchup_camera() handles it (rays start %.2f m out). Tell the user." % clip)
    elif not inside:
        say("  The camera is outside the model's bounds but nothing blocks the view from there.")
    else:
        say("  The camera is inside the room.")
else:
    say("no perspective camera: pass --sketchup, or --eye and --target from the Ruby console line, to check the framing")

with open(os.path.join(A.out, "report.txt"), "w", encoding="utf-8") as f:
    f.write("\n".join(LINES) + "\n")
with open(os.path.join(A.out, "report.json"), "w", encoding="utf-8") as f:
    json.dump({"file": os.path.basename(A.glb), "min": mn, "max": mx, "triangles": tris, "mirrored_fixed": mirrored,
               "materials": mat_rows, "coplanar": pairs, "camera": cam_info,
               "sketchup_view": SU_VIEW, "sketchup_materials": su_rows}, f, indent=1, ensure_ascii=False)
print("REPORT", os.path.join(A.out, "report.txt"))
