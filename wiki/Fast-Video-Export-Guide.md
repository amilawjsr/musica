# Export

MUSICA renders frame by frame instead of recording playback, so a fast device finishes sooner than the song lasts and a slow one drops no frames.

1. Press **Export**.
2. Choose one or more frame shapes.
3. Choose the length, or let **Best 15 s** find the strongest part.
4. Press **Export video**.

| Goal | Settings |
|---|---|
| Social post | MP4, 1080p, 30 fps |
| Smoother motion | MP4, 1080p, 60 fps |
| Master for editing | MP4, 4K, Maximum; or MOV on the desktop |
| Short silent loop | GIF |

## Good to know

- 4K and 60 fps take longer. The dialog shows the time left.
- If a browser can't encode frames directly it records in real time, and says so first.
- If a browser has no AAC encoder, MP4 sound is Opus. The desktop app with FFmpeg always uses AAC.
- You can cancel at any time. Your design is not affected.
