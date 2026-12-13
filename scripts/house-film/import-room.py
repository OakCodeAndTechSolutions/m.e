"""Import the browser's room export into .cache/house-film/room.blend."""
from pathlib import Path

import bpy

cache = Path(__file__).resolve().parents[2] / '.cache/house-film'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(cache / 'room.glb'))
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(cache / 'room.blend'))
