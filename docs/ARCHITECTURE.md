# MUSICA Architecture

No runtime dependencies: plain ES modules in the browser and the Python standard library on the desktop. There is no build step; `musica_app/static` is deployed as it is.

## One document, one renderer

```mermaid
flowchart LR
    S["Song"] --> A["analysis.js<br/>in a worker"]
    A --> T["Timeline<br/>signals, beats, sections"]
    P["Project document<br/>project.js"] --> R["renderer.js"]
    T --> R
    R --> V["Preview"]
    R --> E["Export"]
    G["generator.js, templates.js"] --> P
    U["Design canvas, patch view,<br/>panels, inspector"] <--> P
```

- **The project is the source of truth.** The canvas, patch view, inspector and generator all edit one plain object through `Store.commit`, which also provides undo. Nothing is compiled.
- **The song is analysed once.** Preview and export sample the same timeline, so what you see is what you export. Only a microphone uses live analysis.
- **Rendering depends on time, not on playback.** `Renderer.render(project, sample, dt)` has no other clock, and random numbers are seeded.

## Drawing a frame

1. `gl-engine.js` runs the scene shader from `scenes.js`, then trails, bloom and finishing. `visualizers.js` draws the classic scenes with 2D canvas.
2. During a cue crossfade both scenes are drawn and mixed.
3. `layers.js` draws elements on a 2D canvas on top.

Selection handles are DOM elements over the picture, so they are never exported. The preview lowers its internal resolution on slow devices. Exports always use full resolution.

## Export

`exporter.js` checks what the device can encode, renders frame by frame with WebCodecs, and packs the result with `mp4-muxer.js` or `webm-muxer.js`. GIFs use `gif-encoder.js`. Browsers without WebCodecs record in real time instead. The desktop server uses FFmpeg, when present, for MOV, HEVC and AAC.

## Modules

| Area | Files |
|---|---|
| Sound | `audio.js`, `analysis.js`, `analysis-worker.js` |
| Project | `project.js`, `templates.js`, `generator.js`, `palettes.js`, `presets.js` |
| Picture | `renderer.js`, `gl-engine.js`, `scenes.js`, `scenes-surreal.js`, `looks.js`, `layers.js`, `visualizers.js` |
| Interface | `app.js`, `gallery.js`, `quick.js`, `stage.js`, `graph.js`, `timeline.js`, `panels.js`, `inspector.js`, `export-dialog.js`, `commands.js`, `ui.js`, `thumbs.js`, `icons.js`, `styles.css` |
| Export | `exporter.js`, `mp4-muxer.js`, `webm-muxer.js`, `gif-encoder.js` |

### Add a scene

Add an entry to `SCENES` in `scenes.js` with up to four named parameters and a fragment shader. The gallery, generator, inspector and search pick it up.

### Add looks

`looks.js` lists the forms (named settings) and palettes for each scene; every pairing becomes a look. The gallery shows pre-rendered previews, so after changing a look, scene shader or palette run `node tools/bake_looks.mjs` (needs Playwright with Chromium) and commit `static/looks/` and `static/looks-index.js`. A test fails when the previews are out of date.

### Add an element

Add an entry to `LAYER_TYPES` in `layers.js`, its draw function, and an icon with the same id in `icons.js`.

## Desktop server

`server.py` listens on `127.0.0.1` and serves the static files.

| Endpoint | Purpose |
|---|---|
| `GET /api/status` | Version, FFmpeg, default folder |
| `POST /api/pick-folder` | Native folder picker |
| `POST /api/save-video` | Save into a folder without overwriting |
| `POST /api/convert-mp4` | FFmpeg conversion to MP4, MOV or HEVC |

POST requests from other websites are refused with 403.

## Tests

```bash
python3 -m unittest discover -s tests -v
node tests/test_frontend.mjs
```

The native iOS app in `ios/` is a separate SwiftUI project and does not share this code.
