"""Step 8: distant ranges and the plain around the mountain. Re-runnable.

Three rings of low-poly ridges far outside the playable terrain, facing the
centre, plus a ground skirt under them. In the web their colour is blended
toward the horizon per ring (aerial perspective), so they read as layers in
any light. Named Backdrop_* so the web can find them.
"""
import importlib
import math
import sys

import bpy
import bmesh
from mathutils import Vector, noise

sys.path.insert(0, r"D:\NGODING\porto\blender")
import arunika_common as C
importlib.reload(C)

col = C.collection("Backdrop", bpy.data.collections["Arunika"])
C.clear_collection("Backdrop")

RINGS = [
    # radius, base height, ridge amplitude, segments, swatch, seed
    (880.0, 40.0, 150.0, 120, "forest_dark", 1.3),
    (1220.0, 80.0, 260.0, 110, "range_near", 7.9),
    (1600.0, 140.0, 340.0, 96, "range_far", 4.2),
]
BOTTOM = -60.0


def ridge(a, seed, f):
    """0..1 ridge line around the ring: sharp crests from |noise|."""
    p = Vector((math.cos(a) * f, math.sin(a) * f, seed))
    r = 1 - abs(noise.noise(p))
    r2 = 1 - abs(noise.noise(p * 2.3 + Vector((0, 0, 5))))
    return 0.7 * r ** 2 + 0.3 * r2 ** 2


for k, (R, base, amp, seg, sw, seed) in enumerate(RINGS, start=1):
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    cols = []
    for i in range(seg):
        a = i / seg * math.tau
        top = base + amp * ridge(a, seed, 1.6)
        mid = BOTTOM + (top - BOTTOM) * 0.55
        jitter = 1 + (noise.noise(Vector((a * 3, seed, 1))) * 0.02)
        out = Vector((math.cos(a), math.sin(a), 0))
        cols.append([
            bm.verts.new(out * R + Vector((0, 0, BOTTOM))),
            bm.verts.new(out * R * jitter * 1.03 + Vector((0, 0, mid))),
            bm.verts.new(out * R * 1.06 + Vector((0, 0, top))),
        ])
    for i in range(seg):
        c0, c1 = cols[i], cols[(i + 1) % seg]
        for j in range(2):
            # Wound so the faces look toward the mountain.
            bm.faces.new((c0[j], c0[j + 1], c1[j + 1], c1[j]))
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.normal_update()
    for f in bm.faces:
        if f.normal.dot(-f.calc_center_median().normalized()) < 0:
            f.normal_flip()
    C.paint(bm, uv, bm.faces, sw)
    C.mesh_object(f"Backdrop_Ring_{k}", bm, col)

# Ground skirt: an annulus under the rings, below the terrain's lowest edge.
bm = bmesh.new()
uv = bm.loops.layers.uv.new("UVMap")
r_in, r_out, seg = 470.0, 1750.0, 64
inner = [bm.verts.new((math.cos(i / seg * math.tau) * r_in, math.sin(i / seg * math.tau) * r_in, -32)) for i in range(seg)]
outer = [bm.verts.new((math.cos(i / seg * math.tau) * r_out, math.sin(i / seg * math.tau) * r_out, -20)) for i in range(seg)]
for i in range(seg):
    j = (i + 1) % seg
    bm.faces.new((inner[i], inner[j], outer[j], outer[i]))
bmesh.ops.triangulate(bm, faces=bm.faces[:])
bm.normal_update()
for f in bm.faces:
    if f.normal.z < 0:
        f.normal_flip()
C.paint(bm, uv, bm.faces, "moss_dark")
C.mesh_object("Backdrop_Ground", bm, col)

# Neutral AO so the shared palette material (palette x AO) previews correctly.
for ob in col.objects:
    a = ob.data.color_attributes.new("AO", "BYTE_COLOR", "CORNER")
    for d in a.data:
        d.color = (1, 1, 1, 1)

print("backdrop:", [o.name for o in col.objects])
