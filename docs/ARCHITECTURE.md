# ✦ MUSICA Architecture

MUSICA is intentionally engineered with **zero external Python or JavaScript runtime dependencies** so it installs instantaneously and runs completely offline on macOS, Windows, and Linux.

---

## System Overview

```text
musica_app/
├── cli.py                 # `musica` CLI launcher (port discovery, browser open)
├── server.py              # ThreadingHTTPServer + static assets + native OS APIs
└── static/
    ├── index.html         # 2-pane tabbed studio layout
    ├── styles.css         # Obsidian glassmorphism UI theme
    ├── presets.js         # 120 curated presets, 12 palettes, 10 categories
    ├── visualizers.js     # 12 generative 2D canvas engines + symmetry post-FX
    ├── audio.js           # Live Web Audio analyser + offline radix-2 FFT engine + demo synth
    ├── webm-muxer.js      # Zero-dependency pure-JS EBML/WebM container muxer
    ├── exporter.js        # Instant WebCodecs offline exporter + MediaRecorder fallback
    └── app.js             # UI controller, keyboard shortcuts, state synchronization
```

---

## Key Subsystems

### 1. Audio Intelligence (`audio.js`)
- **Live Mode**: Uses `AudioContext` + `AnalyserNode` (`fftSize = 2048`) to extract smoothed sub-bass, bass, mid, high, overall energy, spectral centroid, and adaptive beat impulses.
- **Offline Instant Mode**: Decodes the source audio file via `decodeAudioData`, runs an in-place 512-point radix-2 Cooley-Tukey FFT per video frame, and computes identical band + beat telemetry in ~100ms.
- **Demo Track Synth**: Synthesizes a 24-second stereo WAV `Blob` in-memory (minor-9th pads, sidechained sub-bass, kick, stereo arpeggio, hi-hat) so users can test playback and export without supplying a file.

### 2. Generative Visual Engine (`visualizers.js` & `presets.js`)
- **12 Core Engines**: `nebula`, `jellyfish`, `mandala`, `ferrofluid`, `aurora`, `quantum`, `prism`, `eclipse`, `tunnel`, `terrain`, `attractor`, and `plasma`.
- **120 Curated Presets**: Parameterized combinations of engine, variant, symmetry folds, palette, speed, density, trails, glow, and Mirror/Kaleidoscope post-FX.
- **Aspect-Ratio Adaptive**: All geometry scales relative to `min(width, height)` so every preset frames cleanly from `9:16` vertical TikTok to `21:9` ultrawide cinema.

### 3. Instant Offline Video Pipeline (`exporter.js` & `webm-muxer.js`)
1. Pre-analyzes all audio frames offline.
2. Resamples the selected clip to 48 kHz stereo via `OfflineAudioContext` and encodes it to Opus (`AudioEncoder`).
3. Renders every frame onto a full-resolution offscreen canvas and encodes via `VideoEncoder` (VP9/VP8) with backpressure control.
4. Interleaves audio & video chunks chronologically in `WebMMuxer` into a compliant `.webm` `Blob`.
5. Sends the finished video to `/api/save-video` (which optionally transcodes to H.264 + AAC `.mp4` via local `ffmpeg` and writes directly to the user's selected folder).

### 4. Local Backend & Packaging (`server.py`, `packaging/`)
- `GET /api/status` — reports version, platform, FFmpeg availability, and default export directory.
- `POST /api/pick-folder` — opens native macOS (`osascript`), Windows (`FolderBrowserDialog`), or Linux (`zenity`) folder picker.
- `POST /api/save-video` — writes video directly to disk with optional FFmpeg `.mp4` transcoding and collision-safe naming.
- `packaging/` — builds Universal ZIP, macOS `.app` / `.dmg`, and Windows PowerShell / Inno Setup `.exe` installers.
