# ✦ MUSICA — Surreal Music Visualization & Social Video Studio

A 100% local, zero-dependency surreal music visualization web app and video generator. Upload any song (`MP3`, `WAV`, `M4A`, `OGG`, `FLAC`), pick from **8 surreal audio-reactive particle & motion engines**, choose your **social media form factor** (`9:16` TikTok/Shorts/Reels, `16:9` YouTube, `1:1` Instagram, `4:5` Facebook/IG Portrait, `21:9` Cinema), and download a video containing **both the visualization and the song audio**.

## One-Command Terminal Install

```bash
git clone https://github.com/amilawjsr/musica.git && cd musica && bash install.sh
```

Or if you already cloned the repo:

```bash
bash install.sh
```

Then open any terminal and run:

```bash
musica
```

It starts the local server and opens MUSICA automatically in your browser.

### Optional CLI Flags

- `musica --port 9000` — choose a specific port
- `musica --no-open` — start the server without auto-opening a browser tab

### Optional: FFmpeg for Auto-MP4 Transcoding

Modern Chrome and Safari record native `.mp4` directly. If your browser records `.webm`, installing FFmpeg enables automatic local H.264 `.mp4` conversion:

```bash
brew install ffmpeg
```
