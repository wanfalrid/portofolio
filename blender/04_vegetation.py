"""Step 4: pines, shrubs, rocks, edelweiss. Merged per kind. Re-runnable.

Keeps clear of the trail, the stop landings and the camera's line of sight.
"""
import importlib
import math
import random
import sys

import bpy
import bmesh
from mathutils import Euler, Matrix, Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

sys.path.insert(0, r"D:\NGODING\porto\blender")
import arunika_common as C
importlib.reload(C)

veg_col = C.collection("Vegetation", bpy.data.collections["Arunika"])
C.clear_collection("Vegetation")
rnd = random.Random(11)

terrain = bpy.data.objects["Terrain"]
me = terrain.data
bvh = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [p.vertices[:] for p in me.polygons])


def curve_pts(name):
    return [Vector(p.co[:3]) for p in bpy.data.objects[name].data.splines[0].points]


trail = curve_pts("TrailPath")
cams = curve_pts("CameraPath")
looks = curve_pts("LookPath")

# Exclusion samples: trail, stops, and every camera->look sight line.
excl = []
for p in trail:
    excl.append((p, 6.0))
for i in range(5):
    e = bpy.data.objects[f"POS_{i}"]
    excl.append((e.location.copy(), C.PLATEAU_R[i] + 7))
# Sight lines only where the camera rests at a stop; elsewhere just keep the
# camera and its look target clear, so the slopes stay forested.
stops_xy = [bpy.data.objects[f"POS_{i}"].location for i in range(1, 5)]
for c, l in zip(cams, looks):
    excl.append((c, 10.0))
    excl.append((l, 8.0))
    if min((Vector((c.x - s.x, c.y - s.y, 0))).length for s in stops_xy) < 30:
        for k in range(1, 12):
            excl.append((c.lerp(l, k / 12), 6.0))
tree = KDTree(len(excl))
for i, (p, _) in enumerate(excl):
    tree.insert(Vector((p.x, p.y, 0)), i)
tree.balance()
max_r = max(r for _, r in excl)


def clear(x, y):
    for (_, i, d) in tree.find_range(Vector((x, y, 0)), max_r):
        if d < excl[i][1]:
            return False
    return True


def ground(x, y):
    hit, nrm, _, _ = bvh.ray_cast(Vector((x, y, 1000)), Vector((0, 0, -1)))
    return hit, nrm


def m(loc, rot=(0, 0, 0), scale=(1, 1, 1)):
    return Matrix.LocRotScale(Vector(loc), Euler(rot).to_quaternion(), Vector(scale))


class Batch:
    """Merged mesh per vegetation kind. Every vertex carries `_wind`: how much
    it sways (0 at the base, up to `flex` at the tip), used by the web shader."""

    def __init__(self):
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap")
        self.wind = self.bm.verts.layers.float.new("_wind")
        self.count = 0

    def add(self, verts, color, base=None, height=1.0, flex=0.0):
        C.paint(self.bm, self.uv, {f for v in verts for f in v.link_faces}, color)
        for v in verts:
            if base is None or flex == 0:
                v[self.wind] = 0.0
            else:
                v[self.wind] = max(0.0, min(1.0, (v.co.z - base) / height)) ** 1.5 * flex

    def cone(self, loc, r1, r2, depth, color, seg=6, rot=(0, 0, 0), cap=True, **w):
        r = bmesh.ops.create_cone(self.bm, cap_ends=cap, segments=seg, radius1=r1, radius2=r2,
                                  depth=depth, matrix=m(loc, rot))
        self.add(r["verts"], color, **w)

    def ico(self, loc, radius, color, scale, rot, sub=1, **w):
        r = bmesh.ops.create_icosphere(self.bm, subdivisions=sub, radius=radius, matrix=m(loc, rot, scale))
        self.add(r["verts"], color, **w)

    def box(self, loc, size, color, rot=(0, 0, 0), **w):
        r = bmesh.ops.create_cube(self.bm, size=1.0, matrix=m(loc, rot, size))
        self.add(r["verts"], color, **w)


trees, broad, shrubs, rocks, grass, flowers = Batch(), Batch(), Batch(), Batch(), Batch(), Batch()
EXTENT = C.SIZE / 2 - 20


def sample(on_mountain=0.66, extent=EXTENT):
    if rnd.random() < on_mountain:
        a_, r_ = rnd.uniform(0, math.tau), C.R * 1.05 * math.sqrt(rnd.random())
        return math.cos(a_) * r_, math.sin(a_) * r_
    return rnd.uniform(-extent, extent), rnd.uniform(-extent, extent)


