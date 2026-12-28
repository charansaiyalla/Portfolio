"""Prepare the About section's video (Charan typing at his desk).

Source: design/charan-desk-video-source.mp4, a 4 s generated clip on a
black background whose first and last frames match, so it loops cleanly.

For the page it is re-encoded small and silent (the page plays it muted;
browsers only autoplay muted video), and its black is lifted to the About
section's own near-black (#080505), so the picture sits directly on the page
(about.css also blends it, to absorb compression noise):

  src/assets/about/charan-desk.webm         VP9, for browsers that play it
  src/assets/about/charan-desk.mp4          H.264, the fallback (Safari)
  src/assets/about/charan-desk-poster.webp  the first frame, shown at once

Uses the ffmpeg binary bundled with the imageio-ffmpeg package.
Run: python scripts/prepare-about-video.py
"""

import subprocess
from pathlib import Path

import imageio_ffmpeg

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'design' / 'charan-desk-video-source.mp4'
ASSETS = ROOT / 'src' / 'assets' / 'about'

# The About section's background (about.css): no pixel darker than it.
LIFT = "format=rgb24,lutrgb=r='max(val,8)':g='max(val,5)':b='max(val,5)'"

OUTPUTS = {
    'charan-desk.webm': [
        '-vf', f'{LIFT},format=yuv420p',
        '-c:v', 'libvpx-vp9', '-crf', '28', '-b:v', '0', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2',
    ],
    'charan-desk.mp4': [
        '-vf', f'{LIFT},format=yuv420p',
        '-c:v', 'libx264', '-crf', '20', '-preset', 'slow', '-profile:v', 'high', '-movflags', '+faststart',
    ],
    'charan-desk-poster.webp': ['-vf', LIFT, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '88'],
}


def main() -> None:
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    ASSETS.mkdir(parents=True, exist_ok=True)
    for name, args in OUTPUTS.items():
        output = ASSETS / name
        subprocess.run([ffmpeg, '-v', 'error', '-y', '-i', str(SOURCE), '-an', *args, str(output)], check=True)
        print(f'{output.relative_to(ROOT)}: {output.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
