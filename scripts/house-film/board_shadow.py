"""Project the film's garden and window onto the live board light. No render required.

  blender -b --factory-startup --python scripts/house-film/board_shadow.py
"""
import sys
from math import cos, radians, tan
from pathlib import Path

import bpy
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import window_light  # noqa: E402

OUTPUT = HERE.parents[1] / 'public/models/learning-room/optimized/gi/board-window.webp'
# Match BOARD_EVENING, BOARD_TARGET and the half-angle in RoomLighting.tsx.
LIGHT = np.array([2.4, 1.84, 4.7])
TARGET = np.array([0., 1.5, 5.35])
ANGLE = .58
SIZE = 1024
METRES = 4
PIXELS = SIZE / METRES


def wall_mask():
    """Project shadows onto x=0 at the closed-board stop, in world metres."""
    window_light.canopy()
    mesh = bpy.data.objects['Garden silhouette'].data
    azimuth = radians(window_light.AZIMUTH)
    elevation = radians(window_light.ELEVATION - .21)
    along = tan(azimuth)
    drop = tan(elevation) / cos(azimuth)
    # Blender stores the room axes as (x, -z, y).
    vertices = np.array([tuple(v.co) for v in mesh.vertices])
    x, minus_z, y = vertices.T
    points = np.stack((x * along - minus_z - TARGET[2], y - x * drop - TARGET[1]), axis=1)
    points = points * PIXELS + SIZE / 2

    # Clear aperture of the four window panes, from FinishedInterior.tsx.
    axis = (np.arange(SIZE) - SIZE / 2) / PIXELS
    z = np.abs(axis + TARGET[2] - (3.4 + 8.45 * along))
    opening = (np.abs(z - .522) < .482) | (np.abs(z - 1.533) < .482)
    height = np.abs(axis + TARGET[1] - (1.53 - 8.45 * drop)) < .725
    mask = height[:, None] & opening[None, :]
    for triangle in mesh.loop_triangles:
        p = points[list(triangle.vertices)]
        left, bottom = np.maximum(0, np.floor(p.min(axis=0)).astype(int))
        right, top = np.minimum(SIZE, np.ceil(p.max(axis=0)).astype(int))
        if left >= right or bottom >= top:
            continue
        v, u = np.ogrid[bottom:top, left:right]
        edges = [(u - a) * (d - b) - (v - b) * (c - a)
                 for (a, b), (c, d) in zip(p, np.roll(p, -1, axis=0))]
        inside = (np.minimum.reduce(edges) >= 0) | (np.maximum.reduce(edges) <= 0)
        mask[bottom:top, left:right][inside] = False

    # A finite sun (.48 degrees across in film.py) softens the leaf edges.
    radius = x.mean() / cos(azimuth) * tan(radians(.24)) * PIXELS
    disc = axis[:, None] ** 2 + axis[None, :] ** 2 <= (radius / PIXELS) ** 2
    kernel = np.fft.fft2(np.fft.ifftshift(disc / disc.sum()))
    return np.fft.ifft2(np.fft.fft2(mask) * kernel).real


def project(mask):
    """Undo the spotlight's perspective, so the shadows register with the physical wall."""
    forward = TARGET - LIGHT
    forward /= np.linalg.norm(forward)
    right = np.cross(forward, [0, 1, 0])
    right /= np.linalg.norm(right)
    up = np.cross(right, forward)
    axis = ((np.arange(512) + .5) / 256 - 1) * tan(ANGLE)
    ray = forward + right * axis[None, :, None] + up * axis[:, None, None]
    wall = LIGHT - ray * LIGHT[0] / ray[:, :, :1]
    indices = np.rint((wall - TARGET) * PIXELS + SIZE / 2).astype(int).clip(0, SIZE - 1)
    return mask[indices[:, :, 1], indices[:, :, 2]]


def main():
    transmission = project(wall_mask())
    image = bpy.data.images.new('Window light', width=512, height=512, alpha=False)
    image.colorspace_settings.name = 'Non-Color'
    pixels = np.ones((512, 512, 4), dtype=np.float32)
    # A little unoccluded fill from the film's bounce card keeps the closed door legible.
    pixels[:, :, :3] = .12 + .88 * np.clip(transmission[:, :, None], 0, 1)
    image.pixels.foreach_set(pixels.ravel())
    image.file_format = 'WEBP'
    image.save(filepath=str(OUTPUT), quality=95)
    print('Window light:', OUTPUT, OUTPUT.stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
