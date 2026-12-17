"""Balcony (varanda) with barbecue worktop: cutaway view towards the cabinets and the metro-tile wall.

    blender -b --factory-startup --python render/varanda-gaudi/scene.py -- --quality preview
    blender -b --factory-startup --python render/varanda-gaudi/scene.py -- --quality final --name varanda_final_v2
    blender -b --factory-startup --python render/varanda-gaudi/scene.py -- --quality final --name varanda_eye_final --set view=eye

Two views. "main" is the architect's own SketchUp view, a cutaway seen from outside. "eye" is an
ADDITION for the presentation: a photograph taken standing inside the balcony, with the model
whole (no cut), same light and materials.

The model is not in git. sketchup_export.rb writes model.glb into this folder.

Material spec, read from the SketchUp model (not yet confirmed by the user; ASSUMPTION marks a guess):
  floor              Material44 "piso.JPG", 90 x 90 light grey cement-look porcelain, matte (ASSUMPTION: finish)
  back wall          migat-blanco, bevelled white metro tile 20 x 10, glossy glaze (ASSUMPTION: finish)
  cabinet fronts     graphite MDF (texture is a flat colour), Enscape roughness 0.66
  carcasses          Branco TX white MDF, Enscape roughness 0.48
  worktop, low wall  Material43 "Granito preto São Gabriel", polished (ASSUMPTION: finish)
  sinks              rectangular "inox 304 polido"; round bowl [Color M02] (ASSUMPTION: brushed stainless)
  tall panel, left   [Color M07] dark grey (ASSUMPTION: matte paint)
  hardware           Ferragem and DOBRADIÇAS, Enscape metal 0.92 / 0.93
  walls, ceiling     SketchUp default: white matte paint
  lamps              none in the model: daylight only (ASSUMPTION)
  faucet             NOT IN THE MODEL (checked in SketchUp, hidden tags included). ADDITION asked for
                     by the client: single-lever gooseneck, brushed stainless (ASSUMPTION: finish
                     and model), behind the round bowl. Switch: faucet=0 removes it.
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.environ.get("RENDER_LIB") or os.path.join(HERE, "..", "..", ".claude", "skills", "render-interior", "scripts"))

import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402
import render_lib as rl  # noqa: E402

CFG = rl.start(__file__, dict(
    # SketchUp screen view on scene PLANT.ORIGINAL, perspective, read on 2026-12-11. A cutaway seen
    # from outside and a little above the slab, like the architect's own view.
    eye_in=(51.829, -28.82, 103.674),
    target_in=(98.92, 168.313, 37.876),
    fov_v_deg=35.0,
    res=(1600, 884),  # aspect 1.8104, as in SketchUp
    view="main",  # "main" = the architect's cutaway; "eye" = standing inside (ADDITION, see below)
    # ASSUMPTION: north is not set in the model, so the sun direction is free. In the model the
    # balcony is open on the left (x-, above a 20 cm granite kerb) and on the front (y-, above a
    # 42 cm low wall). The sun comes from the front left, mid-afternoon, about 45 degrees up.
    sun_dir=(0.5, 0.5, -0.75),
    sun_strength=28.0,  # direct sun, no sheers here (the living room's 120 went through sheers)
    sun_angle_deg=3.0,  # a slightly hazy sun: shadow edges soften with distance
    sky_strength=0.85,
    sky_sat=0.45,  # a slightly hazy sky: with the full blue, every shadow on the white walls went blue
    exposure=-2.5,
    wb_temp=6600.0,
    hl_thr=0.7,
    grain=0.0,  # the client asked for no grain
    backdrop=2.5,  # main view only: soft studio grey around the cutaway instead of the sky
    section_tone=0.75,  # main view only: cut faces as light plaster, not SketchUp's black fill
    # Active SketchUp section plane "Section 3": y = 3.2146 m, keeping the +y side.
    cut_y=3.2146,
    # ADDITION, not in the architect's model: the client asked for the sink faucet. 0 removes it.
    faucet=1.0,
    # The eye-level view (ADDITION): where the photographer stands and what the lens points at.
    eye_pos=(2.35, 2.28, 1.60),
    eye_target=(2.45, 4.80, 0.95),
    eye_fov=52.0,
    eye_exposure=-2.25,  # indoors the photographer opens up a little; the main view uses `exposure`
    # The "photo" view (ADDITION): a centred, level architectural shot from the front edge of the
    # balcony, showing ceiling, both side walls, the floor and the open left side with the
    # surroundings. Reached with --set view=photo.
    # The front edge is as far back as the camera can stand (a 42 cm low wall closes the front).
    # Low, with the lens shifted down a little, so it sees about three rows of floor tiles.
    photo_pos=(2.48, 2.02, 1.18),
    photo_target=(2.48, 5.40, 1.02),
    photo_fov=68.0,  # vertical, on a 4:3 frame: about 84 degrees across, a 17 mm lens
    photo_focus=3.3,  # focus on the tile wall; the trees outside go slightly soft
    photo_fstop=3.2,
    # ASSUMPTION: a lower afternoon sun from the open left side, filtered by street trees, so it
    # falls on the floor in dappled patches instead of one hard diagonal.
    photo_sun_dir=(0.8, 0.22, -0.52),
    photo_sun_strength=40.0,
    photo_sun_angle=0.7,  # close to the real sun's 0.53 degrees: leaf gaps print as soft-edged dapples
    photo_sky_sat=0.6,
    photo_exposure=-2.2,
    photo_wb=7000.0,  # the open side sees a lot of blue sky: the white point is set warmer to keep whites white
    photo_look="Medium High Contrast",
    surroundings=1.0,  # ASSUMPTION: trees and a residential block outside; 0 removes them
))
EYE = CFG["view"] in ("eye", "photo")
PHOTO = CFG["view"] == "photo"
if CFG["view"] == "eye":
    CFG["res"] = (1600, 1068)  # 3:2, like a camera frame
    CFG["exposure"] = CFG["eye_exposure"]
if PHOTO:
    CFG["res"] = (1600, 1200)  # 4:3
    CFG.update(sun_dir=CFG["photo_sun_dir"], sun_strength=CFG["photo_sun_strength"],
               sun_angle_deg=CFG["photo_sun_angle"], sky_sat=CFG["photo_sky_sat"],
               exposure=CFG["photo_exposure"], wb_temp=CFG["photo_wb"], look=CFG["photo_look"])
M = rl.M

# --------------------------------------------------------------------------- model fixes
# MODEL FIX: the worktop group (granite top and upstand, the granite strip up the tile wall, both
# sinks) exports 4.06 m in front of the room. In SketchUp it sits on the cabinets: its bounds there
# start at y = 4.7989 m. x and z are already right. Every mesh in front of the room belongs to it.
WORKTOP_MIN_Y = 4.7989
group = [o for o in rl.MESHES if rl.BOUNDS[o.name][1].y < 1.9]
dy = WORKTOP_MIN_Y - min(rl.BOUNDS[o.name][0].y for o in group)
names = {o.name for o in group}


def ancestors(o):
    p = o.parent
    while p is not None:
        yield p
        p = p.parent


# Move only the topmost meshes of the group: their children follow.
for o in [o for o in group if not any(p.name in names for p in ancestors(o))]:
    mw = o.matrix_world.copy()
    mw.translation.y += dy
    o.matrix_world = mw
bpy.context.view_layer.update()
for o in rl.MESHES:
    rl.BOUNDS[o.name] = rl.bounds(o)
gmn = Vector([min(rl.BOUNDS[o.name][0][i] for o in group) for i in range(3)])
gmx = Vector([max(rl.BOUNDS[o.name][1][i] for o in group) for i in range(3)])
print("WORKTOP moved", len(group), "meshes by dy=%.4f; now x %.3f-%.3f y %.3f-%.3f z %.3f-%.3f (SketchUp: 1.718-3.876, 4.799-5.394, 0.610-2.440)"
      % (dy, gmn.x, gmx.x, gmn.y, gmx.y, gmn.z, gmx.z))

# The floor's two layers share a top at z = 0.01 and would band.
rl.lift(bpy.data.objects["3DGeom-552"], 0.0006)

# --------------------------------------------------------------------------- materials
# Floor: light grey cement-look porcelain. Joints follow the texture's own 90 cm repeat.
m_floor = rl.find_mat("*44")
image, mapping, _ = rl.capture_image(m_floor)
print("FLOOR uv/m:", rl.uv_per_meter(bpy.data.objects["3DGeom-552"]), "(1.11 = one UV unit per 90 cm tile)")
# A soft sheen (satin, not matte) so the floor picks up the bright opening, as cement-look
# porcelain does in photographs; slightly warm, as the tile image itself is.
rl.build_floor(m_floor, image, mapping, sat=0.75, val=0.92, grout_uv=0.0025, grout_color=(0.30, 0.30, 0.29),
               rough_range=(0.28, 0.46), tile_var=0.025)

# Bevelled white metro tile, glossy glaze. In the model each tile is a flat face with the bevel
# painted in its texture (a plain white image), on a box with SketchUp's default material. The
# faces become real bevelled tiles with a grout joint, so the bevels catch the light; the boxes
# behind them get the same glaze. Layout and sizes are the architect's.
M["tile"], M["grout"] = rl.build_glazed_tile(rl.find_mat("migat-blanco"), rl.new_mat("RN_tile_grout"))
print("TILES bevelled:", sum(1 for o in rl.objects_with_material("migat-blanco") if rl.bevel_tile(o, M["tile"], M["grout"])))
M["tile_plain"] = M["tile"]

# Graphite MDF fronts and white MDF carcasses, finishes from Enscape.
m_front = rl.retexture("grafito_11", rough=0.66, rough_var=0.02, bump_strength=0.0, bevel=0.0012)[0]
rl.add_smudges(m_front, amount=0.06, scale=4.0, streak=3.0)  # fronts that have been touched and wiped
rl.retexture("Branco TX", rough=0.48, rough_var=0.03, bump_strength=0.03, bump_dist=0.0004, bevel=0.0012)

# Black São Gabriel granite, polished.
# The texture is lifted a little so the São Gabriel's green-gold flecks read; at its own values the
# stone printed as flat black.
m_granite = rl.retexture("*43", sat=1.3, val=1.45, rough=0.12, rough_var=0.05, bump_strength=0.02, bump_dist=0.0003, bevel=0.002,
                         **{"Coat Weight": 0.35, "Coat Roughness": 0.04})[0]
rl.add_smudges(m_granite, amount=0.07, scale=5.0)

# Hidden or nearly hidden parts keep their textures with sensible finishes.
rl.retexture("Madeira Crua", rough=0.7, rough_var=0.05, bump_strength=0.1, bump_dist=0.0005)
rl.retexture("Madeira Modelo", rough=0.3, rough_var=0.05, bump_strength=0.08, bump_dist=0.0005)
rl.retexture("Mármore", rough=0.08, rough_var=0.03, bump_strength=0.0)

# Plain colours.
rl.build_paint(M["paint"], (0.86, 0.855, 0.84), rough=0.62)  # white wall paint with a roller texture
for m in rl.mats_with_prefix("[Color M07]"):  # ASSUMPTION: dark grey matte paint
    rl.build_paint(m, (0.042, 0.042, 0.042), rough=0.8, stipple=0.2, uneven=0.06)
for m in rl.mats_with_prefix("inox 304 polido"):
    rl.build_plain(m, (0.62, 0.62, 0.61), rough=0.12, Metallic=1.0)
for m in rl.mats_with_prefix("[Color M02]"):  # ASSUMPTION: brushed stainless bowl
    rl.build_plain(m, (0.6, 0.6, 0.59), rough=0.3, Metallic=1.0)
for m in rl.mats_with_prefix("CROMADO"):
    rl.build_plain(m, (0.8, 0.8, 0.8), rough=0.05, Metallic=1.0)
for m in rl.mats_with_prefix("PRETO"):
    rl.build_plain(m, (0.012, 0.012, 0.012), rough=0.5)
for m in rl.mats_with_prefix("Ferragem"):
    rl.build_plain(m, (0.445, 0.445, 0.445), rough=0.56, Metallic=0.92)
for m in rl.mats_with_prefix("DOBRADI"):
    rl.build_plain(m, (0.88, 0.88, 0.88), rough=0.43, Metallic=0.93)

# The faces of the cut. SketchUp fills them black, which reads as a diagram; here they are a light
# plaster tone, like the edge of a physical model. DEPARTURE from the SketchUp view, colour only.
# No daylight reaches these faces (the part cut away is still there, unseen, right against them),
# so the tone is a flat one shown to the camera only. It lights nothing and reflects in nothing.
M["section"] = rl.new_mat("RN_section_fill")
_nt, _out = rl.fresh(M["section"])
_em = _nt.nodes.new("ShaderNodeEmission")
_em.inputs["Color"].default_value = (CFG["section_tone"], CFG["section_tone"] * 0.99, CFG["section_tone"] * 0.97, 1.0)
_dark = _nt.nodes.new("ShaderNodeBsdfDiffuse")
_dark.inputs["Color"].default_value = (0.3, 0.3, 0.3, 1.0)
_lp = _nt.nodes.new("ShaderNodeLightPath")
_mix = _nt.nodes.new("ShaderNodeMixShader")
_nt.links.new(_lp.outputs["Is Camera Ray"], _mix.inputs[0])
_nt.links.new(_dark.outputs[0], _mix.inputs[1])
_nt.links.new(_em.outputs[0], _mix.inputs[2])
_nt.links.new(_mix.outputs[0], _out.inputs["Surface"])

# --------------------------------------------------------------------------- per-object assignment
# A few tiles in the tile wall carry SketchUp's default material (they show plain white in SketchUp).
# They get a glossy white tile without the bevel, not wall paint.
handled = set()
stats = {"tile_plain": 0}
for o in rl.MESHES:
    mn, mx = rl.BOUNDS[o.name]
    if rl.has_no_material(o) and mn.y > 5.3 and mn.z > 0.9 and (mx - mn).y < 0.02 and (mx - mn).x < 0.35:
        rl.set_all_slots(o, M["tile_plain"])
        stats["tile_plain"] += 1
        handled.add(o.name)
stats["paint"] = rl.paint_unassigned(skip=lambda o, mn, mx: o.name in handled)
print("ASSIGN", stats)

# --------------------------------------------------------------------------- faucet (ADDITION)
# The model has no faucet (searched in SketchUp: every definition and instance, hidden tags and
# nested groups included). The client asked for one, so this is the ONLY object added to the model.
# ASSUMPTION: a modern single-lever gooseneck kitchen faucet in brushed stainless, to match the
# sinks; deck-mounted on the granite behind the round bowl, spout over the bowl.
if CFG["faucet"] > 0:
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    sc = bpy.context.scene
    bowl = rl.objects_with_material("[Color M02]")[0]
    bmn, bmx = rl.BOUNDS[bowl.name]
    cx, cy = (bmn.x + bmx.x) / 2, (bmn.y + bmx.y) / 2
    # the granite upstand behind the bowl, found by a ray 3 cm above the bowl's rim
    hit, loc, *_ = sc.ray_cast(dg, Vector((cx, bmx.y + 0.005, bmx.z + 0.03)), Vector((0, 1, 0)))
    back_y = loc.y if hit else bmx.y + 0.10
    by = (bmx.y + back_y) / 2  # centred in the strip of granite between bowl and upstand
    hit, loc, *_ = sc.ray_cast(dg, Vector((cx, by, bmx.z + 0.30)), Vector((0, 0, -1)))
    deck = loc.z if hit else bmx.z
    BODY_R, TUBE_R = 0.023, 0.0135  # 46 mm body, 27 mm spout tube
    reach = by - (cy + 0.03)  # the water lands a little behind the bowl's centre, over the drain
    arc_r = reach / 2
    riser = 0.25  # height of the arc's centre above the deck
    print("FAUCET base (%.3f, %.3f, %.3f); bowl back edge y %.3f, upstand y %.3f: %.1f cm of granite, base is %.1f cm wide; "
          "reach %.3f, height %.3f" % (cx, by, deck, bmx.y, back_y, (back_y - bmx.y) * 100, 2 * (BODY_R + 0.004) * 100,
                                       reach, riser + arc_r + TUBE_R))
    base = Vector((cx, by, deck))
    parts = []
    # flange and body, one turned piece
    parts.append(rl.lathe_part(rl.rounded(
        [(0.0, 0.0), (BODY_R + 0.004, 0.0), (BODY_R + 0.004, 0.004), (BODY_R, 0.005), (BODY_R, 0.085),
         (TUBE_R + 0.0015, 0.098), (TUBE_R + 0.0015, 0.104), (0.0, 0.104)], 0.0015), base))
    # gooseneck: straight up, half a circle towards the bowl (y-), a short drop
    path = [base + Vector((0, 0, z)) for z in (0.09, 0.14, 0.19, riser)]
    for k in range(1, 33):
        a = math.pi * k / 32
        path.append(base + Vector((0, -arc_r + arc_r * math.cos(a), riser + arc_r * math.sin(a))))
    tip = base + Vector((0, -reach, riser - 0.035))
    path.append(tip)
    parts.append(rl.tube_part(path, TUBE_R))
    # aerator at the outlet
    parts.append(rl.lathe_part(rl.rounded(
        [(TUBE_R - 0.003, -0.004), (TUBE_R + 0.001, -0.004), (TUBE_R + 0.001, 0.016), (TUBE_R - 0.002, 0.018), (0.0, 0.018)], 0.001),
        tip + Vector((0, 0, 0.004)), axis=(0, 0, -1)))
    # single lever on the right side of the body: a round cartridge cap and a slim handle
    cap0 = base + Vector((BODY_R - 0.006, 0, 0.052))
    parts.append(rl.lathe_part(rl.rounded(
        [(0.0, 0.0), (0.017, 0.0), (0.017, 0.026), (0.0145, 0.030), (0.0, 0.030)], 0.002), cap0, axis=(1, 0, 0)))
    lever_dir = Vector((0.55, 0.0, 0.83)).normalized()
    parts.append(rl.lathe_part(rl.rounded(
        [(0.0, 0.0), (0.0062, 0.0), (0.0052, 0.092), (0.0, 0.094)], 0.003),
        cap0 + Vector((0.018, 0, 0.004)), axis=lever_dir, segments=24))
    M["faucet"] = rl.build_plain(rl.new_mat("RN_faucet_brushed_steel"), (0.63, 0.63, 0.62), rough=0.24, Metallic=1.0)
    rl.add_smudges(M["faucet"], amount=0.05, scale=30.0)
    rl.add_mesh("RN_faucet_ADDED", parts, M["faucet"])

# --------------------------------------------------------------------------- camera and daylight
def foliage_material(name, seed, density=1.0, leaf_scale=26.0, clump_scale=0.9):
    """Tree crown: leaf clusters with gaps the sky and the sun come through. Leaves are partly
    translucent, so crowns glow where the sun is behind them. Procedural: nothing downloaded.
    `density` below 1 opens more gaps (for the crowns whose job is to dapple the sun)."""
    mat = rl.new_mat(name)
    nt, out = rl.fresh(mat)
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    off = nt.nodes.new("ShaderNodeVectorMath")
    off.operation = "ADD"
    off.inputs[1].default_value = (seed * 13.1, seed * 7.7, seed * 3.3)
    nt.links.new(geo.outputs["Position"], off.inputs[0])
    clumps = nt.nodes.new("ShaderNodeTexNoise")  # where the branches carry leaves
    clumps.inputs["Scale"].default_value = clump_scale
    clumps.inputs["Detail"].default_value = 6.0
    clumps.inputs["Roughness"].default_value = 0.62
    leaves = nt.nodes.new("ShaderNodeTexVoronoi")  # single leaves, a few centimetres across
    leaves.inputs["Scale"].default_value = leaf_scale
    tint = nt.nodes.new("ShaderNodeTexNoise")
    tint.inputs["Scale"].default_value = 2.5
    for n in (clumps, leaves, tint):
        nt.links.new(off.outputs[0], n.inputs["Vector"])
    lo = 0.40 + (1.0 - density) * 0.14
    has_clump = rl.map_range(nt, clumps.outputs[0], lo, lo + 0.08, 0.0, 1.0, smooth=True)
    is_leaf = rl.map_range(nt, leaves.outputs["Distance"], 0.38, 0.50, 1.0, 0.0, smooth=True)
    mask = rl.math_node(nt, "MULTIPLY", has_clump, is_leaf)
    # Thin the leaves out towards the crown's outline, so it frays like a tree, not a ball.
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.5
    edge = rl.map_range(nt, lw.outputs["Facing"], 0.55, 0.9, 1.0, 0.0, smooth=True)
    mask = rl.math_node(nt, "MULTIPLY", mask, edge)
    color = rl.mix_color(nt, tint.outputs[0], rl.rgba(0.045, 0.085, 0.03), rl.rgba(0.15, 0.20, 0.06))
    diff = nt.nodes.new("ShaderNodeBsdfDiffuse")
    trans = nt.nodes.new("ShaderNodeBsdfTranslucent")
    nt.links.new(color, diff.inputs["Color"])
    nt.links.new(color, trans.inputs["Color"])
    leaf = nt.nodes.new("ShaderNodeMixShader")
    leaf.inputs[0].default_value = 0.45
    nt.links.new(diff.outputs[0], leaf.inputs[1])
    nt.links.new(trans.outputs[0], leaf.inputs[2])
    clear = nt.nodes.new("ShaderNodeBsdfTransparent")
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(mask, mix.inputs[0])
    nt.links.new(clear.outputs[0], mix.inputs[1])
    nt.links.new(leaf.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    return mat


def facade_material(name):
    """A pale residential block across the street: a grid of windows and slab edges, mixed
    towards the sky colour for distance haze."""
    mat = rl.new_mat(name)
    nt, out = rl.fresh(mat)
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geo.outputs["Position"], sep.inputs[0])

    def band(coord, period, lo, hi):
        f = rl.math_node(nt, "FRACT", rl.math_node(nt, "DIVIDE", coord, period))
        return rl.math_node(nt, "MULTIPLY", rl.math_node(nt, "GREATER_THAN", f, lo), rl.math_node(nt, "LESS_THAN", f, hi))

    window = rl.math_node(nt, "MULTIPLY", band(sep.outputs[1], 3.2, 0.18, 0.78), band(sep.outputs[2], 2.9, 0.30, 0.82))
    col = rl.mix_color(nt, window, rl.rgba(0.74, 0.71, 0.65), rl.rgba(0.30, 0.33, 0.36))
    hazed = rl.mix_color(nt, 0.55, col, rl.rgba(0.78, 0.80, 0.84))
    rl.principled(nt, out, **{"Base Color": hazed, "Roughness": 0.8})
    return mat


def add_tree(name, crown_centre, radius, mat, trunk_mat, ground_z=-9.0, seed=0):
    """A street tree: an irregular crown made of overlapping leaf shells (one sphere reads as a
    ball), and a trunk down to the ground."""
    import random
    rnd = random.Random(seed)
    centre = Vector(crown_centre)
    for k in range(7):
        off = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-0.6, 0.8))) * radius * 0.55
        r = radius * rnd.uniform(0.45, 0.7)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=r, location=centre + off)
        ob = bpy.context.active_object
        ob.name = "%s_crown_%d" % (name, k)
        ob.scale = (1.0, 1.0, rnd.uniform(0.7, 0.95))
        ob.data.materials.append(mat)
        for p in ob.data.polygons:
            p.use_smooth = True
    cx, cy, cz = crown_centre
    h = cz - ground_z
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.16, depth=h, location=(cx, cy, ground_z + h / 2))
    trunk = bpy.context.active_object
    trunk.name = name + "_trunk"
    trunk.data.materials.append(trunk_mat)


if PHOTO:
    # ADDITION: a centred architectural photograph from the front edge of the balcony. Model whole,
    # camera level (walls vertical), slight depth of field.
    cam = rl.level_camera(CFG["photo_pos"], CFG["photo_target"], fov_v_deg=CFG["photo_fov"])
    cam.data.dof.use_dof = True
    cam.data.dof.focus_distance = CFG["photo_focus"]
    cam.data.dof.aperture_fstop = CFG["photo_fstop"]
    rl.daylight()
    if CFG["surroundings"] > 0:
        # ASSUMPTION: the real surroundings are unknown. Street trees outside the open left side,
        # their crowns at balcony height, and a pale residential block beyond. They are what the
        # camera sees through the opening, and the sun reaches the floor through their leaves.
        bark = rl.build_plain(rl.new_mat("RN_bark"), (0.05, 0.04, 0.03), rough=0.9)
        # Seen trees: small leaves, so at distance they read as foliage, not dots.
        leaves = [foliage_material("RN_leaves_%d" % i, seed=i + 1, leaf_scale=70.0) for i in range(3)]
        # Out-of-frame trees that dapple the sun: big gaps between leaf clusters. Gaps smaller than
        # the sun's blur at that distance (about 7 cm) printed as an even grey, not as dapples.
        sparse = foliage_material("RN_leaves_sparse", seed=9, density=0.68, leaf_scale=7.0, clump_scale=0.6)
        # Two groups. Through the opening the camera sees out towards x-, y 6 to 50: those trees
        # are in the picture. The sun comes in from x-, y- and about 30 degrees up, so the trees
        # front left, at about 4 m above the balcony floor, are the ones that dapple the floor.
        trees = (((-4.5, 9.0, 1.0), 3.2), ((-7.5, 13.5, 2.0), 3.8), ((-11.0, 19.0, 1.0), 4.2),
                 ((-6.0, 6.5, -1.5), 2.8), ((-5.5, 11.0, -4.0), 3.5),  # seen through the opening
                 ((-4.5, 1.8, 4.2), 3.0), ((-5.5, -1.0, 3.5), 3.0))  # dapple the floor, out of frame
        for i, (c, r) in enumerate(trees):
            add_tree("RN_tree_%d" % i, c, r, sparse if i >= 5 else leaves[i % 3], bark, seed=i + 7)
        # Light passes many leaf layers on its way in. Cycles' default transparency limit counted
        # the sun as blocked after a few, and the floor got no sun at all.
        bpy.context.scene.cycles.transparent_max_bounces = 128
        # Far enough along y that it is in the view through the opening and out of the sun's path.
        rl.add_box("RN_facade_block", (-46.0, 24.0, -9.0), (-30.0, 60.0, 22.0), facade_material("RN_facade"))
    # Above the trees and the block, the camera sees a bright hazy sky, as an interior photograph does.
    rl.backdrop((3.0, 3.2, 3.5), horizon=(3.6, 3.6, 3.6))
elif EYE:
    # ADDITION: a second view, standing inside the balcony at eye height. The model is whole here
    # (no section cut). The camera is level and reaches down with a lens shift, so walls stay vertical.
    rl.level_camera(CFG["eye_pos"], CFG["eye_target"], fov_v_deg=CFG["eye_fov"])
    rl.daylight()
    # Through the open left side the camera would see the empty world below the horizon. It sees a
    # bright hazy sky instead, burnt out as the outside is in an interior photograph.
    # ASSUMPTION: nothing is known about the real surroundings.
    rl.backdrop((3.4, 3.6, 3.9), horizon=(4.2, 4.2, 4.2))
else:
    # The cutaway, as on screen in SketchUp. What lies in front of the cut still shades the balcony.
    print("SECTION cut, hidden:", rl.section_cut((0.0, CFG["cut_y"], 0.0), (0.0, 1.0, 0.0), cap_mat=M["section"]))
    # The floor finish is a thin open sheet, so the cut leaves no loop to cap and its edge showed
    # as a black line along the front of the floor. Close that edge with the section tone.
    fmn, fmx = rl.BOUNDS["3DGeom-551"]
    y = CFG["cut_y"] - 0.0003
    rl.add_plane("RN_section_floor_edge", [(fmn.x, y, fmn.z - 0.002), (fmx.x, y, fmn.z - 0.002),
                                           (fmx.x, y, fmx.z + 0.0008), (fmn.x, y, fmx.z + 0.0008)],
                 M["section"], camera_visible=True)
    rl.sketchup_camera(CFG["eye_in"], target_in=CFG["target_in"], fov_v_deg=CFG["fov_v_deg"])
    rl.daylight()
    # Around the cutaway the camera sees the world. SketchUp shows a flat grey there; here it is a
    # soft studio backdrop, lighter towards the floor. The sky still lights the scene.
    b = CFG["backdrop"]
    rl.backdrop((b * 0.86, b * 0.86, b * 0.87), horizon=(b * 1.12, b * 1.115, b * 1.10))

# The balcony as modelled is open on the left (x-) and on the front (y-). Back and right are closed
# (ASSUMPTION: rooms behind those walls), so daylight enters only where the model is open. The
# model's own slab closes the top.
rl.light_blockers(0.5, 4.5, 1.9, 5.9, 2.7, open_sides=("y-", "x-", "top"))
# ASSUMPTION: what lies outside is unknown. A pale ground plane 9 m below returns some daylight
# upwards onto the ceiling, as a street or a garden would.
rl.add_plane("RN_exterior_ground", [(-400, -400, -9), (400, -400, -9), (400, 400, -9), (-400, 400, -9)], M["ground"])

rl.finish()
