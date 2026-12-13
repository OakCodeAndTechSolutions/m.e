"""Encode rendered frames for scroll scrubbing: `python scripts/house-film/encode.py [--draft] [framing ...]`.

Needs imageio-ffmpeg and Pillow. Writes one silent H.264 file per framing and the still
picture for every camera stop.
"""
import json
import subprocess
import sys
from pathlib import Path

import imageio_ffmpeg
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / '.cache/house-film'
OUT = CACHE / 'out' / 'window-light'
DRAFT = '--draft' in sys.argv
WANTED = [a for a in sys.argv[1:] if not a.startswith('--')]
route = json.loads((CACHE / 'route.json').read_text())
stops = route['stops']
FPS = 24
# Short groups bound a reverse seek. Sharp stills replace the video at rest, so phones get the lighter file.
SETTINGS = {'portrait': dict(gop=4, crf=26), 'square': dict(gop=4, crf=26), 'landscape': dict(gop=5, crf=26)}

video, stills = ROOT / 'public/videos', ROOT / 'public/images/house-film'
video.mkdir(exist_ok=True)
stills.mkdir(exist_ok=True)
for framing, setting in SETTINGS.items():
    if WANTED and framing not in WANTED:
        continue
    frames = OUT / (f'draft-{framing}' if DRAFT else framing)
    count = len(route['frames'][framing])
    for i in range(count):
        frame = frames / f'{i:04}.png'
        if not frame.is_file():
            raise FileNotFoundError(f'Incomplete {framing} render, missing {frame}')
    rests = sorted({f for stop in stops for f in (stop['frame'] - 1, stop['frame']) if f >= 0})
    target = video / f'house-film-{framing}.mp4'
    subprocess.run([
        imageio_ffmpeg.get_ffmpeg_exe(), '-hide_banner', '-loglevel', 'error', '-y',
        '-framerate', str(FPS), '-i', str(frames / '%04d.png'), '-frames:v', str(count),
        # Full-range sRGB renders become tagged limited-range BT.709 so every decoder agrees on levels.
        '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709:flags=lanczos,format=yuv420p,'
               'setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709',
        '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
        '-c:v', 'libx264', '-preset', 'veryslow', '-tune', 'film', '-crf', str(setting['crf']),
        # Both pictures beside a resting camera decode independently, from either direction.
        '-force_key_frames', ','.join(f'{f / FPS:.6f}' for f in rests),
        '-g', str(setting['gop']), '-keyint_min', '1', '-sc_threshold', '0', '-bf', '0', '-refs', '2',
        '-movflags', '+faststart', '-an', str(target)], check=True)
    print(target.relative_to(ROOT), f'{target.stat().st_size / 1e6:.2f} MB')
    for stop in stops:
        source = OUT / f'stills/{framing}-{stop["id"]}.png'
        if DRAFT or not source.exists():
            source = frames / f'{stop["frame"]:04}.png'
        out = stills / f'{framing}-{stop["id"]}.webp'
        Image.open(source).convert('RGB').save(out, quality=89, method=6)
print('Stills', sum(f.stat().st_size for f in stills.glob('*.webp')) // 1000, 'KB')
