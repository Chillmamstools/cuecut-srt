# CueCut

Retiming an SRT after removing a slate or adding a title card takes one offset. CueCut previews the result and saves a new subtitle file. It works locally without a video upload, account, build step or external dependencies.

## Try it

1. Download the project, unzip it and open **index.html** in a modern browser. The sample loads automatically.
2. Choose **Trim start** and enter **5** seconds. The first caption disappears, the next starts at zero and ends at 1.250 seconds, and the third starts at 1.750 seconds.
3. Click **Download SRT** and import the result into your video editor. Check the first and last spoken lines against the audio.
4. Use **Open SRT** to retime your own UTF-8 subtitles. Choose **Add intro** to delay every caption. Enter decimal seconds for fine adjustments, e.g. 0.125 for 125 milliseconds.

Each change recalculates from the original. Switching to the sample replaces the current preview. The original file stays untouched.

## Scope and limits

- Accepts UTF-8 SRT up to 5 MB, with blank lines between cues and two-digit hours. The preview shows up to 100 original captions. Export includes all remaining cues.
- Captions ending at or before the new start are removed. Captions crossing that point start at zero and retain their full text. Review these for words that were cut from the audio.
- Output uses sequential numbers, comma milliseconds and CRLF line endings. The tool preserves multiline captions, Unicode, inline tags and existing overlaps. It rejects invalid timing and shifts beyond 99:59:59,999.
- Use one offset for the entire file. Speed changes, gradual drift, edits in the middle, and video processing are outside this version's scope.

## Report an issue

Include the browser and operating system, the edit mode and duration, the expected timing, and what happened. If possible, paste two invented captions that reproduce the problem. Keep client footage and private transcripts out of public reports.

## Development

The parser, timing functions, interface and styles live in index.html. Run `node test.cjs` in the project folder to check the timing engine with Node.js 18 or newer. No installation step is needed beyond Node.js for the tests. For a change to timing behavior, include a small regression test and before/after timestamps. For a UI change, describe which browsers you tried.

The initial implementation was created with AI assistance.
