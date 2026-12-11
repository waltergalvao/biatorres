"""<Project name>: <which room, which view>.

Copy this file to render/<project>/scene.py and fill in every section marked TODO.
render/sala-de-estar/scene.py is a complete worked example of each technique.

    blender -b --factory-startup --python render/<project>/scene.py -- --quality preview
    blender -b --factory-startup --python render/<project>/scene.py -- --quality final --name <view>_final --set grain=0.009

The model is not in git. sketchup_export.rb writes model.glb into this folder; or put a .glb here, or pass --glb.

Material spec confirmed by the user on <date>:
  TODO  <surface>   <material, finish>
  TODO  ...
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.environ.get("RENDER_LIB") or os.path.join(HERE, "..", "..", ".claude", "skills", "render-interior", "scripts"))

import bpy  # noqa: E402,F401
import render_lib as rl  # noqa: E402

CFG = rl.start(__file__, dict(
    # TODO camera, in inches: from sketchup.json (views: "active" or the scene), or from the SketchUp
    # Ruby console line. Copy the numbers here: sketchup.json is not in git.
    eye_in=(0.0, 0.0, 0.0),
    target_in=(0.0, 0.0, 0.0),
    fov_v_deg=35.0,
    res=(1600, 900),  # TODO 1600 wide at the view's "aspect" (or the "view=" size), so the framing matches SketchUp
    # TODO daylight: the direction the sun TRAVELS, pointing from the window into the room, and down.
    # Mark it as an assumption unless the user gave the orientation or a time of day.
    sun_dir=(0.86, -0.28, -0.42),
    # TODO one power per lamp, tuned by eye in previews. Starting points that worked:
    #   LED strip under furniture 10-20, linear LED in a track 5-10, pendant 10-20, spotlight 30-50.
    #   A strip that must show in daylight needs far more than its physical level (hundreds).
    # p_strip=18.0,
    # p_pendant=12.0,
    p_fill=0.0,  # only for cutaway views: 8 to 30. See fill_light().
))
M = rl.M

# --------------------------------------------------------------------------- model fixes
# TODO from the inspection report. Typical ones:
#
# A window modelled as a solid box blocks all daylight:
#   rl.remove_objects(lambda o, mn, mx: rl.uses_material(o, "<glass material>"))
# Coplanar flat layers band or flicker:
#   rl.lift(bpy.data.objects["<upper layer>"], 0.0006)
# Leftovers of geometry the architect hid for this view:
#   bpy.data.objects["<name>"].hide_render = True

# --------------------------------------------------------------------------- materials
# TODO one block per surface in the spec. Keep the architect's textures. Where the inspection report
# gives Enscape numbers, start from them: rough=<roughness>, and Metallic=<metal> for metals.
#
# Wood, stone, fabric that have a texture in the model:
#   rl.retexture("<material name prefix>", rough=0.4, rough_var=0.06, bump_strength=0.12, bump_dist=0.0006,
#                bevel=0.0015, **{"Coat Weight": 0.08, "Coat Roughness": 0.3})          # satin wood veneer
#   rl.retexture("<prefix>", sat=0.5, rough=0.88, rough_var=0.04, bump_strength=0.45, bump_dist=0.002,
#                soft=(11.0, 0.012, 0.35), **{"Sheen Weight": 0.35, "Sheen Roughness": 0.5})  # linen
#   rl.retexture("<prefix>", rough=0.78, rough_var=0.1, bump_strength=0.6, bump_dist=0.006,
#                disp_scale=0.010)                                                       # rough stone
#
# The same wood on parts that have another material or no UVs: project the image in world space.
#   _, wood_img, _ = rl.retexture("<prefix>", ...)
#   M["wood_box"] = rl.build_textured(rl.new_mat("RN_wood_box"), wood_img, box_scale=(u, u, v), ...)
#
# Tiled floor, when one UV unit is one tile (check rl.uv_per_meter on the floor object):
#   m = rl.find_mat("<prefix>"); image, mapping, _ = rl.capture_image(m); rl.build_floor(m, image, mapping)
# Sheer curtains:
#   m = rl.find_mat("<prefix>"); image, mapping, _ = rl.capture_image(m); rl.build_sheer(m, image, mapping)
# Clear glass:
#   for m in rl.mats_with_prefix("<prefix>", ...): rl.build_glass(m)
# Plain colours (black metal, plastics, a switched-off screen):
#   for m in rl.mats_with_prefix("<prefix>", ...): rl.build_plain(m, (0.016, 0.016, 0.017), rough=0.42)
# Glowing surfaces the model marks as lights (LED diffusers):
#   rl.emitter_materials("Kelvin")

# --------------------------------------------------------------------------- per-object assignment
# TODO parts whose material in the model is wrong for the spec, found by ancestor name or by zone.
handled = set()
stats = {}
# for o in rl.MESHES:
#     mn, mx = rl.BOUNDS[o.name]
#     if rl.in_subtree(o, "<group name>"):
#         rl.set_all_slots(o, M["wood_box"]); handled.add(o.name)

# SketchUp's default material exports as "no material": walls, ceiling, skirting.
stats["paint"] = rl.paint_unassigned(skip=lambda o, mn, mx: o.name in handled)
print("ASSIGN", stats)

# --------------------------------------------------------------------------- optional upgrades
# Real relief on flat stone-clad faces (their material needs disp_scale above):
#   rl.stone_relief(rl.objects_with_material("<prefix>"), block_centre=(x, y, z), depth=0.010)
# Soft cushions in place of rigid placeholders. Only with the user's go-ahead: it changes the model.
#   density = rl.uv_density_avg(bpy.data.objects["<a sofa part>"]) or 6.0
#   rl.soft_pillow("RN_pillow_1", (x, y, seat_top_z), fabric_mat, piping_mat, density, seed=3)

# --------------------------------------------------------------------------- camera and daylight
rl.sketchup_camera(CFG["eye_in"], target_in=CFG["target_in"], fov_v_deg=CFG["fov_v_deg"])
rl.daylight()
# TODO a box a little larger than the model, open only on the side(s) with windows, so daylight
# enters through the windows alone. Extents come from the first lines of the inspection report.
# rl.light_blockers(x0, x1, y0, y1, z_top, open_sides=("x-",))
# TODO something outside for the sky to bounce off, below the window line:
# rl.add_plane("RN_exterior_ground", [(...), (...), (...), (...)], M["ground"])
# Only if sheers cover a bare opening, and say it is an assumption:
# rl.window_frame("x", depth=(d0, d1), span=(s0, s1), z=(0.0, top), leaves=4)

# --------------------------------------------------------------------------- lamps
# TODO one lamp per fixture, placed from the "light-like geometry" section of the report.
# Area lamps point straight down unless given a direction. All obey --set lights=0.
#   rl.area_lamp("RN_led_strip", (x, y, z), length, 0.015, CFG["p_strip"])
#   rl.area_lamp("RN_pendant", (x, y, z), 0.45, 0.45, CFG["p_pendant"], shape="DISK")
#   rl.spot_lamp("RN_spot_0", (x, y, z), aim_direction, CFG["p_spot"]); rl.lens_disc("RN_lens_0", (x, y, z), aim_direction)
# For a cutaway view only:
#   rl.fill_light((x, y, z), direction=(0, 1, 0), power=CFG["p_fill"])

rl.finish()
