# ✦ MUSICA User Guide

Welcome to **MUSICA** — your 100% local surreal music visualization studio, interactive canvas editor, and instant social video generator.

---

## Studio Workflow at a Glance

```mermaid
flowchart LR
    S1["1. Load Song<br/>Drag MP3/WAV or Demo"] --> S2["2. Pick Visual<br/>Search 120+ Presets"]
    S2 --> S3["3. Design (Optional)<br/>Drag & Resize in Editor"]
    S3 --> S4["4. Choose Format<br/>9:16 · 16:9 · 1:1 · 4:5"]
    S4 --> S5["5. Instant Export<br/>Pick Folder & Generate"]
```

---

## 1. Starting & Updating MUSICA

- **Terminal**: Run `musica` (optional flags: `musica --port 9000`, `musica --no-open`, `musica --version`).
- **Update anytime**: Run `musica update` (or `brew upgrade musica` if installed via Homebrew).
- **macOS Desktop App**: Open **MUSICA** from **Applications** (or double-click `Start MUSICA (macOS).command`).
- **Windows Desktop App**: Open **MUSICA Studio** from your Start Menu / Desktop (or double-click `Start MUSICA (Windows).bat`).

---

## 2. Loading Your Music

1. **Drag & Drop** any `.mp3`, `.wav`, `.m4a`, `.aac`, `.ogg`, or `.flac` file onto the center canvas.
2. Click **↑ Upload Music** in the top bar.
3. Click **♫ Demo** to play a built-in 24-second surreal ambient/electronic track for immediate testing.

---

## 3. Searching 120+ Visualizations (`Visuals` Tab)

- **Instant Search Bar**: Filter across all **120 built-in presets**, engines, palettes, and your own saved **My Custom** designs. Click `×` to clear.
- **Category Pills**: Browse *All*, *My Custom*, *Cosmic*, *Abyss & Organic*, *Sacred Geometry*, *Liquid & Metal*, *Aurora & Sky*, *Quantum & Cyber*, *Prism & Crystal*, *Eclipse & Fire*, *Hyperwarp*, and *Synth & Attractors*.
- **Shuffle**: Click **✦ Shuffle** (or press **`R`**) to discover a random surreal look.

---

## 4. Designing Custom Visualizations (`Editor` Tab)

The **Visual Editor** lets you design your own responsive visualization layouts directly on screen:

1. Open the **Editor** tab (or click **✎ Edit Layout** in the top bar).
2. Click any of the **8 audio-reactive components** to place it on the canvas:
   - **Radial Ring** (`◎`) · **Spectrum Bars** (`▮`) · **Wave Ribbon** (`〰`) · **Surreal Orb** (`◉`)
   - **Particle Field** (`✦`) · **Track Title** (`Aa`) · **Progress Bar** (`▬`) · **Custom Text** (`T`)
3. **Drag to Move**: Click and drag any element directly on the canvas. Cyan dashed **magnetic snap guides** appear automatically when aligned to horizontal or vertical center.
4. **Drag to Resize**: Grab any of the 4 white corner handles to resize smoothly. Positions and sizes use normalized coordinates (`0..1`), so your layout automatically adapts when you switch between `9:16` TikTok and `16:9` YouTube!
5. **Style & Reorder**: Use the **Layers** list to toggle visibility (`👁`), reorder (`↑`/`↓`), duplicate, center, or delete (`Delete`/`Backspace`), and customize Primary/Accent colors, Audio Band (`Bass`/`Mid`/`High`/`All`), Finish (`Minimal Flat`/`Soft Glow`), Opacity, and Reactivity.
6. **Save Custom Design**: Enter a name under **Save Custom Design** and click **Save** — your creation is saved locally and immediately searchable under **My Custom** in the **Visuals** tab!

---

## 5. Fine-Tuning Style (`Style` Tab)

- **12 Surreal Color Palettes**: Swap themes independently of geometry.
- **Symmetry Post-FX**: Toggle `Off`, `Mirror`, `Kaleido 4×`, or `Kaleido 6×`.
- **Particles & Motion**: Tune Audio Reactivity, Particle Density, Motion Speed, Afterglow Trails, and Bloom & Glow.
- **Default Song Overlay**: Choose `Bottom`, `Top`, or `Clean` (no text).

---

## 6. Social Media Form Factors (`Format` Tab)

- **TikTok / Shorts / Reels (`9:16`)**: `1080×1920` (Full HD) or `720×1280` (Fast)
- **YouTube / Widescreen (`16:9`)**: `1920×1080` or `1280×720`
- **Instagram Square (`1:1`)**: `1080×1080` or `720×720`
- **Facebook / IG Portrait (`4:5`)**: `1080×1350` or `720×900`
- **Cinema Ultrawide (`21:9`)**: `1920×822` or `1280×548`

---

## 7. Instant Export & Save Folder (`Export` Tab)

- **⚡ Instant Turbo**: Offline WebCodecs rendering — generates your video (with both visuals, custom editor layers, and stereo audio) **faster than real-time**.
- **📁 Choose…**: Opens your native macOS Finder or Windows Explorer folder dialog so finished videos save straight to your chosen directory.
- **Clip Range**: Export the **Full** song, or pick **15s / 30s / 60s** or custom Start/End timestamps.

---

## 8. Troubleshooting

- **Want `.mp4` automatically?** Install FFmpeg (`brew install ffmpeg` on macOS, `winget install Gyan.FFmpeg` on Windows) and restart `musica`.
- **macOS Gatekeeper warning on `.command` or `.app`**: Right-click → **Open** → **Open** (first launch only).