# ---------------------------------------------------------------- pines (higher, steeper)
PINE_COLORS = ["forest_dark", "forest", "pine_light", "forest_mid", "moss_dark"]
tries = 0
while trees.count < 1700 and tries < 90000:
    tries += 1
    x, y = sample()
    hit, nrm = ground(x, y)
    if hit is None or nrm.z < 0.55:
        continue
    zf = hit.z / C.H
    if zf > 0.55 + C._fbm(x * 0.01, y * 0.01) * 0.1:
        continue
    # Clumps: forests, not lawns of evenly spaced trees.
    if C._fbm(x * 0.012 + 40, y * 0.012 - 13, 3) < -0.15 + zf * 0.2:
        continue
    if zf < 0.12 and rnd.random() < 0.55:
        continue  # the low slopes belong mostly to broadleaf trees
    if not clear(x, y):
        continue
    h = rnd.uniform(6.0, 12.0) * (1.0 - zf * 0.45)
    w = h * rnd.uniform(0.25, 0.33)
    col = rnd.choice(PINE_COLORS)
    yaw = rnd.uniform(0, math.tau)
    base = hit.z - 0.3
    wind = dict(base=base, height=h, flex=0.6)
    # No caps: the camera never looks up into a tree, so they are wasted tris.
    trees.cone((x, y, base + h * 0.12), h * 0.035, h * 0.03, h * 0.24, "trunk", seg=4, rot=(0, 0, yaw), cap=False, **wind)
    trees.cone((x, y, base + h * 0.4), w, w * 0.3, h * 0.42, col, seg=7, rot=(0, 0, yaw), cap=False, **wind)
    trees.cone((x, y, base + h * 0.62), w * 0.78, w * 0.18, h * 0.36, col, seg=7, rot=(0, 0, yaw + 0.4), cap=False, **wind)
    trees.cone((x, y, base + h * 0.84), w * 0.52, 0.0, h * 0.34, col, seg=6, rot=(0, 0, yaw + 0.9), cap=False, **wind)
    trees.count += 1

# ---------------------------------------------------------------- broadleaf (lower slopes, plains)
LEAF_COLORS = ["leaf", "leaf_dark", "leaf_warm", "moss", "leaf"]
tries = 0
while broad.count < 650 and tries < 60000:
    tries += 1
    x, y = sample(0.45)
    hit, nrm = ground(x, y)
    if hit is None or nrm.z < 0.7:
        continue
    zf = hit.z / C.H
    if zf > 0.28:
        continue
    if C._fbm(x * 0.015 - 7, y * 0.015 + 21, 3) < -0.1:
        continue
    if not clear(x, y):
        continue
    h = rnd.uniform(4.5, 8.0)
    base = hit.z - 0.2
    wind = dict(base=base, height=h, flex=0.45)
    col = rnd.choice(LEAF_COLORS)
    rot = (rnd.uniform(-0.2, 0.2), rnd.uniform(-0.2, 0.2), rnd.uniform(0, math.tau))
    broad.cone((x, y, base + h * 0.25), h * 0.05, h * 0.035, h * 0.5, "trunk", seg=5, cap=False, **wind)
    broad.ico((x, y, base + h * 0.68), h * 0.3, col, (1, rnd.uniform(0.85, 1.1), 0.82), rot, **wind)
    if rnd.random() < 0.6:
        ox, oy = rnd.uniform(-1, 1) * h * 0.18, rnd.uniform(-1, 1) * h * 0.18
        broad.ico((x + ox, y + oy, base + h * 0.55), h * 0.2, col, (1, 1, 0.8), rot, **wind)
    broad.count += 1

# ---------------------------------------------------------------- shrubs & rocks
tries = 0
while (shrubs.count < 700 or rocks.count < 220) and tries < 60000:
    tries += 1
    x, y = (rnd.uniform(-EXTENT * 0.75, EXTENT * 0.75) for _ in range(2))
    hit, nrm = ground(x, y)
    if hit is None or not clear(x, y):
        continue
    zf = hit.z / C.H
    if rocks.count < 220 and (nrm.z < 0.8 or zf > 0.6) and rnd.random() < 0.6:
        r = rnd.uniform(0.5, 2.8)
        rocks.ico((x, y, hit.z + r * 0.1), r, rnd.choice(["rock", "rock_dark", "stone_light", "rock_warm"]),
                  (1, rnd.uniform(0.7, 1.1), rnd.uniform(0.45, 0.75)),
                  (rnd.uniform(-0.2, 0.2), rnd.uniform(-0.2, 0.2), rnd.uniform(0, math.tau)))
        rocks.count += 1
    elif shrubs.count < 700 and nrm.z > 0.72 and zf < 0.8:
        r = rnd.uniform(0.5, 1.3)
        shrubs.cone((x, y, hit.z + r * 0.35), r, r * 0.35, r * 0.9,
                    rnd.choice(["moss", "moss_dark", "pine_light", "grass", "moss_light", "leaf_warm"]), seg=6,
                    rot=(0, 0, rnd.uniform(0, math.tau)), base=hit.z, height=r * 0.9, flex=0.5)
        shrubs.count += 1

