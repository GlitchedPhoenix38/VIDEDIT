# Add Audio to Video: duration reliability

This is a scoped repair to the existing quick tool, not a new editing stage.

## Reproduction

Using a newly generated 2-second, 60-frame color video and unrelated test tones:
- The original command failed with invalid FFmpeg log level `progress`.
- Correcting the log level alone while leaving the former short-audio trim command
  retained only 17 of 60 video frames (0.567 seconds).
- The former keep-video command with long audio produced a 3.5-second container
  for a 2-second video.
- The first selected audio file also failed to update the loop option because
  duration comparison read stale React state.

## Contract

Every mode retains the complete video stream. Non-looping audio is trimmed at
the video end; shorter audio is filled with silence, or retains the remaining
original track in mix mode. Loop repeats the new audio until the final frame.
The mux uses a padded audio filter and video-limited `-shortest`; mixed audio
uses the longer source rather than ending when the first track ends. Probing
writes JSON with FFprobe's explicit output option. A failed command or aborted
operation cannot report a successful output; temporary files and progress
listeners are removed on exit.

The existing duration choice names and serialized values are unchanged.

## Verification

Run `npm ci`, `npm run build`, and `npm run test:media` with Node 24 or
later. The unit/adapter tests use a stub worker with no network or media access.
The native command tests require local FFmpeg and FFprobe with H.264 encoding;
they generate disposable color clips and oscillator test signals only. They
verify frame count, video/container/audio durations, and silence vs repeating
audio near the cut. Native execution validates the exact argument builder,
not by itself the browser WASM runtime. No existing media or remote rendering was used.

## Actual browser verification

The native test was not sufficient to reproduce a real WASM core behavior:
the current single-threaded FFmpeg core returned its default `-1` from
FFprobe while successfully creating the complete JSON document. The adapter
now accepts that sentinel only if a new valid probe document exists; other
nonzero status codes, corrupt JSON, empty streams, and invalid formats are
rejected. Both file-selection steps expose a visible, accessible error and
metadata-reading status rather than silently remaining on the same screen.

Verified in headless Google Chrome on Windows with GPU disabled, using a
fresh isolated profile and a local **production-build** Vite preview.
The normally requested FFmpeg core JavaScript/WASM resources returned HTTP
200. Invalid synthetic MP4 and WAV files produced visible error alerts and
the user could retry. Four successful UI exports were downloaded and probed:

| Case | Video | Frames | Container/AAC | Final audio RMS |
| --- | --- | --- | --- | --- |
| Short audio, trim | 2.000s | 60/60 | 2.020s | 0 (silence) |
| Long audio, keep | 2.000s | 60/60 | 2.020s | 0.088 |
| Short audio, loop | 2.000s | 60/60 | 2.020s | 0.088 |
| Mix with short original, loop | 2.000s | 60/60 | 2.020s | 0.088 |

The small 20ms audio/container excess is AAC framing; the video itself and
all 60 frames are intact. This confirms the actual browser processing and
download path for these H.264/AAC test clips, not every format, long-file
performance, chosen-folder writing, or fully offline initialization.

To rerun the optional browser regression, start the app via `npm run dev`
or `npm run build` then `npm run preview`, using a loopback address.
Run `npm run test:browser-media` separately with local FFmpeg and FFprobe
installed. Set `VIDEDIT_TEST_URL` to the loopback URL (default
`http://127.0.0.1:5173/`), `VIDEDIT_CHROMIUM` to an installed Chrome/Chromium
executable if needed, and `VIDEDIT_TEST_DIR` to a writable folder if you
want to retain a new isolated profile, screenshots, synthetic MP4s and
JSON evidence. If no retention folder is set, a disposable temporary
directory is used. The browser does not reuse any normal login/profile.
