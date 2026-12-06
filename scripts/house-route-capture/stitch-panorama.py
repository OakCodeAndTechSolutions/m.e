"""Stitch the six existing 90° room views for the opening horizontal pan."""

from pathlib import Path

import numpy as np
from PIL import Image


directory = Path(__file__).resolve().parents[2] / 'public/images/room-panorama'
faces = {name: Image.open(directory / f'{name}.webp').convert('RGB')
         for name in ('north', 'east', 'south', 'west', 'up', 'down')}
width, height = 4608, 1536
pano = np.empty((height, width, 3), dtype=np.uint8)
angle = (np.arange(width) + 0.5 - width / 2) * (2 * np.pi / width)
x, z = np.sin(angle)[None, :], np.cos(angle)[None, :]

# Map a cylindrical pixel back to its ray and sample the cubemap face
# intersected by that ray. North is the centre pixel, east is +90°.
for row in range(0, height, 64):
    y = (np.arange(row, min(row + 64, height))[:, None] + 0.5 - height / 2) * (2 * np.pi / width)
    depth = np.maximum(np.maximum(np.abs(x), np.abs(z)), np.abs(y))
    for name, axis, u, v in [('north', z, x, y), ('east', x, -z, y),
                             ('south', -z, -x, y), ('west', -x, z, y),
                             ('up', -y, x, z), ('down', y, x, -z)]:
        mask = axis == depth
        if not mask.any():
            continue
        source = np.asarray(faces[name])
        size = source.shape[0]
        sx = np.clip((u / depth + 1) * (size / 2) - 0.5, 0, size - 1)[mask]
        sy = np.clip((v / depth + 1) * (size / 2) - 0.5, 0, size - 1)[mask]
        ix, iy = sx.astype(int), sy.astype(int)
        jx, jy = np.minimum(ix + 1, size - 1), np.minimum(iy + 1, size - 1)
        fx, fy = (sx - ix)[:, None], (sy - iy)[:, None]
        top = source[iy, ix] * (1 - fx) + source[iy, jx] * fx
        bottom = source[jy, ix] * (1 - fx) + source[jy, jx] * fx
        pano[row:row + len(y)][mask] = np.rint(top * (1 - fy) + bottom * fy)

Image.fromarray(pano).save(directory / 'room-pan.webp', quality=88, method=6)