# ---------------------------------------------------------------- grass tufts and flowers near the trail
# The camera spends its time near the trail, so the close-up detail goes there.
trail_pts = curve_pts("TrailPath")
GRASS = ["grass", "grass_light", "moss_light", "dry_grass", "leaf_warm"]
FLOWER = ["yellow", "pink", "purple", "white", "white"]
for i in range(0, len(trail_pts), 1):
    p = trail_pts[i]
    zf = p.z / C.H
    for _ in range(9 if zf < 0.85 else 4):
        a = rnd.uniform(0, math.tau)
        d = rnd.uniform(1.6, 9.0)
        x, y = p.x + math.cos(a) * d, p.y + math.sin(a) * d
        hit, nrm = ground(x, y)
        if hit is None or nrm.z < 0.6:
            continue
        # Keep the walking line itself clean.
        if min((Vector((x - q.x, y - q.y, 0))).length for q in trail_pts[max(0, i - 3):i + 4]) < 1.3:
            continue
        h = rnd.uniform(0.25, 0.6)
        col = rnd.choice(GRASS if zf < 0.8 else ["dry_grass", "grass_light", "rock"])
        for k in range(3):
            ox, oy = rnd.uniform(-0.18, 0.18), rnd.uniform(-0.18, 0.18)
            grass.cone((x + ox, y + oy, hit.z + h * 0.45), 0.07, 0.0, h, col, seg=3,
                       rot=(rnd.uniform(-0.35, 0.35), rnd.uniform(-0.35, 0.35), rnd.uniform(0, 3)),
                       cap=False, base=hit.z, height=h, flex=1.0)
        grass.count += 1
        if zf < 0.75 and rnd.random() < 0.22:
            fc = rnd.choice(FLOWER)
            for k in range(rnd.randint(2, 4)):
                ox, oy = rnd.uniform(-0.4, 0.4), rnd.uniform(-0.4, 0.4)
                # A blossom is a tiny inverted pyramid: 3 faces, reads as a dot of colour.
                flowers.cone((x + ox, y + oy, hit.z + 0.26), 0.0, 0.07, 0.08, fc, seg=3, cap=True,
                             rot=(0, 0, rnd.uniform(0, 2)), base=hit.z, height=0.3, flex=0.8)
            flowers.count += 1

# ---------------------------------------------------------------- edelweiss near the summit
summit = bpy.data.objects["POS_4"].location
tries = 0
n_edel = 0
while n_edel < 90 and tries < 5000:
    tries += 1
    a = rnd.uniform(0, math.tau)
    d = rnd.uniform(C.PLATEAU_R[4] - 4, C.PLATEAU_R[4] + 28)
    x, y = summit.x + math.cos(a) * d, summit.y + math.sin(a) * d
    hit, nrm = ground(x, y)
    if hit is None:
        continue
    for k in range(3):
        ox, oy = rnd.uniform(-0.4, 0.4), rnd.uniform(-0.4, 0.4)
        flowers.cone((x + ox, y + oy, hit.z + 0.12), 0.0, 0.11, 0.08, "white" if k else "cream", seg=4,
                     cap=True, rot=(0, 0, rnd.uniform(0, 1.5)), base=hit.z, height=0.2, flex=0.5)
    flowers.cone((x, y, hit.z + 0.03), 0.34, 0.28, 0.08, "moss_dark", seg=5, cap=True, rot=(0, 0, a))
    n_edel += 1

for name, b in (("Vegetation_Pines", trees), ("Vegetation_Broadleaf", broad), ("Vegetation_Shrubs", shrubs),
                ("Vegetation_Rocks", rocks), ("Vegetation_Grass", grass), ("Vegetation_Flowers", flowers)):
    ob = C.mesh_object(name, b.bm, veg_col)
    print(name, b.count, "tris:", sum(len(p.vertices) - 2 for p in ob.data.polygons))
