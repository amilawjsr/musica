# Modern Video Formats & Social Media Integration

MUSICA exports only **modern, industry-standard video formats** tailored for today's social platforms and pro video editors.

## Supported Export Formats

| Format | Codec | Best For |
|---|---|---|
| **MP4 (H.264 + AAC)** | `libx264` + `aac` (`+faststart`) | Universal — TikTok, Instagram Reels, YouTube Shorts, Facebook, X |
| **MP4 (HEVC / H.265)** | `libx265` (`hvc1`) + `aac` | Apple devices, 4K high-efficiency uploads, smaller files at higher quality |
| **MOV (QuickTime)** | High-bitrate H.264 + 256k AAC | Final Cut Pro, DaVinci Resolve, Adobe Premiere Pro, CapCut |
| **WebM (VP9 + Opus)** | Native WebCodecs VP9/VP8 + Opus | Zero-transcode instant web & YouTube uploads (works without FFmpeg) |
| **Animated GIF** | 2-pass Lanczos Palette GIF | Looping social reactions, Discord, newsletters, X previews |

> **Tip**: Install FFmpeg (`brew install ffmpeg` on macOS, `winget install Gyan.FFmpeg` on Windows) to unlock automatic MP4 H.264, HEVC, MOV, and GIF transcoding right after Instant Turbo rendering.

## Social Platform Safe-Zone Guides
In the **Format** tab, toggle **TikTok**, **Reels**, or **Shorts** Safe-Zone Overlay to see translucent red zones where each platform places like/comment/share buttons and captions. Safe zones are **preview-only** and are never baked into your exported video.

## Social Caption & Hashtag Kit
In the **Export** tab, click **# Copy Social Caption & Hashtags** to copy a platform-tailored caption with your song title, artist, and trending visualizer hashtags.
