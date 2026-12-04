"""Render the web camera's view at every stop into OUT (preview only)."""
import os

import bpy

OUT = globals().get("OUT", r"C:\tmp")
os.makedirs(OUT, exist_ok=True)
s = bpy.context.scene
s.render.resolution_x, s.render.resolution_y = 720, 450
s.render.resolution_percentage = 100
try:
    s.eevee.taa_render_samples = 8
except AttributeError:
    pass
files = []
for i in range(5):
    F = bpy.data.objects[f"POS_{i}"]["t"]
    exec(open(r"D:\NGODING\porto\blender\preview_cam.py", encoding="utf-8").read(), {"F": F, "__name__": "x"})
    s.render.filepath = os.path.join(OUT, f"pos_{i}.png")
    bpy.ops.render.render(write_still=True)
    files.append(s.render.filepath)
print(files)
