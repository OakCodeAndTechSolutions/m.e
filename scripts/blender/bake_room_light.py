"""Bake the reflection panorama and surface-visibility atlas for the walkthrough.

Enter the daylight room on the dev server, wait for the furniture to load, then run
await window.__roomBake() in the browser console with doors and drawers closed.
blender --background --python scripts/blender/bake_room_light.py -- /path/to/room-light.json
"""

from pathlib import Path
import base64
import json
import math
import sys
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

capture = json.loads(Path(sys.argv[-1]).read_text(encoding="utf-8"))
output = (
    Path(__file__).resolve().parents[2]
    / "public/models/learning-room/optimized/reference"
)


def write_image(name, rgb, fmt, space):
    h, w = rgb.shape[:2]
    img = bpy.data.images.new(name, w, h, alpha=False, float_buffer=fmt == "HDR")
    img.colorspace_settings.name = space
    px = np.ones((h, w, 4), dtype=np.float32)
    px[:, :, :3] = rgb
    img.pixels.foreach_set(px.ravel())
    img.filepath_raw = str(output / name)
    img.file_format = fmt
    img.save()
    bpy.data.images.remove(img)


def panorama():
    faces = np.stack(
        [
            np.frombuffer(base64.b64decode(capture["faces"][i]), dtype="<f2")
            .astype(np.float32)
            .reshape(256, 256, 4)[:, :, :3]
            for i in range(6)
        ]
    )
    w, h = 768, 384
    u, v = np.meshgrid((np.arange(w) + 0.5) / w, (np.arange(h) + 0.5) / h)
    a = (u - 0.5) * 2 * math.pi
    b = (v - 0.5) * math.pi
    dirs = np.stack((np.cos(a) * np.cos(b), np.sin(b), np.sin(a) * np.cos(b)), axis=-1)
    major = np.argmax(np.abs(dirs), axis=-1)
    index = major * 2 + (
        np.take_along_axis(dirs, major[:, :, None], axis=-1)[:, :, 0] < 0
    )
    result = np.empty((h, w, 3), dtype=np.float32)
    for i in range(6):
        forward = np.eye(3)[i // 2] * (1 if i % 2 == 0 else -1)
        up = np.array((0, 1, 0)) if i // 2 != 1 else np.array((0, 0, -forward[1]))
        region = index == i
        direction = dirs[region]
        depth = direction @ forward
        x = np.clip(
            (direction @ np.cross(forward, up) / depth * 0.5 + 0.5) * 256, 0, 255
        ).astype(int)
        y = np.clip((direction @ up / depth * 0.5 + 0.5) * 256, 0, 255).astype(int)
        result[region] = faces[i, y, x]
    # Match the diffuse white balance of the daylight room after each capture.
    # Equirectangular texels near the poles cover less solid angle than at the horizon.
    weights = np.cos(b)
    mean = (result * weights[:, :, None]).sum(axis=(0, 1)) / weights.sum()
    result *= np.array([0.582, 0.523, 0.443]) / np.maximum(mean, 0.001)
    write_image("walkthrough-interior.hdr", result, "HDR", "Linear Rec.709")


def contacts():
    # Cast cosine-weighted hemisphere rays into the same meshes as the browser.
    # Only nearby obstructions contribute. Direct sun and switched lights remain live.
    vertices = []
    faces = []
    for name, v, i in capture["meshes"]:
        a = np.frombuffer(base64.b64decode(v), dtype="<f4").reshape(-1, 3)
        f = np.frombuffer(base64.b64decode(i), dtype="<u4") if i else np.arange(len(a))
        faces.extend((f.reshape(-1, 3) + len(vertices)).tolist())
        vertices.extend(a.tolist())
    tree = BVHTree.FromPolygons(vertices, faces, all_triangles=True)
    del vertices, faces
    width, band = 300, 160
    atlas = np.ones((5 * band, width, 1), dtype=np.float32)
    for idx, (origin, U, V, normal) in enumerate(
        [
            ((0, 0.003, 0), (8.4, 0, 0), (0, 0, 7), (0, 1, 0)),
            ((0, 2.696, 0), (8.4, 0, 0), (0, 0, 7), (0, -1, 0)),
            ((0, 0, 0.0001), (8.4, 0, 0), (0, 2.7, 0), (0, 0, 1)),
            ((0, 0, 6.9999), (8.4, 0, 0), (0, 2.7, 0), (0, 0, -1)),
            ((8.382, 0, 0), (0, 0, 7), (0, 2.7, 0), (-1, 0, 0)),
        ]
    ):
        o = Vector(origin)
        u = Vector(U)
        v = Vector(V)
        n = Vector(normal)
        dirs = []
        for k in range(45):
            a = k * 2.399963
            t = (k + 0.5) / 45
            r = math.sqrt(t)
            dirs.append(
                u.normalized() * (r * math.cos(a))
                + v.normalized() * (r * math.sin(a))
                + n * math.sqrt(1 - t)
            )
        for y in range(band):
            start = o + v * ((y + 0.5) / band)
            for x in range(width):
                point = start + u * ((x + 0.5) / width)
                occ = 0
                for d in dirs:
                    dist = tree.ray_cast(point, d, 1.6)[3]
                    if dist is not None:
                        occ += (1 - dist / 1.6) ** 1.65
                atlas[band * idx + y, x, 0] = 1 - 0.89 * occ / len(dirs)
        print("Baked surface", idx, flush=True)
    write_image("room-occlusion.png", atlas, "PNG", "Non-Color")


panorama()
contacts()
