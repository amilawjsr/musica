# ✦ MUSICA User Guide

Welcome to **MUSICA** — your 100% local surreal music visualization studio and instant social video generator. This guide walks through every feature step-by-step.

---

## 1. Starting MUSICA

- **Terminal**: Run `musica` (optional flags: `musica --port 9000`, `musica --no-open`).
- **macOS Desktop App**: Open **MUSICA** from your **Applications** folder (or double-click `Start MUSICA (macOS).command`).
- **Windows Desktop App**: Launch **MUSICA Studio** from your Desktop / Start Menu (or double-click `Start MUSICA (Windows).bat`).

---

## 2. Loading Your Music

You can load audio in three ways:
1. **Drag & Drop** any audio file directly onto the center canvas.
2. Click **↑ Upload Music** in the top bar.
3. Click **♫ Demo Track** to generate a built-in 24-second surreal ambient/electronic track for instant testing.

**Supported audio formats**: `.mp3`, `.wav`, `.m4a`, `.aac`, `.ogg`, `.flac` (anything your browser's Web Audio API can decode).

---

## 3. Exploring 120 Visualizations (`✦ Visuals` Tab)

- **Category Pills**: Filter instantly across 10 curated categories:
  - *Cosmic*, *Abyss & Organic*, *Sacred Geometry*, *Liquid & Metal*, *Aurora & Sky*, *Quantum & Cyber*, *Prism & Crystal*, *Eclipse & Fire*, *Hyperwarp*, and *Synth & Attractors*.
- **Search**: Type any word (`nebula`, `lotus`, `kaleido`, `vapor`, `solar`, `prism`) to filter presets live.
- **Shuffle**: Click **🎲 Surprise Me** (or press **`R`**) to jump to a random surreal preset.

---

## 4. Customizing Style & Post-FX (`◈ Style` Tab)

Every preset can be fine-tuned live while your song plays:
- **Surreal Palettes (12 Themes)**: Swap color palettes independently of the geometry engine. *Prismatic Holo* continuously shifts hue with the song's spectral brightness.
- **Symmetry FX**:
  - `Off` — Standard full-frame composition
  - `Mirror` — Horizontal surreal reflection
  - `Kaleido 4×` / `Kaleido 6×` — Rotational kaleidoscope layering
- **Particles & Motion Sliders**:
  - **Audio Reactivity**: Amplifies bass, mid, high, and beat responses.
  - **Particle Density**: Scales particle/node/shard counts.
  - **Motion Speed**: Controls overall flow velocity.
  - **Afterglow Trails**: Higher values create dreamy light-painting trails; lower values keep motion razor-sharp.
  - **Bloom & Glow**: Adjusts additive luminance intensity.
- **Song Title Overlay**: Choose `Bottom`, `Top`, or `Clean` (no text). Edit the Song Title and Artist fields — when enabled, they are baked cleanly into your exported video along with a minimal progress bar.

---

## 5. Selecting Social Media Form Factors (`▭ Format` Tab)

Pick the exact aspect ratio for your target platform — the live preview stage resizes immediately to show your exact framing:
- **TikTok / Shorts / Reels (`9:16`)**: `1080×1920` (Full HD) or `720×1280` (Fast)
- **YouTube / Widescreen (`16:9`)**: `1920×1080` (Full HD) or `1280×720` (Fast)
- **Instagram Square (`1:1`)**: `1080×1080` or `720×720`
- **Facebook / IG Portrait (`4:5`)**: `1080×1350` or `720×900`
- **Cinema Ultrawide (`21:9`)**: `1920×822` or `1280×548`

**Tip**: For the fastest possible exports on long songs, select **720p Fast** and **30 FPS**. For maximum crispness on short clips (15s–60s), use **Full HD** and **60 FPS**.

---

## 6. Instant Video Export & Save Location (`⚡ Export` Tab)

### Render Engine
- **⚡ Instant Turbo (Recommended)**: Analyzes the entire audio track offline and encodes frames using hardware-accelerated browser **WebCodecs** — typically **4×–15× faster than real-time**, so you never have to sit through the song.
- **● Live Record**: Records in real time via `MediaRecorder` (useful if you want to switch presets or move sliders live while recording!).

### Choosing Where Videos Are Saved
1. Click **📁 Choose…** to open your native macOS Finder or Windows Explorer folder dialog.
2. Keep **Save directly to the folder above** checked — MUSICA writes the finished video straight to that folder (automatically avoiding filename collisions by adding `-2`, `-3`, etc.).
3. Uncheck it if you prefer a standard browser download.

### Clip Range
- Click **Full**, **15s**, **30s**, or **60s**, or type exact **Start (s)** and **End (s)** values to cut the exact drop or chorus for TikTok/Shorts/Reels.

---

## 7. Troubleshooting

- **I want `.mp4` instead of `.webm`**: Install FFmpeg (`brew install ffmpeg` on macOS, `winget install Gyan.FFmpeg` on Windows) and restart `musica`. MUSICA will automatically transcode every export into social-media-ready H.264 + AAC `.mp4`.
- **Instant Turbo fell back to Live Record**: WebCodecs requires a modern Chromium browser (Chrome, Edge, Brave, Arc) or modern Safari. Using Chrome/Edge gives the fastest hardware-accelerated Instant Turbo speeds.
- **macOS says "unidentified developer" on `.command` or `.app`**: Right-click the file → **Open** → **Open** (first time only).
