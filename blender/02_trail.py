"""Step 2: trail ribbon, TrailPath, CameraPath, POS_0..POS_4. Re-runnable."""
import importlib
import math
import sys

import bpy
import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, r"D:\NGODING\porto\blender")
import arunika_common as C
importlib.reload(C)

CAM_OUT = 50.0
CAM_UP = 14.0
CAM_BACK = 18.0
CAM_SAMPLES = 96

world_col = C.collection("Arunika")
paths_col = C.collection("Paths")
for name in ("Trail",):
    ob = bpy.data.objects.get(name)
    if ob:
        bpy.data.objects.remove(ob, do_unlink=True)
C.clear_collection("Paths")

terrain = bpy.data.objects["Terrain"]
me = terrain.data
bvh = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [p.vertices[:] for p in me.polygons])


def ground(x, y):
    hit = bvh.ray_cast(Vector((x, y, 1000)), Vector((0, 0, -1)))
    return hit[0].z if hit[0] is not None else C.raw_height(x, y)


trail, stops = C.trail_plan()
n = len(trail)

# ---------------------------------------------------------------- ribbon
bm = bmesh.new()
uv = bm.loops.layers.uv.new("UVMap")
rows = []
centre = []
for i, p in enumerate(trail):
    a = trail[max(0, i - 1)]
    b = trail[min(n - 1, i + 1)]
    t = Vector((b.x - a.x, b.y - a.y, 0)).normalized()
    side = Vector((-t.y, t.x, 0))
    row = []
    for k in (-1.0, -0.35, 0.35, 1.0):
        q = p + side * (C.TRAIL_WIDTH / 2) * k
        z = max(p.z, ground(q.x, q.y)) + 0.12
        row.append(bm.verts.new((q.x, q.y, z)))
    rows.append(row)
    centre.append(Vector((p.x, p.y, max(p.z, ground(p.x, p.y)) + 0.12)))

edge_faces, mid_faces = [], []
for i in range(n - 1):
    r0, r1 = rows[i], rows[i + 1]
    for k in range(3):
        f = bm.faces.new((r0[k], r0[k + 1], r1[k + 1], r1[k]))
        (mid_faces if k == 1 else edge_faces).append(f)
bmesh.ops.triangulate(bm, faces=bm.faces[:])
bm.normal_update()
for f in bm.faces:
    if f.normal.z < 0:
        f.normal_flip()
C.paint(bm, uv, bm.faces, "trail")
trail_ob = C.mesh_object("Trail", bm, world_col)

# ---------------------------------------------------------------- TrailPath
def poly_curve(name, pts):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for spt, p in zip(sp.points, pts):
        spt.co = (p.x, p.y, p.z, 1)
    ob = bpy.data.objects.new(name, cu)
    paths_col.objects.link(ob)
    return ob


walk = [c + Vector((0, 0, 0.02)) for c in centre]
poly_curve("TrailPath", walk)

# cumulative length -> fraction, used for POS t and the camera samples
cum = [0.0]
for a, b in zip(walk, walk[1:]):
    cum.append(cum[-1] + (b - a).length)
total = cum[-1]


def at(f):
    """Point + tangent at length fraction f."""
    target = f * total
    for i in range(1, n):
        if cum[i] >= target:
            u = (target - cum[i - 1]) / max(cum[i] - cum[i - 1], 1e-6)
            p = walk[i - 1].lerp(walk[i], u)
            t = (walk[i] - walk[i - 1]).normalized()
            return p, t, i
    return walk[-1], (walk[-1] - walk[-2]).normalized(), n - 1


# ---------------------------------------------------------------- POS empties
for (name, sid, si, pr) in stops:
    e = bpy.data.objects.new(name, None)
    e.empty_display_type = "ARROWS"
    e.empty_display_size = 3
    p = walk[si]
    e.location = (p.x, p.y, p.z)
    a = walk[max(0, si - 1)]
    b = walk[min(n - 1, si + 1)]
    e.rotation_euler = (0, 0, math.atan2(b.y - a.y, b.x - a.x))
    e["stop_id"] = sid
    e["t"] = cum[si] / total
    paths_col.objects.link(e)

# ---------------------------------------------------------------- CameraPath + LookPath
# Normal framing: outward from the mountain, a little behind and above the
# walker, looking just ahead on the trail. The opening (hero) shot starts wide
# and low with the whole mountain in view, then pulls in by HERO_END.
HERO_END = 0.08
HERO_OUT = 150.0
HERO_UP = 22.0
HERO_LOOK = Vector((0, 0, 110))
LOOK_UP = 7.0
LOOK_AHEAD = 0.012

# At each stop (after the hero) the camera comes close so props read.
STOP_OUT = 9.0
STOP_UP = 3.6
STOP_SPAN = 0.045
stop_f = [cum[si] / total for (_, _, si, _) in stops][1:]
stop_p = [walk[si] for (_, _, si, _) in stops][1:]

cam_pts, look_pts = [], []
last_out = None
for k in range(CAM_SAMPLES + 1):
    f = k / CAM_SAMPLES
    p, t, i = at(f)
    r = math.hypot(p.x, p.y)
    out = Vector((p.x, p.y, 0)).normalized() if (r > 18 or last_out is None) else last_out
    last_out = out
    w = 1 - C.smoothstep(0, HERO_END, f)
    ws, near = 0.0, None
    for fs, ps in zip(stop_f, stop_p):
        v = 1 - C.smoothstep(0, STOP_SPAN, abs(f - fs))
        if v > ws:
            ws, near = v, ps
    dist = CAM_OUT + (STOP_OUT - CAM_OUT) * ws
    up = CAM_UP + (STOP_UP - CAM_UP) * ws
    dist = dist + (HERO_OUT - dist) * w
    up = up + (HERO_UP - up) * w
    c = p + out * dist - Vector((t.x, t.y, 0)).normalized() * CAM_BACK * (1 - w) * (1 - ws * 0.6) + Vector((0, 0, up))
    c.z = max(c.z, ground(c.x, c.y) + (4 if ws > 0.5 else 12))
    cam_pts.append(c)
    ahead, _, _ = at(min(f + LOOK_AHEAD, 1.0))
    look = ahead + Vector((0, 0, LOOK_UP))
    if near is not None:
        # Rest on the stop itself, a few metres inward where the props stand.
        rest = near - out * 3.0 + Vector((0, 0, 1.4))
        look = look.lerp(rest, ws)
    look_pts.append(look.lerp(HERO_LOOK, w))
poly_curve("CameraPath", cam_pts)

# The trail ends at the summit pointing anywhere; turn POS_4 so its +Y runs
# away from the resting camera, like the other stops' props expect.
summit = bpy.data.objects["POS_4"]
d = summit.location - cam_pts[-1]
summit.rotation_euler = (0, 0, math.atan2(d.y, d.x) - math.pi / 2)
poly_curve("LookPath", look_pts)

print("trail length m:", round(total), "ribbon tris:", len(trail_ob.data.polygons),
      "stops t:", [round(bpy.data.objects[s[0]]["t"], 3) for s in stops])
