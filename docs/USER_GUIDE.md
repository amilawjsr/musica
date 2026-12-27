# MUSICA User Guide

Version 5. Everything here works the same in the [web app](https://amilawjsr.github.io/musica/) and the desktop app, except where noted.

## Start

- **Web:** open the link above. Nothing is uploaded.
- **Desktop:** run `musica` (`--port 9000`, `--no-open`), or open the MUSICA app. Update with `musica update`.

Drop a song anywhere in the window, or press **Play the demo**. MUSICA listens to it once and shows its sections on the timeline. Your project and song are kept in this browser, so you can close the tab and carry on later.

## Simple view

MUSICA opens here. Three steps: add a song, pick a look, export.

- **Looks:** 572 finished backgrounds. Rest the mouse on one to see it move, click or tap to use it. Search by mood, colour or thing ("calm", "blue", "planet"). With a song loaded, **For your song** puts the best fits first. Tap the heart to keep a favourite on this device.
- **Colours, Motion, Text** open a tray under the picture. Motion sets how fast the scene moves and how hard it hits with the beat. Text sets the title, artist and layout; drag text on the picture to move it.
- **On a phone**, looks sit in a strip under the picture. Swipe the picture left or right to change look, or swipe the strip. Tap **All looks**, or pull the strip up, to browse and search full screen; tapping one brings you back. Tabs at the bottom switch between Looks, Colours, Motion and Text. The logo menu opens Studio, where the bar above the tools can be pulled up for more room.
- **On a computer**, use the arrow keys or the arrows beside the picture for the previous or next look.
- **Surprise** (or `G`) picks a random look from the ones you are browsing.
- The **song button** at the top changes the song, uses the best 30 seconds, or changes scenes with the song.

Choosing a look keeps your text and artwork. If the song has scene changes, it replaces the scene at the playhead.

**Studio** opens every tool described below on the same project. MUSICA remembers which view you used last.

## Create

Describe a look and press **Generate**. MUSICA recognises moods, genres, colours and elements, and puts anything in "quotes" on screen. The line under the box shows what it understood. Leave the box empty to follow the song.

- Six designs appear. Choose one to apply it. **More like this** makes variations of your choice.
- **Keep** locks the scene, colours or layers while the rest changes.
- **Direct my song** places a scene change at each section.
- Press `G` anywhere for a new design. Undo always brings the last one back.

The generator runs on your device with design rules. It is not a cloud AI service.

## Templates, scenes and elements

- **Templates** set a whole layout. Your song, artwork and title stay.
- **Scenes** are the moving backgrounds. **Classics** holds the 120 presets from earlier versions.
- **Elements** add text, artwork, spectrum shapes and effects.
- **Save design** (`⌘/Ctrl S`) keeps the current design under Templates, Saved.

## Design canvas

Click to select, drag to move, use the handles to resize or rotate. Edges and centres snap; hold `⌘/Ctrl` to move freely. Hold `Alt` while dragging to duplicate. Double-click text to edit it.

Zoom with `⌘/Ctrl` and scroll, or pinch. Hold `Space` and drag to pan. `0` fits the frame.

The right panel (the **Edit** tab on a phone) shows everything adjustable about the selected layer. With nothing selected it shows the scene: shape, colours, camera and finish. **Safe zones** shows what TikTok, Reels and Shorts cover. It is never exported.

## Patch view

Press `P`. Song signals are on the left, everything they can move is on the right.

- Drag from a signal to a target, or tap one and then the other.
- Click a wire to change its amount, smoothing or direction, or to remove it.
- **Auto-wire** connects the song's strongest signals for you.
- In commands (`⌘/Ctrl K`), type `connect kick vinyl spin`.

The same connections appear as **Reactions** in the right panel.

## Timeline

- Click a section to jump to it. Double-click it to select it as a clip.
- The flag adds a scene change at the playhead. Drag cues to move them. While a cue is on screen, the scene panel edits that cue.
- The loop button selects a clip. Drag its ends to trim; they snap to beats. The same range is used for export.

## Lyrics

Add lyrics in the **Song** panel. Paste the words, press **Tap to sync**, then tap as each line starts. `.lrc` files can be imported or dropped in.

## Export

Choose a preset or set the details yourself.

| Setting | Notes |
|---|---|
| Frames | Pick several to render them in one pass. Layouts adapt to each. |
| Length | Full song, your selected clip, or the best 15, 30 or 60 seconds. |
| File type | MP4 for social apps. WebM for the web. GIF is silent, up to 15 s. PNG saves the frame at the playhead. MOV and HEVC need the desktop app with FFmpeg. |
| Resolution | 720p to 4K. Your device decides what it can encode. |

Speed depends on your device and the scene. The dialog shows the time left. The desktop app can save straight to a folder.

If sound is missing in another app, the browser had no AAC encoder and used Opus. Export from Chrome or Edge on Windows or Mac, or use the desktop app with FFmpeg.

## Share and back up

- **Share** copies a link that holds the design, without the song or images.
- **Download project file** (logo menu) saves everything except the song.
- Links and saved designs from version 4 still open.

## Live use

**Go live** in the Song panel follows a microphone or line input. Press `F` for full screen.
