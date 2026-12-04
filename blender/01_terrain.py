"""Step 1: scene setup + terrain. Re-runnable."""
import importlib
import math
import random
import sys

import bpy
import bmesh
from mathutils import Vector

sys.path.insert(0, r"D:\NGODING\porto\blender")
import arunika_common as C
importlib.reload(C)

scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.scale_length = 1.0

# Default startup objects are not part of the mountain.
for name in ("Cube", "Light"):
    ob = bpy.data.objects.get(name)
    if ob:
        bpy.data.objects.remove(ob, do_unlink=True)

world_col = C.collection("Arunika")
preview = C.collection("Preview")

# Preview-only lighting (not exported; the web drives its own lights).
sun = bpy.data.objects.get("Preview_Sun")
if sun is None:
    sun = bpy.data.objects.new("Preview_Sun", bpy.data.lights.new("Preview_Sun", "SUN"))
    preview.objects.link(sun)
sun.data.energy = 3.0
sun.data.color = C.hex_rgb("#FFF1D6")
sun.rotation_euler = (math.radians(50), 0, math.radians(35))
world = scene.world or bpy.data.worlds.new("World")
scene.world = world
bg = next((n for n in world.node_tree.nodes if n.type == "BACKGROUND"), None)
if bg:
    bg.inputs[0].default_value = (*C.hex_rgb("#BFD8DC"), 1)
    bg.inputs[1].default_value = 1.0

# ---------------------------------------------------------------- terrain
C.clear_collection("Arunika")
trail, stops = C.trail_plan()
tree = C.kd(trail)

rnd = random.Random(3)
n = C.N
cell = C.SIZE / n
half = C.SIZE / 2

bm = bmesh.new()
uv = bm.loops.layers.uv.new("UVMap")
grid = []
for j in range(n + 1):
    row = []
    for i in range(n + 1):
        x = -half + i * cell
        y = -half + j * cell
        # Jitter interior vertices so the facets read hand-made, not gridded.
        if 0 < i < n and 0 < j < n:
            x += (rnd.random() - 0.5) * cell * 0.55
            y += (rnd.random() - 0.5) * cell * 0.55
        z = C.raw_height(x, y)
        # Bench along the trail.
        (tp, ti, d) = tree.find(Vector((x, y, 0)))
        th = trail[ti].z
        w = 1 - C.smoothstep(2.2, 6.0, d)
        z = z + (th - 0.15 - z) * w
        # Flat landings at the stops.
        for (_, _, si, pr) in stops:
            s = trail[si]
            ds = math.hypot(x - s.x, y - s.y)
            if ds < pr + 8:
                w = 1 - C.smoothstep(pr, pr + 8, ds)
                z = z + (s.z - 0.15 - z) * w
        row.append(bm.verts.new((x, y, z)))
    grid.append(row)

for j in range(n):
    for i in range(n):
        a, b = grid[j][i], grid[j][i + 1]
        c, d = grid[j + 1][i + 1], grid[j + 1][i]
        if (i + j) % 2 == 0:
            tris = [(a, b, c), (a, c, d)]
        else:
            tris = [(a, b, d), (b, c, d)]
        for t in tris:
            bm.faces.new(t)

bm.normal_update()
stop_pts = [(trail[si], pr) for (_, _, si, pr) in stops]


def face_color(f):
    cen = f.calc_center_median()
    hn = cen.z / C.H
    slope = 1 - abs(f.normal.z)
    nz = C._fbm(cen.x * 0.03, cen.y * 0.03, 2)
    fine = C._fbm(cen.x * 0.11 + 3, cen.y * 0.11 - 8, 2)   # per-patch shade
    band = C._fbm(cen.x * 0.011 + 5, cen.y * 0.011 - 2, 3)
    hj = hn + nz * 0.06 + band * 0.2

    def pick(*names):
        """Shade within a band: three neighbouring tones keep facets lively."""
        k = 0 if fine < -0.12 else (2 if fine > 0.12 else 1)
        return names[min(k, len(names) - 1)]

    # Landings: packed earth and dry grass.
    for p, pr in stop_pts:
        d = math.hypot(cen.x - p.x, cen.y - p.y)
        if d < pr * 0.45:
            return pick("trail", "trail", "dry_grass")
        if d < pr * 0.75:
            return pick("dry_grass", "grass_light", "dry_grass")
        if d < pr + 3:
            return pick("grass", "dry_grass", "grass_light")
    if hj > 0.9:
        return pick("rock_dark", "volcanic", "rock_warm")
    if slope > 0.6:
        return pick("rock_dark", "rock_warm", "rock")
    if hj > 0.72:
        if nz < -0.25:
            return pick("rock_dark", "rock_warm", "rock")
        return pick("rock", "stone_light", "rock_warm") if nz < 0.05 else pick("dry_grass", "grass", "rock")
    if hj > 0.5:
        return pick("grass", "grass_light", "dry_grass") if nz > -0.08 else pick("dry_grass", "grass_light", "moss_light")
    if hj > 0.14:
        if nz > 0.12:
            return pick("moss", "moss_light", "leaf_warm")
        return pick("forest_dark", "forest_mid", "forest") if nz > -0.12 else pick("moss_dark", "forest_mid", "moss")
    return pick("moss", "moss_light", "grass") if nz > -0.05 else pick("grass", "grass_light", "moss_light")


groups = {}
for f in bm.faces:
    groups.setdefault(face_color(f), []).append(f)
for name, faces in groups.items():
    C.paint(bm, uv, faces, name)

terrain = C.mesh_object("Terrain", bm, world_col)
print("terrain faces:", len(terrain.data.polygons), "trail pts:", len(trail),
      "summit z:", round(trail[-1].z, 1), "base z:", round(trail[0].z, 1))
