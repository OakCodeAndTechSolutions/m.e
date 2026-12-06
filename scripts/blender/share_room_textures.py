"""After a Blender export, run python scripts/blender/share_room_textures.py.

Use the portfolio's existing texture files when a GLB embeds exactly the same
image. Keep Blender's compressed geometry, mesh indices and animation rigs.
"""

from hashlib import sha256
import json
from pathlib import Path
import os
import struct


ROOT = Path(__file__).resolve().parents[2] / "public/models/learning-room/optimized"
TEXTURES = (
    "ambientcg/marble-019/color.jpg",
    "ambientcg/marble-019/normal.jpg",
    "polyhaven/textures/oak-veneer/oak_veneer_01_nor_gl_1k.jpg",
    "reference/finishes/natural-oak.jpg",
    "reference/finishes/oiled-veneer-packed.jpg",
    "reference/linen/normal.jpg",
    "reference/brushed-steel/normal.jpg",
    "reference/brushed-steel/grain.jpg",
    "reference/brushed-steel/appliance-satin.jpg",
    "reference/brushed-steel/satin-roughness-packed.png",
)
MODELS = (
    "house/kitchen-island.glb", "house/dining-table.glb", "house/dining-chair.glb",
    "house/window-curtain.glb", "house/casserole.glb", "house/sink-mixer.glb",
    "house/dishwasher.glb", "reference/fridge.glb",
)


def rewrite_view_indices(value, indices):
    if isinstance(value, list):
        for child in value:
            rewrite_view_indices(child, indices)
    elif isinstance(value, dict):
        if "bufferView" in value:
            value["bufferView"] = indices[value["bufferView"]]
        for child in value.values():
            rewrite_view_indices(child, indices)


def repack(model, textures):
    original = model.read_bytes()
    json_length = struct.unpack_from("<I", original, 12)[0]
    gltf = json.loads(original[20:20 + json_length])
    source = memoryview(original)[28 + json_length:]
    removed = set()
    for image in gltf.get("images", []):
        if "bufferView" not in image:
            continue
        index = image["bufferView"]
        view = gltf["bufferViews"][index]
        start = view.get("byteOffset", 0)
        texture = textures.get(sha256(source[start:start + view["byteLength"]]).digest())
        if texture:
            image["uri"] = Path(os.path.relpath(texture, model.parent)).as_posix()
            del image["bufferView"]
            removed.add(index)
    if not removed:
        return

    views = gltf["bufferViews"]
    kept = [index for index in range(len(views)) if index not in removed]
    gltf["bufferViews"] = [views[index] for index in kept]
    rewrite_view_indices(gltf, {old: new for new, old in enumerate(kept)})
    binary = bytearray()
    for view in gltf["bufferViews"]:
        # Meshopt keeps decoded ranges in fallback buffer 1 and compressed ranges in buffer 0.
        packed = view.get("extensions", {}).get("EXT_meshopt_compression")
        for span in (view, packed):
            if span is None or span["buffer"] != 0:
                continue
            start = span.get("byteOffset", 0)
            span["byteOffset"] = len(binary)
            binary.extend(source[start:start + span["byteLength"]])
            binary.extend(b"\0" * (-len(binary) % 4))
    gltf["buffers"][0]["byteLength"] = len(binary)
    document = json.dumps(gltf, separators=(",", ":")).encode()
    document += b" " * (-len(document) % 4)
    output = (struct.pack("<4sIIII", b"glTF", 2, 28 + len(document) + len(binary),
                          len(document), 0x4E4F534A) + document
              + struct.pack("<II", len(binary), 0x004E4942) + binary)
    model.write_bytes(output)


if __name__ == "__main__":
    sources = {sha256((ROOT / name).read_bytes()).digest(): ROOT / name for name in TEXTURES}
    for name in MODELS:
        repack(ROOT / name, sources)
