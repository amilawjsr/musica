<div align="center">

<img src="assets/musica-icon.png" alt="MUSICA Icon" width="112" height="112" style="border-radius: 24px;" />

# ✦ MUSICA

### Surreal Music Visualization & Instant Social Video Studio

[![Live Web App](https://img.shields.io/badge/Live_Studio-amilawjsr.github.io%2Fmusica-22d3ee.svg)](https://amilawjsr.github.io/musica/)
[![CI Tests](https://github.com/amilawjsr/musica/actions/workflows/ci.yml/badge.svg)](https://github.com/amilawjsr/musica/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/License-Apache_2.0-8b5cf6.svg)](LICENSE)
[![Version](https://img.shields.io/badge/Release-v4.2.0-06b6d4.svg)](https://github.com/amilawjsr/musica/releases)
[![Visualizers](https://img.shields.io/badge/Visualizations-Patch_Canvas_%2B_120%2B_Presets-ec4899.svg)](wiki/Patch-Canvas-Studio-Guide.md)
[![Platforms](https://img.shields.io/badge/Platforms-macOS_%7C_Windows_%7C_Linux_%7C_iOS-3b82f6.svg)](wiki/iOS-App-Guide.md)
[![Buy Me a Coffee](https://img.shields.io/badge/Support-Buy_Me_a_Coffee_(PayPal)-f59e0b.svg)](https://www.paypal.com/donate/?business=amilawjsrxeon%40gmail.com&no_recurring=0&item_name=Support+MUSICA+Studio+by+Amila+Wijesooriya&currency_code=USD)

**The Visual Patch Studio and Canva for Music Visualization, 100% local, zero watermarks, faster than real-time.**  
Upload any song to decompose it into **10 musical and audio-engineering dimensions** (BPM, Pitch/Note, Vocals, Bass, Sub-Bass, Transients, Treble, Brilliance, Spread, Dynamics), wire them visually in our **pannable, zoomable, fullscreen Patch Canvas**, compile into **thousands of live combinations**, or explore **120+ surreal presets** and export in **MP4 (H.264), HEVC (H.265), MOV, WebM, or GIF**.

[**Launch Live Web App**](https://amilawjsr.github.io/musica/) | [GitHub Wiki](https://github.com/amilawjsr/musica/wiki) | [Patch Canvas & Slash Commands](wiki/Patch-Canvas-Studio-Guide.md) | [Fast Export Guide](wiki/Fast-Video-Export-Guide.md) | [Amila Wijesooriya Portfolio](https://amilawjsr.github.io/) | [Buy Me a Coffee (PayPal)](https://www.paypal.com/donate/?business=amilawjsrxeon%40gmail.com&no_recurring=0&item_name=Support+MUSICA+Studio+by+Amila+Wijesooriya&currency_code=USD)

</div>

---

## ✨ Key Features

| Feature | What You Get |
|---|---|
| **Song Decomposer & Patch Canvas (v3.1)** | Breaks any uploaded song into **10 musical & audio-engineering dimensions** (BPM, Pitch/Note, Vocals, Bass, Sub-Bass, Transients, Treble, Brilliance, Spread, Dynamics) with drag-to-connect Bezier cables, **pan/zoom/fullscreen canvas navigation**, inline sub-configs, **Smart Auto-Map**, **6 Surprise Patch archetypes**, and a **Live Compiler** |
| **Modern Minimal Studio UI + Live Visits** | Frosted obsidian glass aesthetic with ambient studio lighting, dual workspace switcher (**Patch Studio** and **Stage & Export**), and a live global total visits counter pill in the top bar |
| **120+ Surreal Visualizations** | 12 generative art engines across 10 categories plus 14 draggable/resizable visual components |
| **Instant Turbo Export** | Offline FFT analysis + WebCodecs encoding renders videos **multiple times faster than real-time**, with no need to wait for the song to play |
| **Custom Save Location** | Native macOS Finder / Windows Explorer folder picker to save finished videos straight to any folder on your computer |
| **Social Media Form Factors** | One-click exact aspect ratios for **TikTok / Shorts / Reels (`9:16`)**, **YouTube (`16:9`)**, **Instagram Square (`1:1`)**, **Facebook/IG Portrait (`4:5`)**, and **Cinema (`21:9`)** |
| **Deep Aesthetic Control** | 12 surreal color palettes, Mirror & Kaleidoscope (`4x`/`6x`) symmetry post-FX, particle/motion sliders, and optional baked-in song title/artist overlay |
| **100% Local & Private** | Zero cloud uploads, zero accounts, zero external Python dependencies so your music never leaves your machine |

---

## 🚀 Instant Installation

Choose whichever option is easiest for you:

### Option 1 — Homebrew (macOS & Linux — Recommended!)
```bash
brew install amilawjsr/musica/musica
```
*(Public tap: [amilawjsr/homebrew-musica](https://github.com/amilawjsr/homebrew-musica))*

### Option 2 — Windows Scoop Package Manager
```powershell
scoop bucket add musica https://github.com/amilawjsr/scoop-musica
scoop install musica
```
*(Public bucket: [amilawjsr/scoop-musica](https://github.com/amilawjsr/scoop-musica))*

### Option 3 — One-Line Cloud Installers (No Clone Needed)
- **macOS / Linux**:
  ```bash
  curl -fsSL https://raw.githubusercontent.com/amilawjsr/musica/main/scripts/install.sh | bash
  ```
- **Windows (PowerShell)**:
  ```powershell
  irm https://raw.githubusercontent.com/amilawjsr/musica/main/scripts/install.ps1 | iex
  ```

### Option 4 — Python `pipx` / `pip` (Direct from GitHub)
```bash
pipx install git+https://github.com/amilawjsr/musica.git
# or
pip install git+https://github.com/amilawjsr/musica.git
```

### Option 5: Download Release ZIP or Desktop App Installers
- **Universal ZIP** (`musica-v4.2.0-universal.zip` from [Releases](https://github.com/amilawjsr/musica/releases/latest)): unzip and double-click `Start MUSICA (macOS).command`, `Start MUSICA (Windows).bat`, or `./start-musica.sh`.
- **macOS Desktop App**: Download **`MUSICA-v4.2.0-macOS.dmg`** from [Releases](https://github.com/amilawjsr/musica/releases/latest) and drag **MUSICA.app** into **Applications**.
- **Windows Desktop App**: Download **`MUSICA-v4.2.0-Windows-Setup.exe`** from [Releases](https://github.com/amilawjsr/musica/releases/latest).

Once installed by any method, open any terminal and run:
```bash
musica
```

---

## 🔄 Updating MUSICA to the Latest Version

Already have MUSICA installed? Update anytime in one command:

```bash
musica update
```

*(Automatically pulls the latest release from GitHub — or runs `brew upgrade` if you installed via Homebrew! You can also check your version anytime with `musica --version`.)*

If you installed via Homebrew, you can also run:
```bash
brew update && brew upgrade musica
```

> **Requirements:** Python 3.9+ (pre-installed on most macOS/Linux machines; available at [python.org](https://www.python.org/downloads/) on Windows) and a modern browser (Chrome, Edge, Brave, Arc, or Safari).

---

## 🎬 60-Second Walkthrough

1. **Launch MUSICA** — double-click the app/launcher or run `musica` in your terminal.
2. **Load a Song** — drag & drop any `.mp3`, `.wav`, `.m4a`, `.ogg`, or `.flac` file onto the canvas, click **↑ Upload Music**, or click **♫ Demo Track** to test immediately.
3. **Pick a Visualization (`Visuals` tab)** — browse **120 presets** by category, search by keyword (e.g., `nebula`, `lotus`, `warp`, `jellyfish`), or press **`R`** / **🎲 Surprise Me**.
4. **Customize the Look (`Style` tab)** — switch among **12 color palettes**, enable **Mirror** or **Kaleidoscope 4× / 6×**, tune Reactivity / Density / Trails / Glow, and optionally toggle the **Song Title Overlay**.
5. **Choose Your Platform (`Format` tab)** — pick your target social media aspect ratio, resolution (`Full HD` or `720p Fast`), and frame rate (`30` or `60 FPS`).
6. **Generate Your Video (`Export` tab)**:
   - Keep **⚡ Instant Turbo** selected for faster-than-real-time offline rendering.
   - Click **📁 Choose…** to pick any folder on your computer where the video should be saved.
   - Choose **Full** song or a quick social clip (**15s / 30s / 60s** or custom Start/End seconds).
   - Click **⚡ Generate & Save Video** — your video (with both visuals and stereo audio) is ready in seconds!

📖 For detailed instructions, tips, and troubleshooting, read the full [**User Guide →**](docs/USER_GUIDE.md).

---

## 📱 Supported Social Media Form Factors

| Format | Ratio | Full HD | Fast 720p | Best For |
|---|---|---|---|---|
| **TikTok / Shorts / Reels** | `9:16` | `1080 × 1920` | `720 × 1280` | TikTok, YouTube Shorts, Instagram Reels |
| **YouTube / Widescreen** | `16:9` | `1920 × 1080` | `1280 × 720` | YouTube, X/Twitter, Facebook Video |
| **Instagram / Feed Square** | `1:1` | `1080 × 1080` | `720 × 720` | Instagram Feed, Facebook, LinkedIn |
| **Facebook / IG Portrait** | `4:5` | `1080 × 1350` | `720 × 900` | Facebook Feed, Instagram Portrait |
| **Cinema Ultrawide** | `21:9` | `1920 × 822` | `1280 × 548` | Cinematic Music Videos |

---

## ⌨️ Keyboard Shortcuts

| Key | Action |
|---|---|
| `Space` | Play / Pause audio |
| `R` | Randomize visualization ("Surprise Me") |
| `F` | Toggle Fullscreen preview |

---

## 🎞️ Optional: Automatic H.264 `.mp4` Export with FFmpeg

Instant Turbo exports standards-compliant `.webm` (VP9/VP8 + Opus) out of the box with zero dependencies. If you want MUSICA to **automatically transcode every export into H.264 `.mp4`** (ideal for direct mobile/TikTok/Instagram uploads), install FFmpeg once:

```bash
# macOS (Homebrew)
brew install ffmpeg

# Windows (winget)
winget install Gyan.FFmpeg

# Ubuntu / Debian
sudo apt install ffmpeg
```

MUSICA automatically detects FFmpeg on startup — no configuration needed.

---

## 🌿 Git Branching & Contribution Workflow

```mermaid
flowchart LR
    F["feat/new-feature"] -->|PR| D["develop"]
    D -->|PR| T["testing"]
    T -->|PR| M["main"]
    M -->|v* tag| R["GitHub Release<br/>ZIP · macOS DMG · Windows EXE"]
    R --> H["Homebrew Tap + Scoop Bucket"]
```

- **`main`** — Production-ready, stable releases only.
- **`testing`** — QA / release-candidate integration branch for end-to-end verification.
- **`develop`** — Active integration branch where completed feature branches are merged.
- **`feat/<name>`** — Dedicated feature branches created from `develop` for every new feature or improvement.

### Running Tests Locally
```bash
python3 -m unittest discover -s tests -v
node tests/test_frontend.mjs
```

See [**CONTRIBUTING.md**](CONTRIBUTING.md) for the full developer workflow and release process.

---

## 📄 License

Copyright © 2026 **Amila Wijesooriya (`amilawjsr`)**.  
Licensed under the **Apache License, Version 2.0**. You may use, modify, and distribute this software in accordance with the license terms.

See [LICENSE](LICENSE) and [NOTICE](NOTICE) for full details.
