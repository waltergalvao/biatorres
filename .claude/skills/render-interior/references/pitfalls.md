# Faults met so far, and their fixes

Everything here happened on a real project. Read it before the first preview, and add to it when a new project teaches something.

## What SketchUp models do

| What you see | Cause | Fix |
| --- | --- | --- |
| Furniture or plants render solid black | Mirrored components (negative scale) import with custom normals pointing inward | `rl.start()` removes those normals. The inspector counts them |
| The room is dark, no daylight at all | The window is a solid box with one glass face | Remove the box and the glass with `rl.remove_objects` |
| Bands or stripes of light on the floor | Two flat layers at exactly the same height, slab and finish | `rl.lift(upper_layer, 0.0006)`. The inspector lists coplanar pairs |
| The camera view is a blank gray frame | The camera sits outside the room, behind a wall the architect hid or cut | `rl.sketchup_camera` starts the rays past the wall. The inspector says when a view is a cutaway |
| White blobs where a part should be dark | SketchUp's default material exports as "no material", then gets wall paint | Catch those parts by zone before `rl.paint_unassigned` (feet, end caps, trims) |
| A thin strip crossing the floor | Skirting boards left behind by walls hidden for the view | Hide the strip. Do not rebuild the wall |
| Fixtures in the wrong colour | Library components keep their own finish, such as copper spotlights | Follow the spec, and say so in the report |
| No cameras and no lights in the file | SketchUp exports neither | Camera from `sketchup.json` or the Ruby console line. Lamps from materials named after them, such as "3000Kelvins" |
| The camera view shows the room from above or dead flat | The view on screen was a plan or an elevation, in parallel projection | Ask the user to frame the shot with Camera > Perspective, then read the camera again |
| Walls block a view that is open in SketchUp | A section cut was on screen. The GLB is never cut | `rl.sketchup_camera` looks through the first wall. Hide other parts in the scene script, and say so |
| The view in Blender shows more of the room than SketchUp, or a wall SketchUp does not | A section cut was on in SketchUp. The GLB is never cut | Read the active section plane (point and normal) through the MCP and pass it to `rl.section_cut`. The part cut away stays as camera-invisible geometry that still shades the room |
| A group sits metres away from where SketchUp shows it, at the right height and width | The export placed one group with a wrong offset (seen on a worktop group whose subgroups had another tag) | Compare its bounds in SketchUp (`entity.bounds`, through the MCP) with the GLB, and move it back in the scene script by the difference. Compare `view_camera.png` with `ref/active.png` every time |
| The faces of a section cut are black whatever colour the cap material has | Two causes. Imported meshes are unwelded triangles, so the cut edges closed into no loop and no cap was made: the camera looked into the hollow wall. And a cap that is made gets no light, because the part cut away still sits against it | `rl.section_cut` now merges the vertices on the plane before capping. Give the cap a flat tone shown to the camera only (emission on "Is Camera Ray"), as `render/varanda-gaudi/scene.py` does. A thin open sheet such as a floor finish still gets no cap: close its edge with a small plane |
| Daylight comes from the wrong side, or one wall is blown out while the rest is flat | The opening was guessed. Low walls and kerbs show where a balcony is really open | Cast rays outwards from the middle of the room at several heights before placing `rl.light_blockers`, and open every side the model leaves open |
| Bevelled tiles look printed: the bevels never catch the light | The bevel is only painted in the tile's texture, on a flat face | `rl.bevel_tile` rebuilds each tile face with a real bevel and a grout joint, and `rl.build_glazed_tile` gives each tile its own slight tone and tilt |
| A material in the report is called `*44` | SketchUp's automatic names change on export: `Material44` becomes `*44` | The report pairs them. Use the GLB name in the scene script |

In the inspector's two views, materials without a texture show as flat gray. That is the viewer, not the model.

## Blender itself

| What you see | Cause | Fix |
| --- | --- | --- |
| Output files missing, or a new folder at the drive root | Blender resolves a relative path against the drive root | Always pass absolute paths to Blender. The scripts convert them |
| Stone texture bends into arcs after subdividing | A subdivision modifier on imported triangles warps the UVs | `rl.stone_relief` rebuilds the face as a grid by hand |
| A dark gap down the corner of displaced stone | Two faces pushed outward separate at the corner | The grid overshoots each face by 1.5 cm so they overlap |
| New cushions look white and smooth beside the sofa | Their texture scale does not match | Measure the sofa with `rl.uv_density_avg` and pass it on |
| A cloth cushion collapses into a heap | Fabric far too heavy for the filling pressure | `pillow_mass` near 0.004. It is per simulation point, not per cushion |
| Cushion has a deep V fold, or fine crinkles | Too much slack and gravity, or fabric too limp | Less `pillow_slack` and `pillow_gravity`, more `pillow_bending` |
| Two cushions are identical twins | Same simulation twice | Different `seed` and `firmness` for each |

