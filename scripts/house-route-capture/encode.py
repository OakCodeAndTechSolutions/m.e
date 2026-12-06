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
for name, width, crf, directory in [('house-route', 1280, 26, frames), ('house-route-mobile', 720, 27, portrait), ('house-route-square', 960, 27, square)]:
    destination = video / (name + '.mp4')
    subprocess.run([
        imageio_ffmpeg.get_ffmpeg_exe(), '-hide_banner', '-loglevel', 'error', '-y',
        '-framerate', str(data['fps']), '-i', str(directory / 'frame-%04d.jpg'),
        '-vf', f'scale={width}:-2', '-c:v', 'libx264', '-preset', 'slow',
        '-crf', str(crf), '-g', '1', '-keyint_min', '1', '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart', '-an', str(destination),
    ], check=True)
    print(destination.relative_to(repo), destination.stat().st_size, 'bytes')

Image.open(frames / 'frame-0036.jpg').save(
    repo / 'public/images/room-panorama/house-route-poster.webp', quality=82
)
if 'board' in data:
    import io
    for mode, name in [('landscape', 'open-switchboard'), ('portrait', 'open-switchboard-portrait')]:
        raw = base64.b64decode(data['board'][mode].split(',', 1)[1])
        Image.open(io.BytesIO(raw)).save(repo / f'public/images/room-panorama/{name}.webp', quality=90)
print('Source frames retained in', frames)
