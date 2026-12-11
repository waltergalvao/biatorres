---
name: render-interior
description: Photorealistic still renders of an interior with Blender, built from the architect's SketchUp model. Use when asked to render a room or a project, to make a 3D view look like a photo, or when the user runs /render-interior. When SketchUp is open on this machine it exports the model, the camera and the materials itself through the sketchup MCP. Inspects the export, asks the user only what the model does not answer, writes a scene script, previews, renders with Cycles and finishes the image like a photograph. Needs Blender 5.2 or newer.
---

# Render interior

Turns a SketchUp model into a still image that reads as a photograph. The model supplies the geometry, the camera and as much of the material spec as it records. The user fills the gaps, and this skill supplies the light, the surfaces and the finishing.

What a client must be able to trust: every object is where the architect put it, every material is the one specified, and nothing was invented. That is the reason to render in Blender instead of asking an image generator, which rearranges and redecorates.

## Files

| Where | What |
| --- | --- |
| `scripts/sketchup_export.rb` | Runs inside SketchUp through the MCP: writes the GLB, the cameras, the materials in use and a reference image |
| `scripts/inspect_model.py` | Read-only report on a GLB: materials, surfaces, light fixtures, camera, textures, two views |
| `scripts/render_lib.py` | The building blocks: materials, daylight, lamps, camera, stone relief, cloth cushions, render |
| `scripts/post.py` | Photographic finishing of the rendered EXR. Runs alone, so the look changes in seconds |
| `scripts/scene_template.py` | Starting point for a new project's scene script |
| `references/pitfalls.md` | Every fault met so far, its cause and its fix. Read it before the first preview |
| `references/sketchup-mcp.md` | The SketchUp connection: setup, how to call it, and what to do when it fails |
| `references/pedido-ao-arquiteto.md` | Message in Portuguese asking the architect for the export, for when SketchUp is not on this machine |
| `references/ai-photo-pass.md` | Optional last step: an image-generator pass on top of the render |
| `render/<project>/scene.py` | One script per project, in the repo root. `render/sala-de-estar/scene.py` is a complete worked example |

`render/.gitignore` keeps models, `sketchup.json`, reference images, `.blend` files and renders out of git. Only scene scripts are committed. Client models are large and private.

## The general Blender skills

