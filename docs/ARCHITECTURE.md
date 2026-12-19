# ✦ MUSICA Architecture

MUSICA is intentionally engineered with **zero external Python or JavaScript runtime dependencies** so it installs instantaneously and runs 100% locally on macOS, Windows, and Linux.

---

## High-Level System Architecture

```mermaid
flowchart LR
    subgraph Browser["Browser Studio (100% Local)"]
        A["Audio File / Demo Synth<br/>audio.js"] --> B["FFT & Beat Telemetry<br/>Sub-Bass · Bass · Mid · High"]
        B --> C["12 Generative Engines<br/>120 Presets · visualizers.js"]
        B --> D["Interactive Visual Editor<br/>Drag & Resize Layers · editor.js"]
        C --> E["Live Canvas Stage<br/>9:16 · 16:9 · 1:1 · 4:5 · 21:9"]
        D --> E
        C --> F["Instant Offline Exporter<br/>WebCodecs + WebMMuxer"]
        D --> F
    end

    subgraph LocalServer["Local Python Server (server.py)"]
        G["Static Asset Server<br/>HTML / CSS / ESM / SVG"]
        H["/api/pick-folder<br/>macOS Finder · Windows Explorer"]
        I["/api/save-video<br/>Direct Save + Optional FFmpeg MP4"]
    end

    F -->|"POST video blob"| I
    E <-->|"Zero-latency local HTTP"| G
    I --> J["Saved Video on Disk<br/>Ready for TikTok / Shorts / YouTube"]
```

---

## Instant Offline Video Export Pipeline (Faster Than Real-Time)

Unlike traditional browser recorders that force you to sit through an entire song in real time, MUSICA's **Instant Turbo** engine decodes audio offline and encodes frames as fast as your CPU/GPU allows:

```mermaid
sequenceDiagram
    actor User
    participant Audio as audio.js (Offline FFT)
    participant Visual as visualizers.js + editor.js
    participant Codecs as WebCodecs (Video + Opus)
    participant Muxer as webm-muxer.js
    participant Server as server.py (+ FFmpeg)

    User->>Audio: Click "Generate & Save Video"
    Audio->>Audio: Decode PCM + 512-pt Radix-2 FFT for all frames (~100ms)
    Audio->>Codecs: Resample clip to 48kHz stereo & encode Opus audio
    loop Every Frame (0 .. N at max CPU/GPU speed)
        Visual->>Visual: Render background preset + custom draggable layers
        Visual->>Codecs: Push VideoFrame to VideoEncoder (VP9/VP8)
    end
    Codecs->>Muxer: Interleave video & audio chunks chronologically
    Muxer->>Server: POST finished WebM to /api/save-video
    opt FFmpeg installed locally
        Server->>Server: Transcode to H.264 + AAC MP4 (+faststart)
    end
    Server-->>User: Saved directly to chosen folder!
```

---

## Directory Structure

```text
musica/
├── musica_app/
│   ├── __init__.py            # Package version metadata
│   ├── cli.py                 # `musica` CLI launcher, `musica update`, `--version`
│   ├── server.py              # Zero-dependency ThreadingHTTPServer + native OS APIs
│   └── static/
│       ├── index.html         # Clean 2-pane minimal flat studio layout
│       ├── styles.css         # Matte obsidian minimal flat theme
│       ├── logo.svg           # Surreal vector brand mark & favicon
│       ├── presets.js         # 120 curated presets, 12 palettes, 10 categories
│       ├── visualizers.js     # 12 generative 2D canvas engines + Mirror/Kaleidoscope FX
│       ├── editor.js          # Interactive drag & 4-corner resize layer compositor
│       ├── audio.js           # Live Web Audio analyser + offline FFT + demo synth
│       ├── webm-muxer.js      # Pure-JS EBML/WebM container muxer
│       ├── exporter.js        # Instant WebCodecs offline exporter + live fallback
│       └── app.js             # Studio controller, search, tabs & shortcuts
├── tests/
│   ├── test_server_and_cli.py # Python unittest suite (server, API, security, CLI)
│   └── test_frontend.mjs      # Node.js suite (DOM bindings, 120 presets, editor, muxer)
├── packaging/
│   ├── build_release.py       # Universal ZIP + macOS DMG packager
│   ├── macos/                 # Native MUSICA.app & .dmg builder (with AppIcon.icns)
│   └── windows/               # PowerShell desktop installer + Inno Setup .exe script
├── scripts/
│   ├── install.sh             # One-line macOS/Linux curl installer
│   └── install.ps1            # One-line Windows PowerShell installer
└── .github/workflows/
    ├── ci.yml                 # Automated Python + JS tests on every PR
    ├── release.yml            # Multi-OS release builder (ZIP, macOS DMG, Windows EXE)
    └── publish-pypi.yml       # OIDC Trusted Publishing to PyPI
```
