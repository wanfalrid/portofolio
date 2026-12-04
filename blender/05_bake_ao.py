"""Step 5: bake ambient occlusion into a vertex colour attribute "AO".

Only AO is baked; the main light stays real-time in the web because its
colour follows the time of day. Emissive objects are skipped.
"""
import time

import bpy

SAMPLES = 64
AO_DISTANCE = 4.0
SKIP = {"Fire_Flame", "Warung_Window"}

scene = bpy.context.scene
prev_engine = scene.render.engine
scene.render.engine = "CYCLES"
scene.cycles.samples = SAMPLES
scene.cycles.device = "CPU"
scene.world.light_settings.distance = AO_DISTANCE

targets = [o for o in bpy.data.collections["Arunika"].all_objects
           if o.type == "MESH" and o.name not in SKIP and not o.name.startswith("Backdrop_")]

t0 = time.time()
for ob in targets:
    me = ob.data
    # Per vertex, not per face corner: with normals computed in the shader,
    # faces that share a swatch can then share vertices (a much smaller file).
    attr = me.color_attributes.get("AO")
    if attr is not None and attr.domain != "POINT":
        me.color_attributes.remove(attr)
        attr = None
    if attr is None:
        attr = me.color_attributes.new("AO", "BYTE_COLOR", "POINT")
    me.color_attributes.active_color = attr
    me.color_attributes.render_color_index = me.color_attributes.find("AO")
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.bake(type="AO", target="VERTEX_COLORS", use_clear=True)
    print(f"{ob.name}: {time.time() - t0:.1f}s")

scene.render.engine = prev_engine
print("baked", len(targets), "objects in", round(time.time() - t0, 1), "s")
