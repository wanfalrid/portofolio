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


def build(prefix, look):
    """One character: rigid parts named <prefix>_Hips/_Torso/_Head/_Arm_L/... ."""
    global WORLD
    WORLD = {prefix: Vector((0, 0, 0))}
    root = bpy.data.objects.new(prefix, None)
    root.empty_display_type = "PLAIN_AXES"
    col.objects.link(root)
    s = look["scale"]
    HIP = 0.88 * s

    def P(name, parent, origin, boxes):
        scaled = [((b[0][0] * s, b[0][1] * s, b[0][2] * s), tuple(v * s for v in b[1]), *b[2:]) for b in boxes]
        return part(f"{prefix}_{name}", parent, origin, scaled)

    hips = P("Hips", root, (0, 0, HIP), [((0, 0, 0.02), (0.34, 0.2, 0.18), look["pants"])])
    torso = P("Torso", hips, (0, 0, HIP + 0.08 * s), [
        ((0, 0, 0.26), (0.4 * look["chest"], 0.24, 0.52), look["jacket"]),
        ((0, -0.125, 0.3), (0.06, 0.01, 0.4), look["zip"]),
        *look["pack"],
        ((0.16, -0.12, 0.42), (0.05, 0.02, 0.36), "ink"),
        ((-0.16, -0.12, 0.42), (0.05, 0.02, 0.36), "ink"),
    ])
    P("Head", torso, (0, 0, HIP + 0.62 * s), [
        ((0, 0, 0.04), (0.1, 0.1, 0.08), "skin"),
        ((0, 0, 0.17), (0.22, 0.24, 0.24), "skin"),
        ((0, -0.125, 0.19), (0.14, 0.01, 0.03), "ink"),
        *look["hair"],
    ])
    for side, sx in (("L", 1), ("R", -1)):
        P(f"Arm_{side}", torso, (0.25 * sx * s * look["chest"], 0, HIP + 0.56 * s), [
            ((0, 0, -0.24), (0.11, 0.13, 0.5), look["jacket"]),
            ((0, 0, -0.53), (0.09, 0.1, 0.1), "skin"),
        ])
        P(f"Leg_{side}", hips, (0.1 * sx * s, 0, HIP - 0.04 * s), [
            ((0, 0, -0.38), (0.15, 0.17, 0.74), look["pants"]),
            ((0, -0.04, -0.79), (0.17, 0.27, 0.13), look["boots"]),
        ])
    return root


HIKER = dict(
    scale=1.0, chest=1.0, jacket="navy", zip="accent", pants="denim", boots="wood_dark",
    pack=[
        ((0, 0.25, 0.34), (0.38, 0.26, 0.66), "accent"),
        ((0, 0.39, 0.24), (0.26, 0.06, 0.3), "rust"),
        ((0, 0.25, 0.7), (0.4, 0.28, 0.1), "rust"),
        ((0, 0.24, 0.8), (0.46, 0.16, 0.16), "tent_green", (0, math.pi / 4, 0)),
    ],
    hair=[((0, 0.01, 0.31), (0.24, 0.26, 0.1), "yellow")],  # beanie
)
COMPANION = dict(
    scale=0.93, chest=0.92, jacket="maroon", zip="cream", pants="charcoal", boots="trunk",
    pack=[
        ((0, 0.22, 0.3), (0.32, 0.2, 0.46), "sage"),
        ((0, 0.33, 0.22), (0.22, 0.05, 0.22), "tent_green"),
    ],
    hair=[
        ((0, 0.02, 0.3), (0.24, 0.27, 0.07), "hair"),     # top
        ((0, 0.11, 0.18), (0.24, 0.07, 0.3), "hair"),      # back
        ((0.115, 0.02, 0.2), (0.03, 0.22, 0.2), "hair"),   # sides
        ((-0.115, 0.02, 0.2), (0.03, 0.22, 0.2), "hair"),
        ((0, 0.17, 0.06), (0.09, 0.07, 0.24), "hair"),     # ponytail
        ((0, 0.15, 0.22), (0.1, 0.05, 0.05), "pink"),      # hair tie
    ],
)

# ---------------------------------------------------------------- export
def export(root, name):
    raw = os.path.join(C.ROOT, "export", f"{name}_raw.glb")
    os.makedirs(os.path.dirname(raw), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for o in [root, *root.children_recursive]:
        o.select_set(True)
    bpy.context.view_layer.objects.active = root
    saved = root.matrix_world.copy()
    root.matrix_world = Matrix.Identity(4)
    bpy.ops.export_scene.gltf(
        filepath=raw, export_format="GLB", use_selection=True, export_apply=True, export_yup=True,
        export_normals=False, export_vertex_color="NONE", export_cameras=False, export_lights=False,
    )
    root.matrix_world = saved
    print(name, "parts:", len(root.children_recursive), "raw KB:", os.path.getsize(raw) // 1024)


export(build("Hiker", HIKER), "hiker")
export(build("Companion", COMPANION), "companion")
