# The SketchUp connection

The `sketchup` MCP lets the skill run Ruby inside the SketchUp that is open on this machine. It has two halves:

- **In SketchUp**, the extension `su_mcp` ("Sketchup MCP Server"). It adds Extensions > MCP Server > Start Server and listens on `127.0.0.1:9876` once started.
- **In Claude**, the MCP server `sketchup-mcp`, a Python program started with `uvx`. It passes each tool call to the extension.

The skill uses one tool, `mcp__sketchup__eval_ruby`. The server has others (`export_scene`, `get_selection`, `create_component` and more). Do not use `export_scene` for renders: it cannot write glTF.

## Every session

1. Open SketchUp and the model.
2. Choose Extensions > MCP Server > Start Server. The server does not start by itself, so this is needed each time SketchUp opens.

Check the connection with a call that cannot hurt:

```ruby
Sketchup.active_model.title
```

An empty title means SketchUp has a new, unsaved file open and not the user's model.

## How `eval_ruby` behaves

- It returns the last expression as text. Return short strings. For anything large, write a file and read it from disk.
- **A call is dropped after 15 seconds.** SketchUp goes on working, but the answer is lost. Start long work with `UI.start_timer` and poll a file, as `RenderInteriorExport.start` does.
- The Ruby runs on SketchUp's main thread. While it runs, SketchUp does not respond to the user.
- Use absolute paths with forward slashes.
- `load` reads the file again on every call, so an edited `sketchup_export.rb` takes effect at once.
- The extension closes the connection after every call and the server reconnects on the next one. If a call fails with a connection error while SketchUp is plainly running, call it once more.

## When it fails

| What you see | Cause | Fix |
| --- | --- | --- |
| No `mcp__sketchup__*` tools at all | The MCP server did not start. Read its log before guessing | See "Setting it up" below. The package versions are the usual cause |
| "Could not connect to Sketchup" | SketchUp is closed, or its server was not started | Ask the user to open the model and choose Start Server |
| "No data received", after 15 seconds | The call took too long, SketchUp is showing a dialog, or SketchUp is frozen | Look at SketchUp. For long work use `start()` and read `sketchup.json` |
| SketchUp says "Not responding" for minutes | The extension is waiting on a connection that sends nothing. See the patch below | Ask the user before ending any process. Do not force-close SketchUp: the model may have unsaved changes |
| The title is empty | A blank file is open | Ask the user to open the model. Open it yourself only if they name the file |
| `sketchup.json` says `error` about glTF | This SketchUp cannot export `.glb` | Use path B in the skill: File > Export, or FBX |

## Setting it up on a new machine

1. **Extension.** Install `su_mcp` from its `.rbz` in SketchUp: Extensions > Extension Manager > Install Extension. Restart SketchUp.
2. **The patch.** In the extension's `su_mcp/main.rb`, the server reads each new connection with `data = client.gets`, on SketchUp's main thread, and waits for as long as the other side stays silent. The MCP server opens a connection when it starts and sends nothing on it, and Claude can start more than one copy, so SketchUp freezes. Replace that line with:

   ```ruby
   data = IO.select([client], nil, nil, 1.0) ? client.gets : nil
   ```

   A silent connection is then dropped after one second. Reinstalling the extension removes the patch.
3. **MCP server.** In the Claude desktop config, under `mcpServers`:

   ```json
   "sketchup": {
     "command": "uvx",
     "args": ["--python", "3.12", "--with", "mcp==1.3.0", "--with", "pydantic<2.12", "sketchup-mcp"]
   }
   ```

   The versions matter. `sketchup-mcp` 0.1.17 fails on `mcp` 1.21.1 and later. `mcp` 1.3.0 fails on pydantic 2.14, and the older pydantic it needs has no build for Python 3.15, which `uvx` picks by default. Loosen the pins only when `sketchup-mcp` itself is updated, and test before you do.
4. **Restart Claude completely.** It reads the config only when it starts.

glTF export needs SketchUp Pro with the glTF exporter. It works in SketchUp Pro 2024.

## What `sketchup_export.rb` reads

Everything comes from what is drawn on screen: hidden objects and hidden tags are skipped, and a face with the default material takes the material of the group or component around it, as SketchUp draws it.

- **Cameras.** The screen view is `active`. Each saved scene is listed under its own name. Positions are in inches. `fov_v_deg` is always the vertical angle. A view with `"perspective": false` is a plan or an elevation.
- **Materials.** Name, colour, opacity, texture file, and the real size of one repeat of the texture. `area_m2` is the visible area. `tags`, `in` and `components` say where it is used, largest first.
- **Enscape.** Roughness, metal, opacity, glass and glow, when the architect set the material up in Enscape. SketchUp 2024 has no finish of its own: without Enscape data the model records only a colour or a texture.
- **V-Ray.** Only a flag that V-Ray data exists. Its settings are not read.
- **North.** `north_angle_deg` means something only if someone set it. A model that is not georeferenced and has an angle of 0 has no north.
- **Section cuts.** A cut is a display effect. The GLB always holds the whole model.
