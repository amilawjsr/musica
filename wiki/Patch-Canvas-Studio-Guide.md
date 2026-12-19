# Patch Canvas Studio & Slash Commands Guide (MUSICA v4.0.0)

The **Patch Canvas Studio** is MUSICA's visual node-graph workspace where any song you upload is automatically broken down into **10 musical and audio-engineering dimensions** that you can wire directly to **14 modular visual elements** (by dragging cables OR typing instant **`/` slash commands**) and compile into a live audio-reactive visualization.

## Quick Slash Commands (`/`)

Press **`/`** anywhere in Patch Studio (or click the command bar at the top of the canvas) for instant autocomplete and zero-error wiring:

| Command | Action |
|---|---|
| `/connect kick aura scale` | Wire **Sub-Bass & Kick** to **Fluid Aura** (`Scale Pulse`), auto-adding the element if not present |
| `/connect pitch halo hue` | Wire **Pitch & Note** to **Prism Halo** (`Chromatic Shift`) |
| `/connect beat shockwave scale` | Wire **Tempo & Beat** to **Beat Pulse** (`Scale Pulse`) |
| `/connect vocals wave glow` | Wire **Melody & Vocals** to **Wave Ribbon** (`Glow Surge`) |
| `/connect treble particles lift` | Wire **Presence & Treble** to **Particle Field** (`Vertical Float`) |
| `/connect bass vinyl spin` | Wire **Groove & Bassline** to **Album Vinyl** (`Rotation Spin`) |
| `/add <element>` | Add any of the 14 visual elements (for example `/add neural`, `/add vinyl`, `/add bars`) |
| `/disconnect <source\|element\|all>` | Remove matching patch cables (for example `/disconnect kick` or `/disconnect all`) |
| `/automap` | Run **Smart Auto-Map** for the uploaded song and compile |
| `/surprise` | Generate a curated **Surprise Patch** archetype and compile |
| `/compile` | Compile current patch immediately into the live preview |
| `/fullscreen` | Toggle distraction-free Fullscreen Patch Canvas (`Esc` to exit) |
| `/zoom <60..150>` / `/reset` | Set canvas zoom percentage or reset zoom and scroll |

```mermaid
flowchart LR
    A["1. Upload Song or Play Demo"] --> B["2. Intelligent Decomposition<br/>BPM, Pitch, Note, 10 Dimensions"]
    B --> C["3. Visual Patch Canvas<br/>Pan, Zoom, Fullscreen & Wire Cables"]
    C --> D["4. Tune Sub-Configs<br/>Reaction, Colors, Reactivity, Finish"]
    D --> E["5. Click Compile<br/>Live Preview + Instant Export"]
```

---

## 1. Song Decomposition (Left Column)

When you upload an MP3, WAV, M4A, OGG, or FLAC track (or click **Demo**), MUSICA analyzes the audio buffer and displays its **Song Intelligence Strip** (detected **BPM**, **Dominant Pitch & Note**, and **Song Signature** such as `Bass & Beat Driven`, `Vocal & Melodic`, `Bright & Percussive`, `Ambient Atmospheric`, or `Balanced Dynamic`).

Every song is broken into **10 real-time dimensions** with live signal meters:

### Musical Dimensions
1. **Tempo & Beat**: Live beat onset pulse and estimated BPM.
2. **Pitch & Note**: Dominant melodic frequency converted into live musical notes (for example `C4`, `G#3`, `A4`).
3. **Melody & Vocals**: Midrange melodic and vocal contour (300 Hz to 2.5 kHz).
4. **Groove & Bassline**: Rhythmic bassline body (60 Hz to 250 Hz).
5. **Dynamics & Loudness**: Overall RMS power envelope.

### Audio Engineering Dimensions
6. **Sub-Bass & Kick**: Deep low-end transient punch (20 Hz to 80 Hz).
7. **Transients & Attack**: Positive spectral flux detector for snares, claps, and percussive hits.
8. **Presence & Treble**: High-frequency air and hi-hats (4 kHz to 16 kHz).
9. **Spectral Brilliance**: Spectral centroid measuring tonal brightness.
10. **Harmonic Spread**: Active spectral bin density and chord complexity.

---

## 2. Navigating the Patch Canvas (Pan, Zoom, and Fullscreen)

You have full freedom to move anywhere across the canvas while building complex patches:

- **Scroll Freely**: Scroll vertically or horizontally across the entire canvas to reach all 10 musical dimensions and any number of visual elements.
- **Click-and-Drag Pan**: Click and drag any empty background grid area to pan smoothly in any direction.
- **Zoom Controls**: Use the **`-`**, **`100%`** (reset view), and **`+`** buttons in the Patch Canvas status bar, or hold **`Cmd` / `Ctrl` + Scroll** to zoom smoothly between `60%` and `150%`.
- **Distraction-Free Fullscreen Canvas**: Click **`Fullscreen`** in the Patch Canvas status bar to expand the Patch Canvas across your entire screen for focused editing. Press **`Esc`** or click **`Exit Fullscreen`** to return to the side-by-side live preview.

---

## 3. Wiring Connections & Sub-Configurations

- **Drag-to-Connect**: Drag from any glowing output port on the left column to any visual element on the right column.
- **Click-to-Connect**: Click any musical constituent card on the left, then click any visual element card on the right.
- **Multi-Dimensional Mapping**: Connect multiple musical dimensions to the same visual element (for example, Sub-Bass driving `Scale Pulse` while Pitch drives `Chromatic Shift` and Tempo drives `Rotation Spin`).
- **Disconnect**: Click any Bezier cable to remove that connection immediately.
- **Add Elements**: Click **`+ Add Element`** to add any of the 14 modular visual layers (Fluid Aura, Radial Ring, Shockwave Ring, Wave Ribbon, Spectrum Bars, Surreal Orb, Particle Field, Album Vinyl, Neural Mesh, Prism Halo, Kinetic Type, Track Title, Progress Bar, Watermark).
- **Sub-Config Drawer**: Click any visual element on the right to open its inline **Sub-Config** bar at the bottom of the canvas and tune:
  - **Reaction**: `Scale Pulse`, `Glow Surge`, `Rotation Spin`, `Opacity Flash`, `Vertical Float`, or `Chromatic Shift`
  - **Reactivity**: Sensitivity multiplier (`0.30x` to `2.20x`)
  - **Opacity**: Layer transparency (`15%` to `100%`)
  - **Primary & Accent Colors**: Live color pickers
  - **Finish**: `Flat` or `Glow`
  - **Custom Text**: Available on Kinetic Type and Watermark elements

---

## 4. Smart Auto-Map, Surprise Patch, and Compile

- **Smart Auto-Map**: Reads your uploaded song's analyzed strengths (BPM, bass weight, vocal energy, brightness, transients) and automatically builds a tailored patch with matched background engine, palette, elements, and multi-dimensional cables.
- **Surprise Patch**: Rotates through 6 curated creative archetypes (**Kinetic Club Drop**, **Ethereal Vocal Nebula**, **Sacred Geometry Mandala**, **Cyber Vinyl Lo-Fi**, **Quantum Neural Storm**, **Prism Liquid Eclipse**) plus procedural remixes across all 120+ presets and 14 visual elements, unlocking thousands of unique visual combinations.
- **Compile**: Compiles your node graph into the live visualization engine on the right preview stage. From there, switch to **Stage & Export** anytime to adjust social form factors (`9:16`, `16:9`, `1:1`, `4:5`, `21:9`) and export your video faster than real-time.
