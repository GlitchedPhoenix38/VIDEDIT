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
not the browser WASM runtime. The browser download/codec/device path must still
be tested separately; no existing media or remote rendering was used.
