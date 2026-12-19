# ✦ MUSICA v2 — Surreal Music Visualization & Instant Video Studio

A 100% local, zero-dependency surreal music visualization studio and social-media video generator.

## Highlights

- **120 Curated Surreal Visualizations** across **12 generative engines** and **10 categories** (Cosmic, Abyss & Organic, Sacred Geometry, Liquid & Metal, Aurora & Sky, Quantum & Cyber, Prism & Crystal, Eclipse & Fire, Hyperwarp, Synth & Attractors) with instant search, 12 color palettes, and Mirror/Kaleidoscope post-FX.
- **Clean Tabbed Studio UI** — spacious center canvas + tabbed inspector (`Visuals`, `Style`, `Format`, `Export`).
- **Instant Faster-Than-Real-Time Video Generation** — offline FFT audio analysis + WebCodecs encoding renders videos with both visualization and stereo song audio at multiple times real-time speed (no sitting through the whole song!).
- **Custom Save Location Picker** — choose any folder on your Mac or Windows machine via the native OS folder dialog.
- **Social Media Form Factors** — `9:16` TikTok/Shorts/Reels, `16:9` YouTube, `1:1` Instagram Square, `4:5` Facebook/IG Portrait, `21:9` Cinema.

---

## Instant Install Options

### Option 1: Download Release ZIP (Fastest — macOS / Windows / Linux)
1. Download **`musica-v2.0.0-universal.zip`** from the [GitHub Releases](https://github.com/amilawjsr/musica/releases) page and unzip it.
2. Double-click the launcher for your OS:
   - **macOS**: `Start MUSICA (macOS).command`
   - **Windows**: `Start MUSICA (Windows).bat`
   - **Linux**: `./start-musica.sh`

### Option 2: Desktop App Installers (macOS & Windows)
- **macOS Desktop App**: Download **`MUSICA-v2.0.0-macOS.dmg`** from Releases, open it, and drag **MUSICA.app** into **Applications**.
- **Windows Desktop App**: Download **`MUSICA-v2.0.0-Windows-Setup.exe`** from Releases (or run `powershell -ExecutionPolicy Bypass -File packaging\windows\install_windows.ps1` from the ZIP) to install Desktop & Start Menu shortcuts plus the `musica` CLI.

### Option 3: One-Command Terminal Install (macOS / Linux)
```bash
git clone https://github.com/amilawjsr/musica.git && cd musica && bash install.sh
```
Then open any terminal and run:
```bash
musica
```

### Optional: FFmpeg for Auto-MP4 Transcoding
```bash
brew install ffmpeg   # macOS
winget install Gyan.FFmpeg  # Windows
```
When FFmpeg is installed, MUSICA automatically transcodes exported videos to social-media-ready H.264 `.mp4`.
