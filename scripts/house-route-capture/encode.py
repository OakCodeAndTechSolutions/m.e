"""Encode the JSON downloaded from the local room-route renderer."""
import base64
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import imageio_ffmpeg
from PIL import Image

source = Path(sys.argv[1]).resolve()
data = json.loads(source.read_text())
frames = Path(tempfile.mkdtemp(prefix='oak-house-route-'))
repo = Path(__file__).resolve().parents[2]
for i, frame in enumerate(data['frames']):
    (frames / f'frame-{i:04}.jpg').write_bytes(base64.b64decode(frame.split(',', 1)[1]))
portrait = frames / 'portrait'
portrait.mkdir()
for i, frame in enumerate(data.get('portraitFrames', data['frames'])):
    (portrait / f'frame-{i:04}.jpg').write_bytes(base64.b64decode(frame.split(',', 1)[1]))
square = frames / 'square'
square.mkdir()
for i, frame in enumerate(data['squareFrames']):
    (square / f'frame-{i:04}.jpg').write_bytes(base64.b64decode(frame.split(',', 1)[1]))

video = repo / 'public/videos'
video.mkdir(exist_ok=True)
for name, directory in [('house-route', frames), ('house-route-mobile', portrait), ('house-route-square', square)]:
    destination = video / (name + '.mp4')
    # JPEG captures use full-range sRGB. Explicitly convert and tag the video
    # so platform decoders keep the same levels across forward and reverse seeks.
    filters = ['colorspace=iall=bt601-6-625:iprimaries=bt709:itrc=srgb:irange=pc:all=bt709:range=tv:format=yuv420p']
    if name == 'house-route-mobile':
        filters.append('scale=576:1024:flags=lanczos')
    subprocess.run([
        imageio_ffmpeg.get_ffmpeg_exe(), '-hide_banner', '-loglevel', 'error', '-y',
        '-framerate', str(data['fps']), '-i', str(directory / 'frame-%04d.jpg'),
        '-vf', ','.join(filters),
        '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
        '-c:v', 'libx264', '-preset', 'slow', '-crf', '26',
        # Native players prime a distant seek from its preceding frame. Make both
        # pictures independently decodable at the closed, open and detail stops.
        '-force_key_frames', ','.join(f'{frame / data["fps"]:.6f}' for frame in (35,36,71,72,107,108)),
        # Spend extra bits on the exposed lettering from door opening through inspection.
        '-x264-params', 'zones=36,150,b=1.45',
        '-g', '4' if name == 'house-route-mobile' else '6', '-keyint_min', '1', '-bf', '0', '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart', '-an', str(destination),
    ], check=True)
    print(destination.relative_to(repo), destination.stat().st_size, 'bytes')

for directory, suffix in [(frames, ''), (portrait, '-portrait'), (square, '-square')]:
    Image.open(directory / 'frame-0036.jpg').save(
        repo / f'public/images/room-panorama/house-route-poster{suffix}.webp', quality=85
    )
if 'board' in data:
    import io
    for mode, name in [('landscape', 'open-switchboard'), ('portrait', 'open-switchboard-portrait')]:
        raw = base64.b64decode(data['board'][mode].split(',', 1)[1])
        Image.open(io.BytesIO(raw)).save(repo / f'public/images/room-panorama/{name}.webp', quality=90)
print('Source frames retained in', frames)
