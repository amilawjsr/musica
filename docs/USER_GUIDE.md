# ✦ MUSICA v3.1.0 User Guide

Welcome to **MUSICA v3.1.0**, your 100% local surreal music visualization studio, interactive song-to-visual Patch Canvas, and instant social video generator.

---

## Studio Workflow at a Glance

```mermaid
flowchart LR
    S1["1. Load Song<br/>Upload MP3/WAV or Play Demo"] --> S2["2. Song Decomposition<br/>BPM, Pitch & 10 Dimensions"]
    S2 --> S3["3. Visual Patch Canvas<br/>Wire Cables, Pan/Zoom & Fullscreen"]
    S3 --> S4["4. Compile Visualization<br/>Live Side-by-Side Preview"]
    S4 --> S5["5. Stage & Export<br/>Social Formats + Turbo Export"]
```

---

## 1. Launching & Updating MUSICA

- **Live Cloud Web App**: Open https://amilawjsr.github.io/musica/ directly in any modern browser (100% private in-browser rendering, plus live total studio visits pill in the top bar).
- **Terminal**: Run `musica` (optional flags: `musica --port 9000`, `musica --no-open`, `musica --version`).
- **Update anytime**: Run `musica update` (or `brew upgrade musica` if installed via Homebrew).
- **macOS Desktop App**: Open **MUSICA** from **Applications** (or double-click `Start MUSICA (macOS).command`).
- **Windows Desktop App**: Open **MUSICA Studio** from your Start Menu / Desktop (or double-click `Start MUSICA (Windows).bat`).

---

## 2. Loading & Decomposing Your Music

1. **Drag & Drop** any `.mp3`, `.wav`, `.m4a`, `.aac`, `.ogg`, or `.flac` file onto the preview canvas.
2. Click **Upload Music** in the top bar.
3. Click **Demo** to synthesize and play the built-in 24-second surreal demo track immediately.

As soon as a song loads, MUSICA automatically scans its audio buffer to extract **BPM**, **Dominant Pitch & Musical Note** (for example `C4`, `A4`), **Song Signature**, and live telemetry across **10 dimensions** (5 Musical: Tempo & Beat, Pitch & Note, Melody & Vocals, Groove & Bassline, Dynamics & Loudness, and 5 Audio Engineering: Sub-Bass & Kick, Transients & Attack, Presence & Treble, Spectral Brilliance, Harmonic Spread).

---

## 3. Using the Visual Patch Canvas (`Patch Studio`)

Switch between **Patch Studio** and **Stage & Export** anytime from the top bar.

- **Navigate Freely**:
  - Scroll vertically or horizontally to inspect all 10 musical dimensions and all visual elements.
  - Click and drag any empty grid area to **pan** smoothly around the canvas.
  - Use the **`-`**, **`100%`**, and **`+`** zoom buttons (or `Cmd`/`Ctrl` + Scroll) to zoom from `60%` to `150%`.
  - Click **`Fullscreen`** for a distraction-free full-screen Patch Canvas editor (press **`Esc`** or click **`Exit Fullscreen`** to return).
- **Wire Connections**:
  - Drag from any glowing output port on the left column to any visual element card on the right (or click a left card, then click a right card).
  - Connect multiple musical dimensions to the same visual element for rich multi-dimensional motion.
  - Click any glowing Bezier cable to remove it.
- **Configure Visual Elements**:
  - Click **`+ Add Element`** to add from 14 modular audio-reactive visual layers.
  - Click any visual element card on the right to open its inline **Sub-Config** drawer (Reaction target: `Scale Pulse`, `Glow Surge`, `Rotation Spin`, `Opacity Flash`, `Vertical Float`, `Chromatic Shift`, plus Reactivity, Opacity, Primary & Accent colors, Finish, and Custom Text).
- **One-Click Generation & Compile**:
  - **Smart Auto-Map**: Intelligently wires your uploaded song's strongest detected musical dimensions to matching visual elements.
  - **Surprise Patch**: Cycles through 6 curated creative archetypes (**Kinetic Club Drop**, **Ethereal Vocal Nebula**, **Sacred Geometry Mandala**, **Cyber Vinyl Lo-Fi**, **Quantum Neural Storm**, **Prism Liquid Eclipse**) and procedural remixes across thousands of combinations.
  - **Compile**: Compiles the patch graph into the live visualization preview on the right side immediately.

---

## 4. Stage & Export Mode (`Visuals`, `Editor`, `Style`, `Format`, `Export`)

Switch to **Stage & Export** in the top bar for full-canvas editing, presets, and video rendering:

- **Visuals Tab**: Search across **120+ surreal visualizations**, filter by category, or shuffle random presets.
- **Editor Tab**: Drag and resize your compiled layers directly on screen with magnetic center snap guides, Undo/Redo (`Cmd+Z` / `Cmd+Shift+Z`), Album Art upload for Vinyl Disc, and Save Custom Design.
- **Style Tab**: Switch between 12 surreal color palettes, Mirror & Kaleidoscope (`4x` / `6x`) symmetry FX, particle/motion sliders, and song title overlays.
- **Format Tab**: Pick exact social media form factors (`9:16` TikTok/Shorts/Reels, `16:9` YouTube, `1:1` Instagram Square, `4:5` Portrait, `21:9` Cinema), preview Safe-Zone overlays, and choose Full HD or 720p Fast at 30 or 60 FPS.
- **Export Tab**: Render faster than real-time with **Instant Turbo**, choose MP4 (H.264), HEVC (H.265), MOV, WebM, or GIF, pick your save folder (local app) or download directly in browser (cloud web app), and copy ready-to-post social captions.

For deeper Patch Canvas walkthroughs, see [Patch Canvas Studio Guide](../wiki/Patch-Canvas-Studio-Guide.md).
