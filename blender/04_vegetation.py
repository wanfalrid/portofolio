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
    def __init__(self):
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap")
        self.count = 0

    def add(self, verts, color):
        C.paint(self.bm, self.uv, {f for v in verts for f in v.link_faces}, color)

    def cone(self, loc, r1, r2, depth, color, seg=6, rot=(0, 0, 0), cap=True):
        r = bmesh.ops.create_cone(self.bm, cap_ends=cap, segments=seg, radius1=r1, radius2=r2,
                                  depth=depth, matrix=m(loc, rot))
        self.add(r["verts"], color)

    def ico(self, loc, radius, color, scale, rot):
        r = bmesh.ops.create_icosphere(self.bm, subdivisions=1, radius=radius, matrix=m(loc, rot, scale))
        self.add(r["verts"], color)

    def box(self, loc, size, color, rot=(0, 0, 0)):
        r = bmesh.ops.create_cube(self.bm, size=1.0, matrix=m(loc, rot, size))
        self.add(r["verts"], color)


trees, shrubs, rocks, flowers = Batch(), Batch(), Batch(), Batch()
EXTENT = C.SIZE / 2 - 20

# ---------------------------------------------------------------- pines
PINE_COLORS = ["forest_dark", "forest", "pine_light", "forest_dark", "moss_dark"]
tries = 0
while trees.count < 1300 and tries < 60000:
    tries += 1
    # Two thirds of the attempts land on the mountain itself, where the camera looks.
    if rnd.random() < 0.66:
        a_, r_ = rnd.uniform(0, math.tau), C.R * 1.05 * math.sqrt(rnd.random())
        x, y = math.cos(a_) * r_, math.sin(a_) * r_
    else:
        x, y = (rnd.uniform(-EXTENT, EXTENT) for _ in range(2))
    hit, nrm = ground(x, y)
    if hit is None or nrm.z < 0.55:
        continue
    zf = hit.z / C.H
    if zf > 0.52 + C._fbm(x * 0.01, y * 0.01) * 0.1:
        continue
    # Clumps: forests, not lawns of evenly spaced trees.
    if C._fbm(x * 0.012 + 40, y * 0.012 - 13, 3) < -0.15 + zf * 0.2:
        continue
    if not clear(x, y):
        continue
    h = rnd.uniform(6.0, 11.0) * (1.0 - zf * 0.45)
    w = h * rnd.uniform(0.26, 0.34)
    col = rnd.choice(PINE_COLORS)
    yaw = rnd.uniform(0, math.tau)
    base = hit.z - 0.3
    # No caps: the camera never looks up into a tree, so they are wasted tris.
    trees.cone((x, y, base + h * 0.12), h * 0.035, h * 0.03, h * 0.24, "trunk", seg=4, rot=(0, 0, yaw), cap=False)
    trees.cone((x, y, base + h * 0.45), w, w * 0.25, h * 0.5, col, seg=6, rot=(0, 0, yaw), cap=False)
    trees.cone((x, y, base + h * 0.78), w * 0.68, 0.0, h * 0.44, col, seg=6, rot=(0, 0, yaw + 0.5), cap=False)
    trees.count += 1

# ---------------------------------------------------------------- shrubs & rocks
tries = 0
while (shrubs.count < 420 or rocks.count < 130) and tries < 40000:
    tries += 1
    x, y = (rnd.uniform(-EXTENT * 0.75, EXTENT * 0.75) for _ in range(2))
    hit, nrm = ground(x, y)
    if hit is None or not clear(x, y):
        continue
    zf = hit.z / C.H
    if rocks.count < 130 and (nrm.z < 0.8 or zf > 0.6) and rnd.random() < 0.6:
        r = rnd.uniform(0.6, 2.6)
        rocks.ico((x, y, hit.z + r * 0.1), r, rnd.choice(["rock", "rock_dark", "stone_light"]),
                  (1, rnd.uniform(0.7, 1.1), rnd.uniform(0.45, 0.75)),
                  (rnd.uniform(-0.2, 0.2), rnd.uniform(-0.2, 0.2), rnd.uniform(0, math.tau)))
        rocks.count += 1
    elif shrubs.count < 420 and nrm.z > 0.75 and zf < 0.75:
        r = rnd.uniform(0.6, 1.3)
        shrubs.cone((x, y, hit.z + r * 0.35), r, r * 0.35, r * 0.9,
                    rnd.choice(["moss", "moss_dark", "pine_light", "grass"]), seg=5,
                    rot=(0, 0, rnd.uniform(0, math.tau)))
        shrubs.count += 1

# ---------------------------------------------------------------- edelweiss near the summit
summit = bpy.data.objects["POS_4"].location
tries = 0
while flowers.count < 70 and tries < 4000:
    tries += 1
    a = rnd.uniform(0, math.tau)
    d = rnd.uniform(C.PLATEAU_R[4] - 4, C.PLATEAU_R[4] + 26)
    x, y = summit.x + math.cos(a) * d, summit.y + math.sin(a) * d
    hit, nrm = ground(x, y)
    if hit is None:
        continue
    for k in range(3):
        ox, oy = rnd.uniform(-0.4, 0.4), rnd.uniform(-0.4, 0.4)
        flowers.box((x + ox, y + oy, hit.z + 0.12), (0.16, 0.16, 0.08), "white" if k else "cream",
                    rot=(0, 0, rnd.uniform(0, 1.5)))
    flowers.box((x, y, hit.z + 0.04), (0.6, 0.5, 0.1), "moss_dark", rot=(0, 0, a))
    flowers.count += 1

for name, b in (("Vegetation_Pines", trees), ("Vegetation_Shrubs", shrubs),
                ("Vegetation_Rocks", rocks), ("Vegetation_Edelweiss", flowers)):
    ob = C.mesh_object(name, b.bm, veg_col)
    print(name, b.count, "tris:", sum(len(p.vertices) - 2 for p in ob.data.polygons))
