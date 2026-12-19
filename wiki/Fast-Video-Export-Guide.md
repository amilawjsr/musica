# Fast Turbo Video Export Guide (MUSICA v4.0.0)

MUSICA v4.0.0 features a redesigned **Hardware-Accelerated Offline Turbo Export Engine** built to render music visualization videos in **seconds** rather than waiting for real-time song playback.

```mermaid
flowchart LR
    A["Audio Buffer<br/>Fast-Path 48 kHz"] --> B["Offline FFT Analysis<br/>All 10 Musical Dimensions"]
    B --> C["OffscreenCanvas 2D<br/>Desynchronized Rendering"]
    C --> D["Hardware VP8 Realtime<br/>Non-Blocking Queue"]
    D --> E["WebM Muxer + Optional FFmpeg<br/>MP4, HEVC, MOV, WebM, GIF"]
```

---

## How MUSICA v4.0.0 Achieves Seconds-Fast Export

1. **Hardware-Accelerated VP8 Realtime Encoding**: Uses `vp8` with `hardwareAcceleration: "prefer-hardware"` and `latencyMode: "realtime"` via WebCodecs, delivering 6x to 12x faster throughput than software VP9.
2. **Non-Blocking Backpressure Pipeline**: Uses `VideoEncoder.ondequeue` rather than mid-loop `flush()` stalls, keeping the GPU and CPU encoder saturated continuously.
3. **Time-Sliced UI Progress**: Updates progress and preview frames every 120 ms instead of yielding every 4 frames, eliminating browser timer clamp overhead.
4. **OffscreenCanvas + Desynchronized Context**: Bypasses DOM compositor synchronization during offline frame rasterization.
5. **Zero-Copy 48 kHz Audio Fast Path**: Skips `OfflineAudioContext` resampling whenever the uploaded song is already at 48 kHz, and encodes Opus audio in 200 ms blocks.

---

## Recommended Export Settings

| Goal | Resolution | FPS | Format | Typical Speed |
|---|---|---|---|---|
| **Fastest Social Clip (15s to 30s)** | `720p Fast` | `30 FPS` | `WebM` or `MP4` | ~1 to 3 seconds |
| **Crisp TikTok / Reels / Shorts** | `Full HD (1080x1920)` | `30 FPS` | `MP4 (H.264)` | ~3 to 7 seconds |
| **High-Motion 60 FPS YouTube** | `Full HD (1920x1080)` | `60 FPS` | `MP4 (H.264)` | ~6 to 14 seconds |

---

## Cloud Web App vs Local Desktop App

- **Cloud Web App** (https://amilawjsr.github.io/musica/): 100% private in-browser rendering, downloads directly to your browser Downloads folder with zero server uploads.
- **Local Desktop App / CLI** (`musica`): Adds native macOS Finder / Windows Explorer folder selection and automatic local FFmpeg transcoding to `MP4 (H.264)`, `HEVC (H.265)`, `MOV`, and `GIF`.