## Light and tone

| What you see | Cause | Fix |
| --- | --- | --- |
| Whole image pale and milky | Exposure too high. The tone curve desaturates bright areas | Lower `exposure` first. It needs no new render |
| Sheer curtains are a flat white area | They are the light source, so they are always the brightest thing | Lower `sheer_view`. Dimming the sun does not help |
| Walls and ceiling turn peach when lamps go on | Warm lamps against daylight | Lower `wb_temp`. Keep the lamps at their real kelvin |
| White objects near the window blow out | Direct sun through the clear part of the sheers | Lower `sheer_clear` |
| Black fixtures look like brushed metal | A glossy black a few centimetres from a light source | `M["black_matte"]` on those parts |
| The TV screen looks gray | It reflects a brightly lit wall behind the camera | Less power on whatever lights that wall, and no coat on the screen |
| A sofa or wall near the camera washes out | The fill light is too strong for something that close | Fill at 8 to 30. At 120 it bleached a sofa 1.4 m away |
| An LED strip does not show in daylight | Physically it would not | Push it well past real power, and say so in the report |
| Furniture fronts paler than the wall panel behind them | Bounce from a bright floor, more so with a strip under the furniture | Usually correct. Lower the strip if it distracts |
| Every shadow on white walls and floor is blue | An open balcony or terrace is lit mostly by clear blue sky | Lower `sky_sat` (0.45 worked) for a hazier sky, then set `wb_temp`. Raising `wb_temp` alone turns the sunlit parts yellow |
| A cutaway reads as a diagram, not a photograph | Black section fill and a flat mid-grey surround | Section faces in a light plaster tone and `rl.backdrop` with a pale studio grey. For a view that reads as a photo, add an eye-level view of the whole model with `rl.level_camera` |
| Foreground goes black after closing the room | Hidden walls were rebuilt in a cutaway view | Remove them again. See the first table |
| An open room looks like a render even with good materials | Nothing outside the opening: a burnt-white void, and one hard sun shadow | Put something outside: trees and a far facade the camera sees through the opening, and trees in the sun's path that dapple the floor. An image generator's version won mostly on this. Name them as assumptions |
| Trees or foliage added outside, and the sun stops reaching the room | Cycles counts a ray as blocked after `transparent_max_bounces` alpha layers | Set `scene.cycles.transparent_max_bounces` to 128 in the scene script; `setup_render` keeps a higher value |
| Sun through leaves prints as an even grey, not dapples | Leaf gaps smaller than the sun's blur at that distance (disc angle × distance) | Big gaps in the crowns that cast the light, and a disc near 0.7 degrees |
| A small room shot looks cramped and fake from inside | Camera too high and too close: one row of floor, no ceiling | Stand at the room's edge, camera at about 1.2 m, level, a wide lens (17 to 20 mm), so ceiling, both walls and three rows of floor show |
| A building or tree outside darkens the whole room | It sits in the sun's path | Trace the sun back from the floor through the opening, and keep tall things out of that line |

## Numbers that worked

For a living room about 8 by 5 m with one large window, sheers closed:

- Sun 120, sky 0.8, sun disc 5 degrees, coming in low at about 25 degrees above the horizon.
- Sheers: 22 % of light passing straight through, shown to the camera at 0.42 of their true brightness.
- Exposure -0.7, look "High Contrast", white point 5800 K with lamps on at 2700 K.
- Lamps: strip under furniture 18, linear LED in the track 6, pendant 12, each spotlight 30, strip above the drapes 380.
- Grain 0.006 at preview size, 0.009 at final size.
- Preview 160 samples in about 40 seconds. Final 1024 samples at double size in 4 to 12 minutes on an RTX 4070.

For an open balcony about 3.4 by 3.6 m, open on two sides, daylight only, no curtains:

- Sun 28, about 47 degrees up, disc 3 degrees. Sky 0.85 with `sky_sat` 0.45.
- Exposure -2.5 for the cutaway and -2.25 from inside, `hl_thr` 0.7, white point 6600 K, no grain.
- Higher sun than indoors: at 30 degrees it flooded the whole floor and the walls, and nothing was left in shade.
- With street trees dappling the sun (the client's preferred look): sun 40, about 31 degrees up from the open side, disc 0.7 degrees, `sky_sat` 0.6, exposure -2.2, look "Medium High Contrast", white point 7000 K, f/3.2 focused on the back wall.

## What a render still cannot do

Fabric with no modelled folds stays smooth, and plants from SketchUp libraries stay stiff. A cloth simulation fixes cushions. For the rest, either replace the model with a better one, with the user's agreement, or use the pass in `ai-photo-pass.md`.