Nine skills from [EL4CTEO/blender-skills](https://github.com/EL4CTEO/blender-skills) are installed beside this one in `.claude/skills/`. They are MIT licensed and were copied unchanged from commit `6a3a46f` (2026-12-07). They hold Blender technique. This skill holds the workflow and the rules for a client's project.

When the two disagree, this skill wins. It adds no objects, it follows the architect's spec, and its house look stays the default.

| Skill | What to take from it | Step |
| --- | --- | --- |
| `blender-core` | bpy rules and the 5.x API changes. Read it when a script fails with `AttributeError` or `KeyError` | any |
| `blender-asset-qa` | `qa_check.py` with `profile="render"` on the imported model, to find z-fighting, flipped normals and floating parts | 2 |
| `blender-time-of-day` | Sun height and colour for each time of day, and real lamp values in `references/light-values.md` | 3, 4 |
| `blender-pbr-materials` | The material rules: metallic is 0 or 1, albedo stays in range, colour spaces are right, roughness varies. `build_pbr_material.py` wires a downloaded texture set | 4 |
| `blender-texturing` | `smart_material.py` for roughness breakup and a trace of dust or grime | 4 |
| `blender-hardsurface-modeling` | `apply_stack.py`, which puts a real Bevel with hardened normals on joinery and worktops seen up close | 4 |
| `blender-lighting-lookdev` | The interior recipe (sky through the windows plus portal lights in the openings), HDRI use, and the camera rules | 2, 4 |
| `blender-simulation` | Classic cloth, to drape curtains, throws and bedding that are already in the model, instead of flat sheets | 4 |
| `blender-rendering` | Cycles quality levers, colour management and the 5.x compositor API, for when a setting in `render_lib.py` needs changing | 5, 6 |

### Calling their scripts from the scene script

Each of their scripts exposes `run(**kw) -> dict`. Import it in `render/<project>/scene.py` after the model is in and the `render_lib` materials are assigned:

```python
SKILLS = os.path.join(HERE, "..", "..", ".claude", "skills")
for s in ("blender-asset-qa", "blender-texturing", "blender-hardsurface-modeling"):
    sys.path.insert(0, os.path.join(SKILLS, s, "scripts"))
import qa_check, smart_material, apply_stack  # noqa: E402
print(qa_check.run(objects=[o.name for o in bpy.data.objects if o.type == "MESH"], profile="render"))
```

Print what each call returns, and read it before going on.

**Do not use** these scripts in this workflow:

- `scene_mood.py`: it replaces the world and the sun that `render_lib` builds. Take its numbers, not the script.
- `turntable.py`: it is a rig for presenting a single object.
- `decal.py`: it adds objects.
- `render_batch.py`: `render_lib` already renders. Use its settings only as a reference.

**Do not touch** the skill folders. To update them, copy a newer commit over them and record it in the line above.

## Step 1. Check the machine and get the model

Run `blender --version`. It must report 5.2 or newer. On Windows, if `blender` is not on the PATH, look in `C:\Program Files\Blender Foundation\`. If Blender is missing, tell the user and stop: do not download it.

Create `render/<project-slug>/`. Then get the model in one of two ways.

### A. SketchUp is open on this machine: export it yourself

Look for the `sketchup` MCP. Its tool is `mcp__sketchup__eval_ruby`, which runs Ruby inside SketchUp. If it is listed as a deferred tool, load it with ToolSearch. When you have it, do not ask anyone for files.

The export takes what is on screen: the open model, the tags that are visible, the camera as it is. If the user named a saved scene, put it on screen first with `RenderInteriorExport.show_scene("name")` and wait three seconds. Otherwise render the view they left open.

Call `eval_ruby` with this, using absolute paths and forward slashes:

```ruby
load "<repo>/.claude/skills/render-interior/scripts/sketchup_export.rb"
RenderInteriorExport.start("<repo>/render/<project>")
```

It answers `started` at once and works in the background, because the MCP drops any call that takes more than 15 seconds. Read `render/<project>/sketchup.json` every few seconds until its `status` is `done`. A small room takes about 5 seconds, and a large model takes longer. On `error` the file says why.

It writes three things into `render/<project>/`:

- `model.glb`, the visible geometry with its textures;
- `sketchup.json`, with the camera of the screen view and of every scene, the materials in use, the tags and facts about the model;
- `ref/active.png`, the view as SketchUp shows it. Look at it: it is the framing to match.

The export changes nothing in the model. Through this MCP, only read: never edit, save or close the user's model unless they ask.

If the tool is missing or a call fails, read `references/sketchup-mcp.md`. The usual cause is that SketchUp is closed or its server is not started: ask the user to open the model and choose Extensions > MCP Server > Start Server, which is needed every time SketchUp opens.

### B. The model is somewhere else: ask for the files

You need two things from the architect:

1. **The model as `.glb`.** From SketchUp Pro: File > Export > 3D Model > glTF Binary.
2. **One camera line per view.** In SketchUp, with the view on screen, the Ruby console prints the eye, the target and the field of view.

A reference image of the same view (a SketchUp or Enscape export) helps a lot. If the user does not have the model or the camera line, give them `references/pedido-ao-arquiteto.md` to forward and stop there. Put the model in the project folder, or note its path.

## Step 2. Inspect the model

With an export from path A:

```
blender -b --factory-startup --python .claude/skills/render-interior/scripts/inspect_model.py -- --glb render/<project>/model.glb --out render/<project>/inspect --sketchup render/<project>/sketchup.json
```

The camera is read from `sketchup.json`: the screen view, or a saved scene with `--view "<scene name>"`. With files from path B, pass the camera line instead, in inches as SketchUp prints it: `--eye "x,y,z" --target "x,y,z" --fov 35`.

The script changes nothing. Then:

- Read `inspect/report.txt` in full.
- Look at `view_top.png` and `view_camera.png`. Compare the camera view with `ref/active.png`.
- Look at the textures in `inspect/tex/` for the main surfaces. The architect's own textures are usually good and should be kept.

From the report, work out which material is on which surface, where the lamps are, and what is odd about the model. Models from SketchUp are odd in recurring ways: `references/pitfalls.md` lists them.

With `--sketchup` the report has three more sections:

- **What SketchUp says.** Hidden tags, whether north is set, whether a section cut was on screen (the GLB is never cut), and the kind of each view.
- **Materials as SketchUp has them.** For each material in use: its visible area, its texture file, where it is used, and its finish when the architect set one in Enscape (roughness, metal, glass, glow).
- **Light fixture hints.** Components that look like lamps.

**A photo needs a perspective view.** If the report says the view is a parallel projection, it is a plan or an elevation. Ask the user to frame the shot in SketchUp (Camera > Perspective), then read the camera again in under a second:

```ruby
RenderInteriorExport.run("<repo>/render/<project>", glb: false)
```

**A photo is taken from inside the room.** If `view_camera.png` shows cut walls, a slab seen edge-on or empty space around the room, the camera is outside it, and the image will read as a model, however good the light. Say so and propose a camera inside, following the camera rules in `blender-lighting-lookdev`: 24 to 35 mm, camera level, verticals straight (use lens shift, never tilt). Render the outside view only if the user wants that view.

**Check the geometry.** Run `blender-asset-qa` on the model with the render profile. SketchUp models often have two faces in the same place (z-fighting, seen as flicker or stripes) and faces facing the wrong way. List what it finds next to the report. Fix in the scene script only what shows from the camera, and never change the model in SketchUp.

## Step 3. Settle the spec, asking only what the model does not answer

**Do not write the scene script yet.** First fill in the materials table, one row per surface visible from the camera:

| Surface | In the model | I will render it as |
| --- | --- | --- |
| Wall panel | texture "louro freijó", Enscape roughness 0.35 | Freijó veneer, satin |
| Worktop | "Material43", texture "Granito preto sao gabriel.jpg" | Black granite, polished |
| Wall behind the sink | plain dark gray, name says nothing | ? |

**With a SketchUp export, the model is the spec for every row it answers.** A material's name, its texture and that texture's file name say what it is, and Enscape's numbers say how it is finished. Do not ask the user to confirm those rows. Ask about a material only when:

- the report marks it `ASK`: a plain colour with a name that says nothing and no Enscape data;
- SketchUp's default material covers something other than walls and ceiling;
- the model disagrees with something the user told you.

**Without a SketchUp export** (path B), a GLB alone says much less: ask the user to confirm or correct every row.

**Then the questions SketchUp cannot answer**, leaving out any the user or the model already settled:

- **Lamps.** Which fixtures are real, are they on or off in this image, and what is their colour temperature in kelvin? Say what the model suggests: a material that glows in Enscape, or a name such as "3000Kelvins". For the wattage, use the values in `blender-time-of-day/references/light-values.md`.
- **Daylight.** Which way does the window face, or what time of day should it feel like? Are the curtains sheer or opaque, open or closed? Skip the first part if north is set in the model.
- **Look.** Is there a reference image for the light? If not, describe the house look (see below) and ask if it suits.
- **Model oddities.** Whatever the inspection turned up that needs a decision: a view that looks through a wall, a section cut the GLB does not have, placeholder furniture.
- **Output.** Which views, and what the image is for.
- **Anything that must not change.**

Send everything in one message: the table, then the open questions, each with the answer you will assume. Use the question tool for either-or questions, and plain text for the table. Write in the user's language. They answer once, and you build once.

**If nothing is open, or the user asked you not to stop for questions, do not wait.** Go on to step 4 with the house look and your stated assumptions, and show the table with the first preview so they can correct it there.

When sources disagree: **the user's spec beats the model, and the model beats your guess.** List every assumption in the final report.

## Step 4. Write the scene script

Copy `scripts/scene_template.py` to `render/<project>/scene.py` and fill it in, section by section. Keep `render/sala-de-estar/scene.py` open beside it: it shows every technique in use.

- Copy the camera numbers from `sketchup.json` into the script (`eye_in`, `target_in`, `fov_v_deg`, and a `res` with the view's `aspect`). The script must stand alone: `sketchup.json` is not in git.
- Start each material from Enscape's numbers when the report has them: `rough=` from its roughness, `Metallic=` from its metal. Without them, judge the finish from the name and the texture, and mark it as an assumption.
- SketchUp's automatic material names change on export: `Material44` is `*44` in the GLB. The report shows both.
- Everything that names an object, a material or a coordinate goes in the scene script. `render_lib.py` stays generic.
- Find objects by material name prefix, by an ancestor's name, or by a bounding-box zone read from the report. Raw object names such as `3DGeom-906` are a last resort.
- Print a count for every group you reassign, and compare it with what you expect.
- Record the spec, and mark each assumption and each departure from the model with a comment. The next person reads the script, not this conversation.

What usually makes a render look rendered is a surface that is too clean, too even and too sharp. These steps fix that, each with a general skill:

- **Materials.** Check each one against the rules in `blender-pbr-materials`. Metallic is 0 or 1. Base colour has no shadows baked in. Data maps are `Non-Color`. Roughness is never one flat number.
- **Wear.** `smart_material.run(objects=..., breakup=0.3, dust=0.05, grime=0.05)` gives roughness variation and a trace of dirt where it settles. The apartment is new, so leave `wear` and `rust` at 0 unless the spec says the material is aged. SketchUp's low-poly furniture smears the curvature mask: when the result carries a `note`, keep `breakup` alone. Look at a close-up before keeping it.
- **Edges.** Edges seen up close (worktops, cabinet doors, shelves) get `apply_stack.run(objects=..., preset="midpoly", width=0.002)`: 2 mm for joinery, 3 to 5 mm for stone. Try one object first. If the bevel comes out blobby or torn, which happens with unwelded SketchUp geometry, use the shading-only bevel in `render_lib` (`bevel=` on the material).
- **Fabric.** Curtains, throws and bedding already in the model can be draped with classic cloth (`blender-simulation`, preset `cotton` or `silk` for sheers, the rod as collider). Bake, apply, then render.
- **Window light.** Add portal lights in the window openings, as in the interior recipe of `blender-lighting-lookdev`. They cut noise and make daylight fall off across the room as it does in a photo.
- **Textures and HDRIs.** When a texture from the model is too small or blurry up close, offer a CC0 set (Poly Haven, ambientCG) of the same material, and wire it with `build_pbr_material.py`. Ask before downloading, and name every replacement in the report.

## Step 5. Preview, look, fix

```
blender -b --factory-startup --python render/<project>/scene.py -- --quality preview --name look_01
```

A preview takes under a minute on a GPU. Useful switches:

- `--set key=value` overrides any setting for one run, for example `--set exposure=-0.4 --set lights=0`.
- `--border x0,y0,x1,y1 --scale 200` renders a close-up of part of the frame. Fractions, origin top left.
- `--glb` and `--out` if the model or the output are not in the project folder.

**Look at every image yourself before showing it.** Check it against the list in `references/pitfalls.md`: black objects, banding on the floor, white blobs, blown-out curtains, a colour cast. Use close-ups for anything small.

Show the user a preview once the obvious faults are gone. Change one thing at a time on their feedback when you can.

## Step 6. Final render

```
blender -b --factory-startup --python render/<project>/scene.py -- --quality final --name <view>_final --set grain=0.009 --save-blend render/<project>/<project>.blend
```

Twice the preview resolution. It takes 4 to 12 minutes on an RTX 4070, so run it in the background. To change exposure, warmth, glow or grain afterwards, do not render again:

```
blender -b --factory-startup --python .claude/skills/render-interior/scripts/post.py -- --exr render/<project>/out/exr/<name>.exr --out render/<project>/out/<name>_v2.png --set wb_temp=6200
```

Each render saves its finishing settings beside its EXR (`<name>.finish.json`). A re-finish starts from those and changes only what `--set` names, so the rest of the look stays put.

Send the user the PNG.

## Step 7. Report

Say what matches the spec, then list plainly:

- every departure from the model, such as a wood changed to follow the spec;
- every assumption: sun direction, window frame, anything the user did not confirm;
- anything exaggerated for the picture, such as an LED strip pushed past its real brightness so it shows in daylight;
- what still looks rendered. Fabric and plants are the usual weak spots.

If the user wants more realism than the model allows, offer the pass in `references/ai-photo-pass.md`.

## The house look

The defaults in `render_lib.py` are the look the client approved: low, warm sun through sheer curtains, lamps on, soft and not harsh.

| Setting | What it does | Needs a new render |
| --- | --- | --- |
| `sun_dir` | Direction the sunlight travels. Set it per project from the window wall | yes |
| `sun_strength`, `sky_strength` | Balance of direct sun and soft sky | yes |
| `sun_angle_deg` | Softness of shadow edges. 5 mimics sun diffused by fabric | yes |
| `sheer_clear` | Share of sun passing straight through sheers. Makes the patch on the floor | yes |
| `sheer_view` | How bright drapes look to the camera only. Lower it when they blow out | yes |
| `lights` | Master dimmer for every lamp. 0 switches them off | yes |
| `kelvin` | Colour temperature of the lamps. Use the real figure | yes |
| `exposure` | Overall brightness, in stops | no |
| `wb_temp` | White balance. Raise to warm the image, lower to cool it | no |
| `bloom`, `veil`, `vignette`, `grain` | Lens glow, haze, corner darkening, sensor grain | no |
| `hl_thr`, `hl_soft` | Highlight recovery, to keep detail in bright curtains | no |

Two habits that keep the image believable:

- **Render lamps at their real colour temperature, then fix the room with white balance.** Making the lamps cooler to stop the walls going peach gives the wrong fixture colour.
- **When drapes are too bright, lower `sheer_view`.** Dimming the sun darkens the whole room, and then exposure brings the drapes straight back.

## Rules

- Add no object that is not in the model. No vases, no books, no plants. If the user asks for something the model lacks, add it and name it in the report.
- Never rebuild walls the architect hid for the view. The camera often looks through them.
- Do not download textures, models or HDRIs without asking.
- Do not commit models, `.blend` files, renders or anything with a client's name.
- State what you did not verify.
