"""Living and dining room: the first project rendered with the render-interior skill.

Kept as the worked example of a complete scene script. Everything that names an object, a material
or a coordinate here is specific to this model, read from the inspection report.

    blender -b --factory-startup --python render/sala-de-estar/scene.py -- --quality preview
    blender -b --factory-startup --python render/sala-de-estar/scene.py -- --quality final --name sala_final --set grain=0.009

The model (`RENDER_SALA DE ESTAR_A.glb`) is not in git. Put it in this folder or pass --glb.

Material spec given by the architect:
  wall panel, TV sideboard, shelves, dining table, side-table top   Carvalho Freijó
  dining chairs                                                     natural oak, gray linen seats
  sofa                                                              gray linen
  wall and column by the air conditioner                            rock-face travertine, 10 x 30 cm
  floor                                                             Eliane porcelain 90 x 90, satin, white
  pendant, track, spotlights                                        black aluminium
  LED strips (above the drapes, under the sideboard)                2700 K
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.environ.get("RENDER_LIB") or os.path.join(HERE, "..", "..", ".claude", "skills", "render-interior", "scripts"))

import bpy  # noqa: E402
import render_lib as rl  # noqa: E402

CFG = rl.start(__file__, dict(
    # SketchUp camera, from the Ruby console line. Level, looking straight at the TV wall.
    eye_in=(132.95365679720697, -145.29953276290644, 63.9621630738341),
    target_in=(132.95365679720697, 229.05562872947172, 63.9621630738341),
    fov_v_deg=35.0,
    res=(1356, 749),
    # The window is in the wall at x = 0.22, so daylight travels towards +x.
    # ASSUMPTION: the real orientation of the window is unknown; this is a late-afternoon sun.
    sun_dir=(0.86, -0.28, -0.42),
    window_frames=1.0,  # ASSUMPTION: a four-leaf sliding door; the model has a bare opening
    # Lamp powers. The LED strip above the drapes is far above its physical level on purpose,
    # so that it shows in daylight.
    p_curtain=380.0,
    p_sideboard=18.0,
    p_track=6.0,
    p_pendant=12.0,
    p_spot=30.0,
    p_fill=8.0,
    stone_disp=0.010,  # metres of relief on the travertine; 0 = flat
    soft_pillows=1.0,  # 1 swaps the sofa's rigid tilting headrests for stuffed back cushions
))
M = rl.M

# --------------------------------------------------------------------------- model fixes
# The window is modelled as a solid box with a glass face, which would block all daylight.
removed = rl.remove_objects(lambda o, mn, mx: rl.uses_material(o, "[Translucent Glass Blue]") or (
    rl.has_no_material(o) and mx.x < 0.33 and (mx - mn).z > 2.4 and (mx - mn).y > 2.4 and len(o.data.polygons) <= 12))
print("REMOVED window parts:", removed)

# The floor finish sits exactly on top of the slab, which rendered as bands of light on the floor.
floor_top = bpy.data.objects.get("3DGeom-906")
if floor_top:
    rl.lift(floor_top, 0.0006)

# Skirting boards left behind by two partition walls that are hidden in this export. The walls
# themselves must stay hidden: this view is a cutaway (the sofa backs onto one of them), and
# rebuilding them left the whole foreground black.
orphan = bpy.data.objects.get("3DGeom-946")
if orphan:
    orphan.hide_render = True

# --------------------------------------------------------------------------- materials
# Freijó: wall panel, sideboard and shelves keep the model's UVs.
FREIJO = dict(rough=0.4, rough_var=0.06, bump_strength=0.12, bump_dist=0.0006, bevel=0.0015,
              **{"Coat Weight": 0.08, "Coat Roughness": 0.3})
_, freijo_img, _ = rl.retexture("louro freij", **FREIJO)
# Parts the spec says are freijó but the model has in another wood, or with no UVs, get the same
# image projected in world space. Density measured on the wall panel: 0.57 repeats per metre
# across the grain, 0.364 along it.
M["freijo_box"] = rl.build_textured(rl.new_mat("RN_freijo_box"), freijo_img, box_scale=(0.57, 0.57, 0.364), **FREIJO)

# Natural oak: the dining chair shells keep their texture; legs get it box-projected.
OAK = dict(sat=0.9, rough=0.42, rough_var=0.05, bump_strength=0.1, bump_dist=0.0006)
_, oak_img, _ = rl.retexture("freijó1_83", **OAK)
M["oak_box"] = rl.build_textured(rl.new_mat("RN_oak_box"), oak_img, box_scale=(1.6, 1.6, 1.6), **OAK)

# Gray linen: sofa, then chair seats.
for prefix, weave in (("00 - Linho Cinza", 0.45), ("2000_50", 0.3)):
    rl.retexture(prefix, sat=0.5, rough=0.88, rough_var=0.04, bump_strength=weave, bump_dist=0.002,
                 soft=(11.0, 0.012, 0.35), **{"Sheen Weight": 0.35, "Sheen Roughness": 0.5})

# Travertine. The supplier texture reads cool gray once lit, so it is lightened and warmed.
rl.retexture("PASINATO", sat=0.9, val=1.32, tint=(1.0, 0.97, 0.91), rough=0.78, rough_var=0.1,
             bump_strength=0.6, bump_dist=0.006, disp_scale=CFG["stone_disp"])

# Floor: one UV unit is one 90 cm tile here (uv_per_meter gives 1.11), so joints follow the UVs.
m_floor = rl.find_mat("material44")
image, mapping, _ = rl.capture_image(m_floor)
print("FLOOR uv/m:", rl.uv_per_meter(bpy.data.objects["3DGeom-905"]))
rl.build_floor(m_floor, image, mapping)

# Sheer curtains.
m_sheer = rl.find_mat("Rename_b01")
image, mapping, _ = rl.capture_image(m_sheer)
rl.build_sheer(m_sheer, image, mapping)

# Clear glass: vase, clear bottles, coffee-machine tank.
for m in rl.mats_with_prefix("Fake_Glass", "Vidro glass", "cafeteira - vidro"):
    rl.build_glass(m)

# TV: body and screen.
for m in rl.mats_with_prefix("monitor_charcoal"):
    rl.build_plain(m, (0.02, 0.02, 0.02), rough=0.38)
for m in rl.mats_with_prefix("display_corrogate"):
    rl.build_plain(m, (0.006, 0.006, 0.007), rough=0.12)

# Black aluminium: track, pendant, cord, side-table base. The spot heads are copper-coloured in the
# model ("[Color C03]", "<auto>17"); the spec says black.
for m in rl.mats_with_prefix("RC - METAL PRETO FOSCO", "00- trilho spots", "[Color M09]", "PT", "chrome1",
                             "[color m09]_11", "[Color C03]", "<auto>17", "EscolhaCor"):
    rl.build_plain(m, (0.016, 0.016, 0.017), rough=0.42)

# LED diffusers and the pendant's disc: the model marks them with materials named "...Kelvins".
rl.emitter_materials("Kelvin")

# Eucalyptus leaves: a pale texture right by the window, which blew out to white.
# ("Material__" and "Material__1" are the white seed pods in the same vase and are left alone.)
for name in ("Material__2", "Material__4"):
    rl.adjust_existing(bpy.data.materials.get(name), sat=1.15, val=0.55)

# --------------------------------------------------------------------------- per-object assignment
stats = {"table": 0, "chair_wood": 0, "chair_feet": 0, "pendant": 0, "freijo_misc": 0, "track": 0}
handled = set()
for o in rl.MESHES:
    mn, mx = rl.BOUNDS[o.name]
    c = (mn + mx) / 2

    # Dining table: the model has it in another wood; the spec says freijó.
    if rl.in_subtree(o, "Node_118"):
        rl.set_all_slots(o, M["freijo_box"])
        stats["table"] += 1
        handled.add(o.name)
        continue

    # Pendant: black outside. Its white interior and its light disc keep their materials.
    if 4.0 < mn.x and mx.x < 4.8 and 1.5 < mn.y and mx.y < 2.4 and mn.z > 1.5:
        rl.replace_slots(o, lambda n: n.startswith(("[Color M09]", "PT", "chrome1")), M["black_metal"])
        stats["pendant"] += 1
        handled.add(o.name)
        continue

    # Dining chairs: everything around the table below seat-back height.
    if 3.75 < c.x < 5.5 and 0.5 < c.y < 3.55 and mx.z < 0.9:
        if rl.has_no_material(o) and mx.z < 0.06:
            rl.set_all_slots(o, M["black_plastic"])  # leg glides
            stats["chair_feet"] += 1
            handled.add(o.name)
            continue
        if rl.uses_material(o, "arauco", "Amendoa"):
            rl.replace_slots(o, lambda n: n.startswith(("arauco", "Amendoa")), M["oak_box"])
            stats["chair_wood"] += 1
            continue

    # Side-table top and small sideboard parts.
    if rl.uses_material(o, "new material 2_57", "MDF - Carvalho", "Madeira Modelo"):
        rl.replace_slots(o, lambda n: n.startswith(("new material 2_57", "MDF - Carvalho", "Madeira Modelo")), M["freijo_box"])
        stats["freijo_misc"] += 1
        continue

    # Track end caps have no material in the model.
    if rl.has_no_material(o) and mn.z > 2.55 and 0.6 < mn.x < 3.6 and 2.2 < mn.y < 2.4:
        rl.set_all_slots(o, M["black_metal"])
        stats["track"] += 1
        handled.add(o.name)

# Everything else without a material is wall, ceiling or skirting.
stats["paint"] = rl.paint_unassigned(skip=lambda o, mn, mx: o.name in handled)
print("ASSIGN", stats)

# --------------------------------------------------------------------------- soft back pillows
# DEPARTURE FROM THE MODEL: the sofa has thin, rigid tilting headrests ("Plane024"). The user asked
# for soft pillows instead. Each stands on the seat and leans back onto the sofa back.
if CFG["soft_pillows"] > 0:
    linen = rl.find_mat("00 - Linho Cinza")
    M["piping"] = rl.build_plain(rl.new_mat("RN_linen_piping"), (0.42, 0.42, 0.41), rough=0.9,
                                 **{"Sheen Weight": 0.35, "Sheen Roughness": 0.5})
    for o in rl.MESHES:
        if rl.has_ancestor_prefix(o, "Plane024"):
            o.hide_render = True
    # Match the weave to the sofa. A wrong scale made the pillows look white and smooth.
    density = rl.uv_density_avg(bpy.data.objects["3DGeom-51"]) or 6.0
    print("LINEN uv/m on sofa:", round(density, 2))
    rl.soft_pillow("RN_pillow_right", (2.37, 1.24, 0.39), linen, M["piping"], density, seed=3, firmness=1.0)
    rl.soft_pillow("RN_pillow_left", (1.34, 1.24, 0.39), linen, M["piping"], density, seed=11, firmness=0.88)

# --------------------------------------------------------------------------- stone relief
if CFG["stone_disp"] > 0:
    rl.stone_relief(rl.objects_with_material("PASINATO"), block_centre=(6.42, 2.30, 1.3), depth=CFG["stone_disp"])

# --------------------------------------------------------------------------- camera and daylight
rl.sketchup_camera(CFG["eye_in"], target_in=CFG["target_in"], fov_v_deg=CFG["fov_v_deg"])
rl.daylight()
# Closed on every side but the window wall (x-), so daylight only comes in through the window.
rl.light_blockers(0.0, 8.6, -1.25, 4.7, 3.25, open_sides=("x-",))
# Something below the window line for the sky to bounce off.
rl.add_plane("RN_exterior_ground", [(-400, -400, -6), (0.05, -400, -6), (0.05, 400, -6), (-400, 400, -6)], M["ground"])
if CFG["window_frames"] > 0:
    rl.window_frame("x", depth=(0.215, 0.265), span=(1.09, 3.91), z=(0.0, 2.66), leaves=4)

# --------------------------------------------------------------------------- lamps
# Positions come from the light-like geometry in the inspection report.
# LED strip behind the curtain pelmet, washing down the drapes.
rl.area_lamp("RN_led_curtain", (0.435, 2.425, 2.592), 0.02, 2.89, CFG["p_curtain"])
# LED strip under the sideboard, at its back edge. The model embeds it in the bottom panel, so
# the lamp sits a few millimetres below the panel.
rl.area_lamp("RN_led_sideboard", (3.02, 3.995, 0.266), 4.74, 0.015, CFG["p_sideboard"])
# Linear LED module in the ceiling track.
rl.area_lamp("RN_led_track", (2.09, 2.314, 2.6485), 2.72, 0.014, CFG["p_track"])
# Pendant over the dining table.
rl.area_lamp("RN_pendant", (4.425, 1.959, 1.634), 0.47, 0.47, CFG["p_pendant"], shape="DISK")
# Stands in for the light the hidden partition walls would bounce back towards the camera.
rl.fill_light((3.4, -0.6, 1.45), direction=(0, 1, 0), size=(6.0, 2.2), power=CFG["p_fill"])

# Track spotlights. Their aim is read from the modelled heads (lens centre to front face centre):
# they point at the sofa side of the room, not at the TV panel, so they light nothing on the panel.
lens_parts = rl.objects_with_material("<auto>17")
spots = 0
for front in rl.objects_with_material("[Color C03]"):
    fc = rl.center(front)
    if not (fc.z > 2.4 and 0.6 < fc.x < 3.6) or not lens_parts:
        continue
    near = min(lens_parts, key=lambda part: (rl.center(part) - fc).length)
    if (rl.center(near) - fc).length > 0.15:
        continue
    aim = (fc - rl.center(near)).normalized()
    # The heads hang a few centimetres under the LED line, where a glossier black looked like metal.
    for part in rl.MESHES:
        if (rl.center(part) - fc).length < 0.09:
            rl.set_all_slots(part, M["black_matte"])
    rl.spot_lamp("RN_spot_%d" % spots, fc + aim * 0.036, aim, CFG["p_spot"])
    rl.lens_disc("RN_spot_lens_%d" % spots, fc + aim * 0.029, aim)
    spots += 1
    print("SPOT head at", tuple(round(v, 3) for v in fc), "aim", tuple(round(v, 2) for v in aim))
print("SPOTS", spots)

rl.finish()
