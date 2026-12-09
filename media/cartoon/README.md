# TAKE 47 — a cartoon

**1 minute 51 · 1080×1920 · 24 fps · one narrator.**

A cartoon about making videos on a phone in Nigeria: the torch that belongs to
your mother, the neighbour's generator, the cap that will not stay on your
head — and why you keep pressing record anyway.

| file | what it is |
|---|---|
| `take47.mp4` | the film, 9.8 MB, ready to upload |
| `take47-poster.jpg` | poster frame for the thumbnail |
| `take47-script.md` | the full script, chapter by chapter |
| `vo/01..10.mp3` | the narration stems |
| `toon.py` `world.py` `shots.py` `build.py` | the generator |

## Posting

- Upload `take47.mp4` as a normal video. It is 9:16 already.
- **Instagram / TikTok:** set it as a Reel / long video. Both accept 1:51.
- **YouTube:** put it up as a **Short** only if you cut it to 60 seconds;
  at 1:51 it goes up as a normal video with 9:16 framing.
- Caption suggestion:
  > Take 47. The light was wrong, the sound was wrong, somebody in the
  > compound was singing. But it was posted.
- Thumbnail: `take47-poster.jpg`.
- The voice and the music are original, so there is no copyright risk.

## How it was made

Everything is drawn by code: no stock footage, no animation software. The
character is a rig (`toon.py`) with parameters for head tilt, brows, eyes,
mouth, arm angles and squash — a pose is a dictionary. `shots.py` is the
choreography, `build.py` lays the narration on a timeline and mixes the score.

To change a line: edit `vo/0X.mp3` (regenerate the voice), then
`python3 build.py audio && python3 build.py render &&` re-encode. To change a
joke: edit `shots.py` or `take47-script.md`.
