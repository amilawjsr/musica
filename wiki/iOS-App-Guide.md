# Native iOS App Guide (iPhone & iPad)

MUSICA includes a **100% native SwiftUI iOS 17+ app** built with `AVFoundation`, `Accelerate` (`vDSP`), Metal-accelerated `Canvas`, and `AVAssetWriter` — located at [`ios/MusicaStudio.swiftpm`](../ios/MusicaStudio.swiftpm).

```mermaid
flowchart LR
    Files["iPhone Files / iCloud<br/>MP3 · WAV · M4A"] --> AV["AVAudioEngine + vDSP FFT"]
    AV --> Canvas["Metal SwiftUI Canvas<br/>Touch Drag & Pinch Editor"]
    Canvas --> Writer["AVAssetWriter<br/>H.264 · HEVC · MOV"]
    Writer --> Share["iOS Share Sheet<br/>TikTok · Reels · Shorts · Photos"]
```

## How to Install & Test on Your iPhone or Simulator (2 Minutes)

### Option 1 — Open in Xcode (macOS)
1. Open the native Swift App Package directly in Xcode:
   ```bash
   open ios/MusicaStudio.swiftpm
   ```
2. At the top of Xcode, select your **connected iPhone** (or any **iOS 17+ Simulator**, e.g. iPhone 16 Pro).
3. Under **Signing & Capabilities**, select your personal Apple ID Team (free Apple ID works for installing on your own iPhone!).
4. Press **⌘R (Run)** — MUSICA installs and launches natively on your iPhone!

### Option 2 — Open in Swift Playgrounds (iPad or Mac)
1. AirDrop or copy `ios/MusicaStudio.swiftpm` to your iPad.
2. Tap it to open directly in Apple's free **Swift Playgrounds** app and hit **Run**!

## Native iOS Features
- **Touch Drag & Pinch-to-Resize Editor**: Tap any component on the canvas to drag its position and pinch with two fingers to scale.
- **Native Audio-to-Visual Mapping**: Map `Kick/Sub`, `Bass`, `Vocals/Mid`, `Hi-Hat/Air`, or `Beat Onset` to `Scale Pulse`, `Rotation Spin`, or `Opacity Flash`.
- **TikTok/Reels Safe-Zone Toggle**: Tap the dashed rectangle icon in the top-right toolbar.
- **Native Offline `AVAssetWriter` Export**: Exports crisp `MP4 (H.264)`, `MP4 (HEVC / H.265)`, or `MOV` with your audio track muxed in, then opens the native iOS **Share Sheet** directly to TikTok, Instagram Reels, YouTube Shorts, AirDrop, or Photos!
