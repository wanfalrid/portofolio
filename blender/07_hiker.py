"""Step 7: the hiker. Rigid low-poly parts, each with its pivot at the joint,
so the web can animate walk/idle by rotating nodes (no skinning).

Faces Blender -Y (= +Z in glTF, which is what three's lookAt expects).
Feet at z = 0, height about 1.75 m with the pack.
Exports public/models/hiker.glb (raw: blender/export/hiker_raw.glb).
"""
import importlib
import math
import os
import sys

import bpy
import bmesh
from mathutils import Euler, Matrix, Vector

sys.path.insert(0, r"D:\NGODING\porto\blender")
import arunika_common as C
importlib.reload(C)

col = C.collection("Hiker")
C.clear_collection("Hiker")
PAL = C.palette_material()


def part(name, parent, origin, boxes):
    """boxes: (local_center, size, swatch[, rot]). Origin = joint pivot (world)."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    for b in boxes:
        loc, size, sw = b[:3]
        rot = b[3] if len(b) > 3 else (0, 0, 0)
        m = Matrix.LocRotScale(Vector(loc), Euler(rot).to_quaternion(), Vector(size))
        r = bmesh.ops.create_cube(bm, size=1.0, matrix=m)
        C.paint(bm, uv, {f for v in r["verts"] for f in v.link_faces}, sw)
    ob = C.mesh_object(name, bm, col, [PAL])
    # Baked-AO slot left neutral so the shared material multiplies by 1.
    attr = ob.data.color_attributes.new("AO", "BYTE_COLOR", "CORNER")
    for d in attr.data:
        d.color = (1, 1, 1, 1)
    # Children are placed in the parent's space by hand: matrix_world is not
    # refreshed yet for freshly created objects, so don't rely on it.
    WORLD[name] = Vector(origin)
    if parent:
        ob.parent = parent
        ob.matrix_parent_inverse = Matrix.Identity(4)
        ob.location = Vector(origin) - WORLD[parent.name]
    else:
        ob.location = origin
    return ob


WORLD = {"Hiker": Vector((0, 0, 0))}
root = bpy.data.objects.new("Hiker", None)
root.empty_display_type = "PLAIN_AXES"
col.objects.link(root)

HIP = 0.88
hips = part("Hiker_Hips", root, (0, 0, HIP), [((0, 0, 0.02), (0.34, 0.2, 0.18), "denim")])
torso = part("Hiker_Torso", hips, (0, 0, HIP + 0.08), [
    ((0, 0, 0.26), (0.4, 0.24, 0.52), "navy"),            # jacket
    ((0, -0.125, 0.3), (0.06, 0.01, 0.4), "accent"),        # zip
    ((0, 0.25, 0.34), (0.38, 0.26, 0.66), "accent"),        # carrier
    ((0, 0.39, 0.24), (0.26, 0.06, 0.3), "rust"),           # front pocket
    ((0, 0.25, 0.7), (0.4, 0.28, 0.1), "rust"),             # lid
    ((0, 0.24, 0.8), (0.46, 0.16, 0.16), "tent_green", (0, math.pi / 4, 0)),  # rolled mat
    ((0.16, -0.12, 0.42), (0.05, 0.02, 0.36), "ink"),       # strap
    ((-0.16, -0.12, 0.42), (0.05, 0.02, 0.36), "ink"),
])
head = part("Hiker_Head", torso, (0, 0, HIP + 0.62), [
    ((0, 0, 0.04), (0.1, 0.1, 0.08), "skin"),               # neck
    ((0, 0, 0.17), (0.22, 0.24, 0.24), "skin"),
    ((0, 0.01, 0.31), (0.24, 0.26, 0.1), "yellow"),         # beanie
    ((0, -0.125, 0.19), (0.14, 0.01, 0.03), "ink"),         # eyes band
])
for side, sx in (("L", 1), ("R", -1)):
    part(f"Hiker_Arm_{side}", torso, (0.25 * sx, 0, HIP + 0.56), [
        ((0, 0, -0.24), (0.11, 0.13, 0.5), "navy"),
        ((0, 0, -0.53), (0.09, 0.1, 0.1), "skin"),
    ])
    part(f"Hiker_Leg_{side}", hips, (0.1 * sx, 0, HIP - 0.04), [
        ((0, 0, -0.38), (0.15, 0.17, 0.74), "denim"),
        ((0, -0.04, -0.79), (0.17, 0.27, 0.13), "wood_dark"),  # boot
    ])

# ---------------------------------------------------------------- export
RAW = os.path.join(C.ROOT, "export", "hiker_raw.glb")
os.makedirs(os.path.dirname(RAW), exist_ok=True)
bpy.ops.object.select_all(action="DESELECT")
for o in [root, *root.children_recursive]:
    o.select_set(True)
bpy.context.view_layer.objects.active = root
saved = root.matrix_world.copy()
root.matrix_world = Matrix.Identity(4)
bpy.ops.export_scene.gltf(
    filepath=RAW, export_format="GLB", use_selection=True, export_apply=True, export_yup=True,
    export_normals=False, export_vertex_color="NONE", export_cameras=False, export_lights=False,
)
root.matrix_world = saved
print("hiker parts:", len(root.children_recursive), "raw KB:", os.path.getsize(RAW) // 1024)
