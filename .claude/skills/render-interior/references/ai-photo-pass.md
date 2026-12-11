# Optional: an image-generator pass on top of the render

A render shows only what the model contains. Image generators add what models lack: creases in fabric, irregular leaves, the small flaws of a photo. They also rearrange rooms and invent decor. Used on top of a finished Blender render, with a prompt that forbids changes, they add the first without much of the second.

Use this only when the user asks for more realism than the render gives. The Blender image stays the reference for where everything belongs.

## How to run it

1. Attach the final PNG and nothing else. The render already carries the real textures, so material samples are not needed.
2. Paste the prompt below, with the "protect" list rewritten for the room.
3. Use the same prompt and file in each tool being compared, in a fresh chat.
4. Generate two or three versions. One output varies too much to judge by.
5. Overlay each result on the Blender render and flip between them. Anything that shifts position is drift.

## The prompt

```text
Turn the attached 3D render into a real photograph of this room, as if an architectural photographer shot it for a design magazine.

Everything in the image is final and correct: the camera, the framing, the room, every object, every material and every color. Keep all of it exactly as it is. Do not add, remove, move, resize, recolor or restyle anything, and do not crop or extend the frame. Your only job is to replace the computer-generated look with the look of a photo.

Protect these details in particular:
- <one line per thing the tool is likely to change: flat wood panels, empty shelves, the type and color of each lamp, the tile size, the stone layout, the color of the upholstery, the white of the walls>

What to improve:
- Light. Give the daylight more direction and depth: a gradual falloff across the ceiling and walls, soft shadows with a clear direction, darker contact shadows where furniture meets the floor. Keep the room bright.
- Curtains. Show fine folds and soft translucency, not a flat white area.
- Fabric. Give upholstery a real weave, soft seams and slight natural creases.
- Wood. Deepen the grain and give it a soft sheen that varies with the light, without changing its color or pattern.
- Stone. Add depth to the surface, with small shadows between pieces.
- Floor. Add the soft, blurred reflections the finish would show.
- Plants. Make the leaves natural and irregular.
- Glass and metal. Give them believable reflections. Screens stay off and dark.

Camera: full-frame camera, tilt-shift lens, f/8, everything in sharp focus, perfectly straight vertical lines, accurate neutral white balance, very fine natural sensor grain.

No people, no text, no watermark, no CGI or plastic look.
```

## What goes wrong, and the line that prevents it

These all happened on a real run, starting from a plain SketchUp export:

| The tool did this | Put this in the "protect" list |
| --- | --- |
| Turned flat veneer into ribbed slats | "The wall panel and sideboard are smooth, flat veneer. No ribs, slats, grooves or added joints." |
| Put vases, books and bowls on empty shelves | "The shelves hold only the plant. Do not add any decor." |
| Gave the whole room a beige cast | "The ceiling and walls stay neutral white, with no beige or yellow cast." |
| Redrew stone as thin random strips | "The stone keeps its piece sizes, layout and tone." |
| Lit the wall panel with spotlights that point elsewhere | "The spotlights point toward the camera side, so they cast no light on the panel." |
| Swapped eucalyptus for dried flowers | Name the plant: "The vase holds eucalyptus." |
| Turned a gray sofa beige | "The sofa is gray linen." |
| Painted a patch of hard sunlight on the floor | "No direct sun patches on the floor", unless the render has one |

## Fixing a result

Stay in the same chat and ask for one change at a time:

```text
Edit this image. Keep everything exactly as it is. Change only <the one thing>.

Everything not listed stays identical.
```

Several changes in one request raise the chance that something else moves. If the tool hands the image back almost unchanged:

```text
Same image, same design. Push the photographic realism further: more depth in the lighting, more texture in the fabric, wood and stone, and more detail in the curtains.
```

Each edit redraws the whole image, so details soften with every round. Stop as soon as it is good enough.

## Starting from a plain SketchUp export

It works, with more corrections. Tell the tool that the export's colors and shading are placeholders, give it the full material spec in text, and expect to fix the list above. A Blender render as the base needs far fewer rounds.
