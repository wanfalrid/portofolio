"""Step 3: props at each stop. Re-runnable.

Each stop's props are parented to its POS empty and built in its local frame:
+X along the trail, +Y inward (away from the camera), Z up, ground at G.
Static parts of a stop merge into one mesh; clickable parts stay separate
as Hotspot_<name>. Everything uses M_Arunika except the fire and the
warung window, which are emissive.
"""
import importlib
import math
import sys

import bpy
import bmesh
from mathutils import Euler, Matrix, Vector

sys.path.insert(0, r"D:\NGODING\porto\blender")
import arunika_common as C
importlib.reload(C)

G = -0.14  # ground relative to the POS empty (trail centre sits 0.14 above)
props_col = C.collection("Props", bpy.data.collections["Arunika"])
C.clear_collection("Props")

PAL = C.palette_material()
FIRE = C.emissive_material("M_Fire", "#FF8A3D", 6.0)
WINDOW = C.emissive_material("M_Window", "#FFB774", 3.0)


class B:
    """Accumulates primitives into one bmesh, painting each with a swatch."""

    def __init__(self):
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap")

    def _done(self, verts, color):
        faces = {f for v in verts for f in v.link_faces}
        C.paint(self.bm, self.uv, faces, color)
        return self

    @staticmethod
    def _m(loc, rot=(0, 0, 0), scale=(1, 1, 1)):
        return Matrix.LocRotScale(Vector(loc), Euler(rot).to_quaternion(), Vector(scale))

    def box(self, loc, size, color, rot=(0, 0, 0)):
        r = bmesh.ops.create_cube(self.bm, size=1.0, matrix=self._m(loc, rot, size))
        return self._done(r["verts"], color)

    def cyl(self, loc, r1, r2, depth, color, seg=6, rot=(0, 0, 0)):
        r = bmesh.ops.create_cone(self.bm, cap_ends=True, segments=seg, radius1=r1,
                                  radius2=r2, depth=depth, matrix=self._m(loc, rot))
        return self._done(r["verts"], color)

    def rock(self, loc, radius, color, scale=(1, 1, 0.7), rot=(0, 0, 0)):
        r = bmesh.ops.create_icosphere(self.bm, subdivisions=1, radius=radius,
                                       matrix=self._m(loc, rot, scale))
        return self._done(r["verts"], color)

    def obj(self, name, parent, mat=None):
        ob = C.mesh_object(name, self.bm, props_col, [mat or PAL])
        ob.parent = parent
        ob.matrix_parent_inverse = Matrix.Identity(4)
        return ob


def g(z):
    return G + z


# ---------------------------------------------------------------- helpers

def flag(b, base, height, rot_z=0.0):
    """Merah putih on a pole."""
    x, y = base
    b.cyl((x, y, g(height / 2)), 0.05, 0.04, height, "cream", seg=5)
    dx, dy = math.cos(rot_z), math.sin(rot_z)
    cx, cy = x + dx * 0.62, y + dy * 0.62
    b.box((cx, cy, g(height - 0.2)), (1.15, 0.03, 0.36), "marker", rot=(0, 0, rot_z))
    b.box((cx, cy, g(height - 0.56)), (1.15, 0.03, 0.36), "white", rot=(0, 0, rot_z))


def trail_marker(b, x, y):
    """Red-white banded post, like the ribbons on Indonesian trails."""
    b.cyl((x, y, g(0.7)), 0.07, 0.07, 1.4, "wood_dark", seg=5)
    for k, c in enumerate(("marker", "white", "marker")):
        b.cyl((x, y, g(1.05 + k * 0.12)), 0.085, 0.085, 0.12, c, seg=5)


def log_bench(b, x, y, length=2.2, yaw=0.0):
    b.cyl((x, y, g(0.24)), 0.2, 0.2, length, "wood", seg=6, rot=(0, math.pi / 2, yaw))


def carrier(b, x, y, open_lid=False, yaw=0.0):
    s, c = math.sin(yaw), math.cos(yaw)

    def at(lx, ly):
        return x + lx * c - ly * s, y + lx * s + ly * c

    b.box((*at(0, 0), g(0.45)), (0.56, 0.36, 0.9), "accent", rot=(0, 0, yaw))
    b.box((*at(0, -0.21), g(0.4)), (0.4, 0.08, 0.45), "rust", rot=(0, 0, yaw))
    for side in (-0.3, 0.3):
        b.box((*at(side, 0), g(0.35)), (0.08, 0.26, 0.4), "rust", rot=(0, 0, yaw))
    if open_lid:
        b.box((*at(0, 0.28), g(0.86)), (0.56, 0.4, 0.1), "rust", rot=(1.1, 0, yaw))
    else:
        b.box((*at(0, 0), g(0.95)), (0.58, 0.38, 0.14), "rust", rot=(0, 0, yaw))
    b.box((*at(0, -0.28), g(0.95)), (0.5, 0.18, 0.18), "tent_green", rot=(0, math.pi / 2, yaw))


