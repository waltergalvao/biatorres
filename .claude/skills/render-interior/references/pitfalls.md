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
| Foreground goes black after closing the room | Hidden walls were rebuilt in a cutaway view | Remove them again. See the first table |

## Numbers that worked

For a living room about 8 by 5 m with one large window, sheers closed:

- Sun 120, sky 0.8, sun disc 5 degrees, coming in low at about 25 degrees above the horizon.
- Sheers: 22 % of light passing straight through, shown to the camera at 0.42 of their true brightness.
- Exposure -0.7, look "High Contrast", white point 5800 K with lamps on at 2700 K.
- Lamps: strip under furniture 18, linear LED in the track 6, pendant 12, each spotlight 30, strip above the drapes 380.
- Grain 0.006 at preview size, 0.009 at final size.
- Preview 160 samples in about 40 seconds. Final 1024 samples at double size in 4 to 12 minutes on an RTX 4070.

## What a render still cannot do

Fabric with no modelled folds stays smooth, and plants from SketchUp libraries stay stiff. A cloth simulation fixes cushions. For the rest, either replace the model with a better one, with the user's agreement, or use the pass in `ai-photo-pass.md`.
