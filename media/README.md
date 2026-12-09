# OFFICIAL XANDY — social video

## Deliverables

| file | what it is |
|---|---|
| `officialxandy-website-ad-9x16.mp4` | 1080×1920, 30 fps, 20 s, H.264 + AAC. The ad. |
| `officialxandy-ad-cover.jpg` | 1080×1920 poster frame (the end plate), for the thumbnail. |

The MP4 is git-ignored (it is a deliverable, not a site asset); the `src/`
folder is the generator, so the film can be rebuilt or reworded later.

## Posting

- **TikTok / Reels / Shorts** — upload the MP4 as is. It is already 9:16 with
  the caption area left empty, so the platform's UI does not cover any type.
- **Suggested caption** — `Seven works on one curved wall. The whole exhibition
  is a website: officialxandy.github.io`
- **Sound** — the score is synthesised from scratch, so it is free to use and
  cannot trigger a copyright claim. Posting it as "original sound" is correct.

## Rebuilding

```bash
python3 -m venv /tmp/videnv && /tmp/videnv/bin/pip install pillow numpy imageio-ffmpeg
# fonts: the site's woff2 files converted to ttf into /tmp/ad/fonts
# assets: read from the repository root (assets/*.webp)
python3 media/src/render.py video 4      # frames
python3 media/src/audio.py               # score
# then encode: see the ffmpeg line at the bottom of media/src/render.py
```

`base.py` holds the palette, type and safe-area rules; `scenes.py` holds the
five beats. Change a caption in `scenes.py` and re-run.
