<div align="center">

<img src="assets/musica-icon.png" alt="MUSICA Icon" width="112" height="112" style="border-radius: 24px;" />

# ✦ MUSICA

### Turn a song into a finished music video, on your own device

[![Live Web App](https://img.shields.io/badge/Live_Studio-amilawjsr.github.io%2Fmusica-22d3ee.svg)](https://amilawjsr.github.io/musica/)
[![CI Tests](https://github.com/amilawjsr/musica/actions/workflows/ci.yml/badge.svg)](https://github.com/amilawjsr/musica/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/License-Apache_2.0-8b5cf6.svg)](LICENSE)
[![Version](https://img.shields.io/badge/Release-v5.1.0-06b6d4.svg)](https://github.com/amilawjsr/musica/releases)
[![Scenes](https://img.shields.io/badge/Looks-572_from_44_scenes-ec4899.svg)](docs/USER_GUIDE.md)
[![Platforms](https://img.shields.io/badge/Platforms-macOS_%7C_Windows_%7C_Linux_%7C_iOS-3b82f6.svg)](wiki/iOS-App-Guide.md)
[![Buy Me a Coffee](https://img.shields.io/badge/Support-Buy_Me_a_Coffee_(PayPal)-f59e0b.svg)](https://www.paypal.com/donate/?business=amilawjsrxeon%40gmail.com&no_recurring=0&item_name=Support+MUSICA+Studio+by+Amila+Wijesooriya&currency_code=USD)

Drop in a song. MUSICA finds its tempo, key, sections and best moments, designs visuals to match, and renders the video in your browser. No account, no upload, no watermark.

[**Launch Live Web App**](https://amilawjsr.github.io/musica/) | [GitHub Wiki](https://github.com/amilawjsr/musica/wiki) | [Patch View](wiki/Patch-Canvas-Studio-Guide.md) | [Export Guide](wiki/Fast-Video-Export-Guide.md) | [Amila Wijesooriya Portfolio](https://amilawjsr.github.io/) | [Buy Me a Coffee (PayPal)](https://www.paypal.com/donate/?business=amilawjsrxeon%40gmail.com&no_recurring=0&item_name=Support+MUSICA+Studio+by+Amila+Wijesooriya&currency_code=USD)

</div>

---

## What it does

| | |
|---|---|
| **572 looks** | Surreal worlds, living things, planets, sculptures and liquids, ready in one tap: endless arches over water, black holes, floating islands, glass flowers, melting paint. Search by mood, colour or thing, or see the ones that fit your song. |
| **Simple and Studio** | Simple is a gallery and four controls: colours, motion, text and surprise. Studio opens every tool on the same project. |
| **Generate** | Describe a look in plain words, or leave it empty and follow the song. One press gives six finished designs. Lock the scene, colours or layers you like and keep exploring. |
| **Auto-director** | Changes scene where the music changes, using the detected intro, build, peak and outro. Every cue can be moved or edited on the timeline. |
| **26 templates** | Release, lyrics, club, mood, minimal and voice layouts that adapt to every frame shape. |
| **44 WebGL scenes** | The scenes behind the looks, each with its own controls. All 120 presets from earlier versions are still here under Classics. |
| **Design canvas** | Drag, resize, rotate and snap 21 kinds of element. Pan, zoom and pinch. Everything undoes. |
| **Patch view** | The same project as wiring: connect ten live song signals to anything on screen. Edits are instant, with nothing to compile. |
| **Lyrics** | Paste words and tap along to time them, or import an `.lrc` file. |
| **Export** | MP4, WebM, GIF and PNG in the browser, up to 4K and 60 fps, in several frame shapes at once. FFmpeg adds MOV and HEVC in the desktop app. |
| **Phone friendly** | The full editor works on a phone, with the design always in view. |
| **Private** | Songs, images and designs stay on your device. No external dependencies or font requests. |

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
- **Universal ZIP** (`musica-v5.1.0-universal.zip` from [Releases](https://github.com/amilawjsr/musica/releases/latest)): unzip and double-click `Start MUSICA (macOS).command`, `Start MUSICA (Windows).bat`, or `./start-musica.sh`.
- **macOS Desktop App**: Download **`MUSICA-v5.1.0-macOS.dmg`** from [Releases](https://github.com/amilawjsr/musica/releases/latest) and drag **MUSICA.app** into **Applications**.
- **Windows Desktop App**: Download **`MUSICA-v5.1.0-Windows-Setup.exe`** from [Releases](https://github.com/amilawjsr/musica/releases/latest).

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

1. **Add a song.** Drop an MP3, WAV, M4A, FLAC or OGG anywhere, or play the demo.
2. **Press Generate.** Pick one of the six designs. Type a few words such as `warm vinyl for a jazz trio` to steer it.
3. **Make it yours.** Click anything on the canvas to edit it. Add artwork, change colours, set what each part reacts to.
4. **Direct it.** Choose *Direct my song* to change scenes with the music.
5. **Export.** Pick the frame shapes and length you need. *Best 15 s* finds the strongest part of the song for you.

📖 More in the [**User Guide**](docs/USER_GUIDE.md).

---

## 📱 Supported Social Media Form Factors

| Format | Ratio | 1080p size | Best for |
|---|---|---|---|
| **Vertical** | `9:16` | `1080 × 1920` | TikTok, YouTube Shorts, Instagram Reels |
| **Portrait** | `4:5` | `1080 × 1350` | Instagram and Facebook feed |
| **Square** | `1:1` | `1080 × 1080` | Feeds and covers |
| **Landscape** | `16:9` | `1920 × 1080` | YouTube, X, Facebook |
| **Ultrawide** | `21:9` | `2520 × 1080` | Cinematic videos |

---

## ⌨️ Keyboard Shortcuts

| Key | Action |
|---|---|
| `Space` | Play or pause |
| `G` | New design |
| `⌘/Ctrl K` | Commands: search everything, or type `connect kick vinyl spin` |
| `⌘/Ctrl Z`, `⇧` to redo | Undo |
| `P` | Switch design and patch view |
| `C` | Add a scene change at the playhead |
| `F` | Full screen |
| `?` | All shortcuts |

---

## 🎞️ Optional: FFmpeg

Current Chrome, Edge and Safari export MP4 without it. Installing FFmpeg on the desktop version adds MOV and HEVC, and guarantees AAC sound in MP4 where the browser has no AAC encoder:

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
