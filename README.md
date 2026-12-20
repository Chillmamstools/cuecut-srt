# CueCut 2.0

**[Open the subtitle editor](https://chillmamstools.github.io/cuecut-srt/)** · [Report an issue](https://github.com/Chillmamstools/cuecut-srt/issues) · [MIT license](LICENSE)

Edit subtitles against a local video, adjust sync after a cut, or convert a batch of captions. CueCut runs in the browser without an account, a build step or external JavaScript dependencies.

## Try a five-second trim

1. Open the [editor](https://chillmamstools.github.io/cuecut-srt/). It starts with a five-caption sample and an illustrated still.
2. In **Shift timing**, select **Earlier**, **Seconds** and enter **5**. Check the preview counts. Four captions will remain, one will be removed and one will be shortened.
3. Click **Apply**. The first remaining caption now runs from 00:00:00.000 to 00:00:01.250. Review its wording if the cut removed spoken words.
4. Choose **Export → Download SRT**. To revert, select Undo. Each press of Apply changes the current times.

## Work with a video

- **Import subtitles** opens one or more UTF-8 SRT or WebVTT files. You can also drag files into the editor. The file switcher changes tracks. Use **…** to close a track or start a blank one.
- **Open video** loads a local file for preview. Choose a format your browser can decode. Click a caption number to seek, then edit its timestamps or words directly. Click outside a field to commit the change.
- Choose the timeline frame rate before stepping or applying a frame offset. For example, 30 frames at 29.97 fps equals 1.001 seconds. Fractional frame rates use the exact 1000/1001 ratios. Frame offsets round once to the nearest millisecond. Video seeking depends on the browser and codec. Verify final cuts in your editing software, especially with variable-frame-rate footage.
- **Split** divides a selected caption at the playhead. Click between words to choose the text boundary, or let the editor pick a nearby space. **Merge next** combines the selected caption with its neighbor. **Add** starts a caption at the playhead. Check for overlaps after edits.
- Choose **Later** when adding an intro. Enable **All files** to apply an offset to every open track in a single operation. CueCut cancels the shift if it would empty any selected file.

| Shortcut outside text fields | Action |
| --- | --- |
| Space | Play or pause |
| Left / right arrow | Step one timeline frame |
| Ctrl / Cmd + Z | Undo |
| Ctrl / Cmd + Shift + Z | Redo |

## Export options

Choose SRT or WebVTT. Only applied changes are exported. Video is never included.

| Range | Output |
| --- | --- |
| Current file | One retimed subtitle file |
| All files | ZIP containing separate files, with duplicate names numbered |
| Join all files | One track in list order. Each file starts at the previous track's final end time, preserving leading silence |
| Split at playhead | ZIP of two tracks. A spanning caption appears on both sides and part two starts at zero |

## Privacy, offline use and limits

- Selected media and subtitles stay in the tab. CueCut has no upload server, analytics or persistent project storage. Export before closing or refreshing. Undo keeps up to 40 edits in memory.
- For offline use, download **Code → Download ZIP**, extract the repository and keep the JavaScript and CSS files alongside **index.html**. Open **index.html** in a modern desktop browser.
- Import up to 50 open tracks, 5 MB per subtitle file and 20 MB per import. The list displays 100 cues per page. All cues are exported.
- Input uses blank lines between cues and millisecond timestamps. Output is UTF-8. SRT cues are renumbered. Captions ending at or before zero are removed when shifted. Crossing cues retain all their words.
- The preview shows plain text. Inline tags stay in the exported text. Review them after splitting or converting. WebVTT cue identifiers, header metadata, comments, styles and regions are omitted. Timing-line settings are retained only within the source format. This editor does not correct gradual drift or render captions into a video.

## Development

Run `node test.cjs` with Node.js 18 or later. No npm install is required. The timing and conversion logic lives in **core.js**, ZIP creation in **archive.js**, the interface in **editor.js** and the sample artwork in **scene.js**. this is implemented with the intension to create a simpler way for video editors in the phonk edit niche.
To report a bug, include your browser, operating system, edit mode, expected timestamps and actual result. Please use invented example captions and keep client footage and transcripts private. Contributions that change timing behavior should include a regression test.
