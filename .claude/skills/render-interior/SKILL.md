---
name: render-interior
description: Photorealistic still renders of an interior with Blender, built from the architect's SketchUp model. Use when asked to render a room or a project, to make a 3D view look like a photo, or when the user runs /render-interior. Inspects the GLB export, asks the user about materials, lamps and light BEFORE building anything, writes a scene script, previews, renders with Cycles and finishes the image like a photograph. Needs Blender 5.2 or newer.
---

# Render interior

Turns a SketchUp model into a still image that reads as a photograph. The model supplies the geometry, the user supplies the material spec, and this skill supplies the light, the surfaces and the finishing.

What a client must be able to trust: every object is where the architect put it, every material is the one specified, and nothing was invented. That is the reason to render in Blender instead of asking an image generator, which rearranges and redecorates.

## Files

| Where | What |
| --- | --- |
| `scripts/inspect_model.py` | Read-only report on a GLB: materials, surfaces, light fixtures, camera, textures, two views |
| `scripts/render_lib.py` | The building blocks: materials, daylight, lamps, camera, stone relief, cloth cushions, render |
| `scripts/post.py` | Photographic finishing of the rendered EXR. Runs alone, so the look changes in seconds |
| `scripts/scene_template.py` | Starting point for a new project's scene script |
| `references/pitfalls.md` | Every fault met so far, its cause and its fix. Read it before the first preview |
| `references/pedido-ao-arquiteto.md` | Message in Portuguese asking the architect for the export |
| `references/ai-photo-pass.md` | Optional last step: an image-generator pass on top of the render |
| `render/<project>/scene.py` | One script per project, in the repo root. `render/sala-de-estar/scene.py` is a complete worked example |

`render/.gitignore` keeps models, `.blend` files and renders out of git. Only scene scripts are committed. Client models are large and private.

If the `blender-core`, `blender-rendering` or `blender-lighting-lookdev` skills are installed, use them for Blender API questions. This skill does not depend on them.

## Step 1. Check the machine and the inputs

Run `blender --version`. It must report 5.2 or newer. On Windows, if `blender` is not on the PATH, look in `C:\Program Files\Blender Foundation\`. If Blender is missing, tell the user and stop: do not download it.

You need two things from the architect:

1. **The model as `.glb`.** From SketchUp Pro: File > Export > 3D Model > glTF Binary.
2. **One camera line per view.** In SketchUp, with the view on screen, the Ruby console prints the eye, the target and the field of view.

A reference image of the same view (a SketchUp or Enscape export) helps a lot. If the user does not have the model or the camera line, give them `references/pedido-ao-arquiteto.md` to forward and stop there.

Create `render/<project-slug>/` and put the model in it, or note its path.

## Step 2. Inspect the model

```
blender -b --factory-startup --python .claude/skills/render-interior/scripts/inspect_model.py -- --glb "<model.glb>" --out render/<project>/inspect --eye "x,y,z" --target "x,y,z" --fov 35
```

`--eye`, `--target` and `--fov` come from the camera line, in inches as SketchUp prints them. The script changes nothing. Then:

- Read `inspect/report.txt` in full.
- Look at `view_top.png` and `view_camera.png`.
- Look at the textures in `inspect/tex/` for the main surfaces. The architect's own textures are usually good and should be kept.

From the report, work out which material is on which surface, where the lamps are, and what is odd about the model. Models from SketchUp are odd in recurring ways: `references/pitfalls.md` lists them.

## Step 3. Ask before building

**Do not write the scene script yet.** Send the user one message with what you found and what you need. They answer once, and you build once.

**A materials table, already filled in.** One row per surface visible from the camera:

| Surface | In the model | I will render it as |
| --- | --- | --- |
| Wall panel | texture "louro freijó" | Freijó veneer, satin |
| Dining table | texture "arauco atlantica" | ? The model and your spec may differ |

Ask the user to confirm or correct each row. Point out every row where the model and what they told you disagree.

**Then only the questions still open:**

- **Lamps.** Which fixtures are real, are they on or off in this image, and what is their colour temperature in kelvin? Say what the model suggests: material names often carry it, such as "3000Kelvins".
- **Daylight.** Which way does the window face, or what time of day should it feel like? Are the curtains sheer or opaque, open or closed?
- **Look.** Is there a reference image for the light? If not, describe the house look (see below) and ask if it suits.
- **Model oddities.** Whatever the inspection turned up that needs a decision: a view that looks through a wall, placeholder furniture, a finish in the model that contradicts the spec.
- **Output.** Which views, and what the image is for.
- **Anything that must not change.**

Use the question tool for either-or questions, and plain text for the table. Write in the user's language. Wait for the answer.

When sources disagree: **the user's spec beats the model, and the model beats your guess.** If the user says to use your judgement, go ahead, and list every assumption in the final report.

## Step 4. Write the scene script

Copy `scripts/scene_template.py` to `render/<project>/scene.py` and fill it in, section by section. Keep `render/sala-de-estar/scene.py` open beside it: it shows every technique in use.

- Everything that names an object, a material or a coordinate goes in the scene script. `render_lib.py` stays generic.
- Find objects by material name prefix, by an ancestor's name, or by a bounding-box zone read from the report. Raw object names such as `3DGeom-906` are a last resort.
- Print a count for every group you reassign, and compare it with what you expect.
- Record the spec, and mark each assumption and each departure from the model with a comment. The next person reads the script, not this conversation.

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
