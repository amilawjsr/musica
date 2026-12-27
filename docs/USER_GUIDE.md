# MUSICA User Guide

Version 5. Everything here works the same in the [web app](https://amilawjsr.github.io/musica/) and the desktop app, except where noted.

## Start

- **Web:** open the link above. Nothing is uploaded.
- **Desktop:** run `musica` (`--port 9000`, `--no-open`), or open the MUSICA app. Update with `musica update`.

Drop a song anywhere in the window, or press **Play the demo**. MUSICA listens to it once and shows its sections on the timeline. Your project and song are kept in this browser, so you can close the tab and carry on later.

## Three steps

MUSICA opens in a simple view with three steps. Tap **Song**, **Visual** or **Edit** at the top to move between them at any time.

1. **Song.** Choose a song or try the demo. **More options** has the microphone, the best 30 seconds, scene changes that follow the song, and cover art.
2. **Visual.** Tap one of 572 finished visuals; the best matches for your song come first. On a phone, swipe the picture or the strip below it, or tap **See all** to browse and search full screen. On a computer, the arrow keys step through them. Tap the heart to keep a favourite on this device. The star button, or `G`, picks one at random.
3. **Edit.** **Colours**, **Motion** (how fast it moves and how hard it hits with the beat), **Text** (title, artist, layout and cover art) and **Shape** (vertical, square, landscape and more). Drag text on the picture to move it. Then press **Export**.

Changing the visual keeps your text and artwork. If the song has scene changes, the visual at the playhead is replaced.

**Studio** opens every tool described below on the same project. Find it in the logo menu, along with share, save, full screen and redo. MUSICA remembers which view you used last.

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