# ================================================================= POS_0 basecamp
def build_basecamp(pos):
    s = B()
    # Gapura over the trail start.
    for y in (-1.9, 1.9):
        s.box((5, y, g(2.1)), (0.36, 0.36, 4.2), "wood_dark")
        s.box((5, y, g(0.2)), (0.6, 0.6, 0.4), "stone_light")
    s.box((5, 0, g(4.35)), (0.5, 5.4, 0.42), "wood")
    s.box((5, 0, g(4.62)), (0.7, 5.9, 0.14), "wood_dark")
    s.box((5, 0, g(3.6)), (0.12, 3.1, 0.75), "cream")
    s.box((5, 0, g(3.29)), (0.13, 3.1, 0.1), "accent")
    # Warung: floor, walls, counter, gable roof (front opens to -Y, the camera).
    wx, wy = -4.5, 8.5
    s.box((wx, wy, g(0.15)), (5.4, 4.2, 0.3), "wood_dark")
    s.box((wx, wy + 1.95, g(1.5)), (5.2, 0.16, 2.4), "wood")
    for dx in (-2.55, 2.55):
        s.box((wx + dx, wy, g(1.5)), (0.16, 4.0, 2.4), "wood")
    s.box((wx, wy - 1.7, g(0.75)), (5.0, 0.5, 0.9), "wood_dark")
    s.box((wx, wy - 1.7, g(1.23)), (5.2, 0.7, 0.06), "cream")
    for dx in (-2.4, 2.4):
        s.cyl((wx + dx, wy - 1.95, g(1.45)), 0.08, 0.08, 2.6, "wood_dark", seg=5)
    s.cyl((wx, wy, g(3.25)), 3.25, 3.25, 6.2, "rust", seg=3, rot=(0, math.pi / 2, 0))
    s.box((wx, wy, g(2.62)), (6.1, 4.6, 0.12), "wood_dark")
    # Water drum, crates, bench out front.
    s.cyl((wx + 3.6, wy + 0.8, g(0.5)), 0.34, 0.34, 1.0, "tarp_blue", seg=8)
    s.box((wx + 3.5, wy - 0.6, g(0.25)), (0.5, 0.5, 0.5), "wood")
    s.box((wx + 3.4, wy - 0.6, g(0.7)), (0.4, 0.4, 0.4), "wood_dark", rot=(0, 0, 0.4))
    log_bench(s, wx, wy - 3.6, 3.0)
    s.obj("Props_Basecamp", pos)

    # Window glow inside the warung, seen through the open front.
    w = B()
    w.box((wx, wy + 1.84, g(1.75)), (1.6, 0.04, 0.8), "white")
    w.obj("Warung_Window", pos, WINDOW)

    # Name board: the basecamp hotspot.
    h = B()
    for x in (-1.1, 1.1):
        h.cyl((x + 1.5, 4.0, g(0.9)), 0.08, 0.08, 1.8, "wood_dark", seg=5)
    h.box((1.5, 4.0, g(1.55)), (2.6, 0.12, 1.0), "cream")
    h.box((1.5, 3.93, g(1.86)), (2.2, 0.02, 0.14), "accent")
    for k in range(3):
        h.box((1.2 + k * 0.1, 3.93, g(1.6 - k * 0.18)), (1.6 - k * 0.3, 0.02, 0.06), "ink")
    h.box((1.5, 4.0, g(2.12)), (2.8, 0.3, 0.12), "wood_dark")
    h.obj("Hotspot_Signboard", pos)


# ================================================================= POS_1 skills
GS = 1.5  # gear is drawn a bit oversized so it reads from the camera


def build_skills(pos):
    s = B()
    tx, ty = 0.5, 3.4
    s.box((tx, ty, g(0.02)), (4.4, 2.8, 0.04), "tarp_blue")
    carrier(s, -2.4, 4.9, open_lid=True, yaw=0.2)
    trail_marker(s, 3.2, -1.6)
    s.rock((-3.6, 1.8, g(0.2)), 0.55, "rock")
    s.rock((4.2, 5.2, g(0.15)), 0.8, "rock_dark")
    s.obj("Props_Skills", pos)

    def gear(name, build):
        b = B()
        build(b)
        b.obj(f"Hotspot_Gear_{name}", pos)

    # ML & Data: map + compass
    gear("ml", lambda b: (
        b.box((tx - 1.3, ty - 0.5, g(0.05)), (0.62 * GS, 0.45 * GS, 0.015), "cream", rot=(0, 0, 0.2)),
        b.box((tx - 1.3, ty - 0.5, g(0.06)), (0.5 * GS, 0.03, 0.01), "accent", rot=(0, 0, 0.6)),
        b.cyl((tx - 0.75, ty - 0.2, g(0.08)), 0.1 * GS, 0.1 * GS, 0.04, "metal", seg=8),
    ))
    # MLOps: stove + pot
    gear("mlops", lambda b: (
        b.cyl((tx - 0.2, ty + 0.6, g(0.1)), 0.13 * GS, 0.15 * GS, 0.16, "charcoal", seg=8),
        b.cyl((tx - 0.2, ty + 0.6, g(0.3)), 0.16 * GS, 0.16 * GS, 0.22 * GS, "metal", seg=8),
        b.box((tx - 0.2 + 0.32, ty + 0.6, g(0.38)), (0.25, 0.04, 0.03), "ink"),
    ))
    # Backend: sleeping bag roll
    gear("backend", lambda b: (
        b.cyl((tx + 0.8, ty + 0.5, g(0.18 * GS)), 0.18 * GS, 0.18 * GS, 0.65 * GS, "tent_green", seg=8,
              rot=(0, math.pi / 2, 0.3)),
        b.cyl((tx + 0.8, ty + 0.5, g(0.18 * GS)), 0.185 * GS, 0.185 * GS, 0.05, "ink", seg=8,
              rot=(0, math.pi / 2, 0.3)),
    ))
    # AI tooling: headlamp
    gear("ai", lambda b: (
        b.cyl((tx + 0.4, ty - 0.6, g(0.03)), 0.14 * GS, 0.14 * GS, 0.04, "ink", seg=8),
        b.box((tx + 0.4, ty - 0.6 - 0.14 * GS, g(0.08)), (0.12 * GS, 0.07 * GS, 0.08 * GS), "yellow"),
    ))
    # Frontend: water bottle
    gear("frontend", lambda b: (
        b.cyl((tx + 1.6, ty - 0.3, g(0.2 * GS)), 0.07 * GS, 0.07 * GS, 0.4 * GS, "sky_blue", seg=8),
        b.cyl((tx + 1.6, ty - 0.3, g(0.43 * GS)), 0.05 * GS, 0.05 * GS, 0.06 * GS, "ink", seg=8),
    ))


# ================================================================= POS_2 projects
PROJECT_IDS = ["autoclip", "proctoring", "wine", "smartenergy", "resepku", "trailprep"]


def build_projects(pos):
    px, py = 1.0, 3.6
    s = B()
    s.cyl((px, py, g(1.9)), 0.13, 0.15, 3.8, "wood_dark", seg=6)
    s.cyl((px, py, g(3.85)), 0.17, 0.02, 0.25, "wood_dark", seg=6)
    s.rock((px, py, g(0.1)), 0.5, "stone_light", scale=(1, 1, 0.45))
    # Cairn and a bench.
    for k, r in enumerate((0.45, 0.36, 0.28, 0.2)):
        s.rock((-3.0, 4.6, g(0.2 + k * 0.42)), r, "rock" if k % 2 else "stone_light", scale=(1, 1, 0.6))
    log_bench(s, -1.6, 1.8, 2.4, yaw=0.15)
    trail_marker(s, 3.4, -1.6)
    s.obj("Props_Projects", pos)

    # One plank per project, top = first priority. Arrow tip via a 3-sided prism.
    yaws = [0.35, -0.5, 0.1, -0.25, 0.55, -0.7]
    for k, (pid, yaw) in enumerate(zip(PROJECT_IDS, yaws)):
        b = B()
        z = g(3.4 - k * 0.46)
        dx, dy = math.cos(yaw), math.sin(yaw)
        side = 1 if k % 2 == 0 else -1
        cx, cy = px + dx * 0.85 * side, py + dy * 0.85 * side
        color = "accent" if k == 0 else "wood"
        b.box((cx, cy, z), (1.5, 0.07, 0.32), color, rot=(0, 0, yaw))
        tx_, ty_ = px + dx * 1.68 * side, py + dy * 1.68 * side
        b.cyl((tx_, ty_, z), 0.19, 0.19, 0.07, color, seg=3,
              rot=(math.pi / 2, 0, yaw + (0 if side > 0 else math.pi)))
        b.obj(f"Hotspot_Sign_{pid}", pos)


# ================================================================= POS_3 experience
def build_experience(pos):
    sx, sy = -0.8, 4.6
    s = B()
    s.box((sx, sy, g(0.18)), (4.4, 3.2, 0.36), "wood_dark")
    for k in range(3):
        s.box((sx - 1.2 + k * 1.2, sy + 0.9, g(0.6)), (1.0, 0.5, 0.45), "wood")
    log_bench(s, sx + 3.6, sy - 2.4, 2.0, yaw=0.6)
    s.rock((sx - 3.4, sy - 1.2, g(0.25)), 0.7, "rock_dark")
    # Firewood pile.
    for k in range(5):
        s.cyl((sx + 2.9, sy + 1.2 + (k % 3) * 0.2, g(0.1 + (k // 3) * 0.18)), 0.09, 0.09, 1.0, "wood",
              seg=5, rot=(0, math.pi / 2, 0))
    s.obj("Props_Experience", pos)

    sh = B()
    posts = [(-2.0, -1.4, 2.6), (2.0, -1.4, 2.6), (-2.0, 1.4, 1.9), (2.0, 1.4, 1.9)]
    for (dx, dy, h) in posts:
        sh.cyl((sx + dx, sy + dy, g(h / 2)), 0.09, 0.09, h, "wood_dark", seg=5)
    roof_tilt = math.atan2(0.7, 2.8)
    sh.box((sx, sy, g(2.32)), (4.7, 3.4, 0.1), "tarp_blue", rot=(-roof_tilt, 0, 0))
    sh.obj("Hotspot_Shelter", pos)

    fl = B()
    flag(fl, (sx + 3.2, sy + 1.6), 5.0, rot_z=0.3)
    fl.obj("Hotspot_Flag", pos)

    # Notes pinned to the front-left post.
    nt = B()
    for k in range(4):
        nt.box((sx - 2.0 + (0.05 if k % 2 else -0.05), sy - 1.52, g(1.1 + k * 0.28)), (0.2, 0.02, 0.24),
               "paper" if k % 2 else "cream", rot=(0, 0.12 * (1 if k % 2 else -1), 0))
    nt.obj("Hotspot_Notes", pos)


# ================================================================= POS_4 summit
def build_summit(pos):
    s = B()
    log_bench(s, 2.4, 2.6, 2.0, yaw=-0.5)
    carrier(s, -5.4, 3.0, yaw=-0.3)
    for k in range(6):
        a = k / 6 * math.tau
        s.rock((7 * math.cos(a) + 1.5, 7 * math.sin(a) + 2, g(0.2)), 0.5 + (k % 3) * 0.2, "rock_dark")
    s.obj("Props_Summit", pos)

    tg = B()
    tx, ty = -0.4, 7.4
    tg.box((tx, ty, g(0.3)), (1.6, 1.6, 0.6), "stone_light")
    tg.box((tx, ty, g(1.7)), (0.8, 0.8, 2.2), "cream")
    tg.cyl((tx, ty, g(3.05)), 0.6, 0.02, 0.5, "cream", seg=4, rot=(0, 0, math.pi / 4))
    tg.box((tx, ty - 0.42, g(1.9)), (0.56, 0.04, 0.4), "ink")
    flag(tg, (tx + 1.3, ty + 0.4), 4.2, rot_z=0.4)
    tg.obj("Hotspot_Tugu", pos)

    tn = B()
    tnx, tny = -3.2, 5.4
    tn.cyl((tnx, tny, g(0.7)), 1.55, 0.35, 1.4, "accent", seg=6, rot=(0, 0, 0.3))
    tn.cyl((tnx, tny, g(1.48)), 0.38, 0.05, 0.18, "rust", seg=6, rot=(0, 0, 0.3))
    tn.box((tnx + 0.3, tny - 1.25, g(0.45)), (0.7, 0.08, 0.85), "ink", rot=(0.35, 0, 0.3))
    tn.obj("Hotspot_Tent", pos)

    cf = B()
    fx, fy = 1.6, 1.6
    for k in range(8):
        a = k / 8 * math.tau
        cf.rock((fx + 0.62 * math.cos(a), fy + 0.62 * math.sin(a), g(0.1)), 0.17, "rock", scale=(1, 1, 0.8))
    for k in range(3):
        a = k / 3 * math.pi
        cf.cyl((fx, fy, g(0.12)), 0.06, 0.06, 0.9, "wood_dark", seg=5, rot=(0, math.pi / 2, a))
    cf.box((fx, fy, g(0.02)), (0.7, 0.7, 0.04), "charcoal", rot=(0, 0, 0.4))
    cf.obj("Hotspot_Campfire", pos)

    fl = B()
    fl.cyl((fx, fy, g(0.4)), 0.3, 0.02, 0.65, "orange", seg=5)
    fl.cyl((fx + 0.1, fy - 0.05, g(0.32)), 0.18, 0.02, 0.5, "yellow", seg=5, rot=(0, 0, 0.5))
    fl.obj("Fire_Flame", pos, FIRE)


BUILDERS = [build_basecamp, build_skills, build_projects, build_experience, build_summit]
for i, build in enumerate(BUILDERS):
    build(bpy.data.objects[f"POS_{i}"])

print("props:", len(props_col.objects), "hotspots:",
      sorted(o.name for o in props_col.objects if o.name.startswith("Hotspot_")))
