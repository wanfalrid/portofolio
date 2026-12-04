"""Shared config and helpers for building Gunung Arunika in Blender.

Units: metres, Blender Z-up. Props are real scale; the mountain is
compressed (230 m relief standing in for 1,160 m) so the whole climb fits
one scroll. Run the numbered build scripts in order; each is re-runnable.
"""
import math
import os

import bpy
import bmesh
from mathutils import Vector, noise
from mathutils.kdtree import KDTree

ROOT = os.path.dirname(os.path.abspath(__file__))

# ---------------------------------------------------------------- terrain
H = 230.0          # peak relief above the plain
R = 290.0          # mountain base radius
SIZE = 1000.0      # terrain square side
N = 220            # grid cells per side (~4.5 m)

# ---------------------------------------------------------------- trail
TRAIL_START_R = 232.0
TRAIL_END_R = 0.0
TRAIL_TURNS = 1.45
TRAIL_START_A = math.radians(-100)   # basecamp on the south side (-Y)
TRAIL_STEP = 2.5                     # metres between trail samples
TRAIL_WIDTH = 1.8

# Stops: fraction along the trail (by length). Order matches the web STATIONS.
STOPS = [
    ("POS_0", "basecamp", 0.0),
    ("POS_1", "skills", 0.24),
    ("POS_2", "projects", 0.50),
    ("POS_3", "experience", 0.76),
    ("POS_4", "summit", 1.0),
]
PLATEAU_R = [16.0, 10.0, 10.0, 10.0, 15.0]

# ---------------------------------------------------------------- palette
# 8x8 swatches of 8 px in a 64x64 texture. One material for nearly everything.
PALETTE = [
    ("volcanic", "#4A3F38"), ("rock_dark", "#6B5E54"), ("rock", "#8C7D6E"), ("stone_light", "#B3A797"),
    ("forest_dark", "#2E4A35"), ("forest", "#46663F"), ("moss", "#7A9358"), ("grass", "#A3A86A"),
    ("trail", "#B08A63"), ("accent", "#C4502E"), ("marker", "#D9432F"), ("wood", "#8A6A4C"),
    ("wood_dark", "#5E4634"), ("cream", "#E6E0CC"), ("paper", "#F4EDE0"), ("ink", "#1F1C19"),
    ("navy", "#3E4C6E"), ("white", "#FFFFFF"), ("trunk", "#4E3B2C"), ("pine_light", "#5C7A48"),
    ("dry_grass", "#BDB27A"), ("tarp_blue", "#3E5C76"), ("yellow", "#E2B13C"), ("tent_green", "#5E7D4F"),
    ("metal", "#9AA0A3"), ("water", "#6F8F9A"), ("sand", "#C8B48A"), ("rust", "#9C4A2B"),
    ("charcoal", "#2B2622"), ("moss_dark", "#55703F"), ("sky_blue", "#8FC1D4"), ("orange", "#E8875B"),
    # Appended only: existing swatch positions must never move.
    ("skin", "#C99A72"), ("denim", "#34405A"),
    ("grass_light", "#B7B97A"), ("moss_light", "#8FA868"), ("forest_mid", "#3B5A3A"), ("soil", "#7A5E45"),
    ("leaf", "#5E8A45"), ("leaf_dark", "#3F6A3A"), ("leaf_warm", "#8E9A48"), ("pink", "#D98BA0"),
    ("purple", "#8E7CC3"), ("range_near", "#5F6E73"), ("range_far", "#7D8A96"), ("maroon", "#8C3B4A"),
    ("hair", "#2B1D16"), ("sage", "#8AA58A"), ("rock_warm", "#7E6A5A"), ("snow_dust", "#D8D2C4"),
]
SWATCH = {name: i for i, (name, _) in enumerate(PALETTE)}
TEX = 64
CELL = 8


def hex_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def swatch_uv(name):
    i = SWATCH[name]
    cx, cy = i % CELL, i // CELL
    # Image row 0 is the bottom in Blender; keep row 0 at the top for readability.
    return ((cx + 0.5) / CELL, 1 - (cy + 0.5) / CELL)


# ---------------------------------------------------------------- collections

def collection(name, parent=None):
    col = bpy.data.collections.get(name)
    if col is None:
        col = bpy.data.collections.new(name)
        (parent or bpy.context.scene.collection).children.link(col)
    return col


def clear_collection(name):
    col = bpy.data.collections.get(name)
    if not col:
        return collection(name)
    for ob in list(col.all_objects):
        data = ob.data
        bpy.data.objects.remove(ob, do_unlink=True)
        if data is not None and getattr(data, "users", 1) == 0:
            if isinstance(data, bpy.types.Mesh):
                bpy.data.meshes.remove(data)
            elif isinstance(data, bpy.types.Curve):
                bpy.data.curves.remove(data)
    return col


# ---------------------------------------------------------------- material

def palette_image():
    img = bpy.data.images.get("Arunika_Palette")
    if img is None:
        img = bpy.data.images.new("Arunika_Palette", TEX, TEX, alpha=False)
    px = [0.0] * (TEX * TEX * 4)
    for i, (_, hx) in enumerate(PALETTE):
        r, g, b = hex_rgb(hx)
        cx, cy = i % CELL, i // CELL
        for y in range(CELL):
            for x in range(CELL):
                X = cx * CELL + x
                Y = (CELL - 1 - cy) * CELL + y
                k = (Y * TEX + X) * 4
                px[k:k + 4] = [r, g, b, 1.0]
    img.pixels = px
    path = os.path.join(ROOT, "textures", "palette.png")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()
    img.colorspace_settings.name = "sRGB"
    return img


def palette_material():
    mat = bpy.data.materials.get("M_Arunika")
    if mat is None:
        mat = bpy.data.materials.new("M_Arunika")
    try:
        mat.use_nodes = True
    except AttributeError:
        pass
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = palette_image()
    tex.interpolation = "Closest"
    bsdf.inputs["Roughness"].default_value = 1.0
    # Base colour = palette x baked AO. The glTF exporter recognises this
    # Multiply pattern and exports the texture plus COLOR_0.
    ao = nt.nodes.new("ShaderNodeVertexColor")
    ao.layer_name = "AO"
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.inputs["Factor"].default_value = 1.0
    nt.links.new(tex.outputs["Color"], mix.inputs[6])
    nt.links.new(ao.outputs["Color"], mix.inputs[7])
    nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs[0], out.inputs[0])
    out.location = (300, 0)
    mix.location = (-200, 0)
    tex.location = (-500, 100)
    ao.location = (-500, -200)
    return mat


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def emissive_material(name, hx, strength=4.0):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    try:
        mat.use_nodes = True
    except AttributeError:
        pass
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    # Colour sockets are linear; hex values are sRGB.
    c = (*(srgb_to_linear(v) for v in hex_rgb(hx)), 1.0)
    bsdf.inputs["Base Color"].default_value = c
    bsdf.inputs["Emission Color"].default_value = c
    bsdf.inputs["Emission Strength"].default_value = strength
    return mat


def paint(bm, uv_layer, faces, name):
    u, v = swatch_uv(name)
    for f in faces:
        for loop in f.loops:
            loop[uv_layer].uv = (u, v)


def mesh_object(name, bm, col, mats=None):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for poly in me.polygons:
        poly.use_smooth = False
    ob = bpy.data.objects.new(name, me)
    col.objects.link(ob)
    for m in mats or [palette_material()]:
        me.materials.append(m)
    return ob


# ---------------------------------------------------------------- height field

def _fbm(x, y, octaves=4):
    s, amp, f = 0.0, 0.5, 1.0
    for _ in range(octaves):
        s += amp * noise.noise(Vector((x * f, y * f, 0.37)))
        f *= 2.03
        amp *= 0.5
    return s


def smoothstep(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)


def raw_height(x, y):
    r = math.hypot(x, y)
    s = max(0.0, min(1.0, 1 - r / R))
    body = H * smoothstep(0, 1, s) ** 1.3
    # Radial spurs: ridges running down from the summit.
    a = math.atan2(y, x)
    spur = 1 - abs(noise.noise(Vector((math.cos(a) * 2.4, math.sin(a) * 2.4, r * 0.006 + 3.1))))
    spur_mask = min(s * 2.0, 1.0) * (1 - s ** 3)
    spurs = (spur ** 3) * 26 * spur_mask
    detail = _fbm(x * 0.02 + 11, y * 0.02 - 7) * 7 * (0.35 + s)
    hills = _fbm(x * 0.006 - 3, y * 0.006 + 9, 3) * 26 * (1 - s)
    # Neighbouring peaks: backdrop for every camera direction.
    peaks = 0.0
    for (px, py, ph, pr) in BACKDROP:
        d = math.hypot(x - px, y - py) / pr
        if d < 1:
            peaks += ph * smoothstep(0, 1, 1 - d) ** 1.6
    return body + spurs + detail + hills + peaks


BACKDROP = [
    (330.0, -360.0, 95.0, 190.0),
    (-380.0, 250.0, 120.0, 210.0),
    (420.0, 260.0, 70.0, 170.0),
    (-300.0, -380.0, 60.0, 150.0),
]


# ---------------------------------------------------------------- trail plan

def trail_xy():
    """Spiral in XY, resampled to even TRAIL_STEP spacing."""
    dense = []
    n = 4000
    for i in range(n + 1):
        u = i / n
        r = TRAIL_START_R + (TRAIL_END_R - TRAIL_START_R) * (u ** 0.82)
        a = TRAIL_START_A + u * math.tau * TRAIL_TURNS + math.sin(u * 19) * 0.05
        dense.append(Vector((math.cos(a) * r, math.sin(a) * r, 0)))
    out = [dense[0]]
    acc = 0.0
    for p0, p1 in zip(dense, dense[1:]):
        acc += (p1 - p0).length
        if acc >= TRAIL_STEP:
            out.append(p1.copy())
            acc = 0.0
    if (out[-1] - dense[-1]).length > 0.5:
        out.append(dense[-1].copy())
    return out


def smooth(values, radius, passes=3):
    v = list(values)
    for _ in range(passes):
        w = []
        for i in range(len(v)):
            a, b = max(0, i - radius), min(len(v), i + radius + 1)
            w.append(sum(v[a:b]) / (b - a))
        v = w
    return v


def trail_plan():
    """Trail XY points with smoothed heights, plus stop positions/heights."""
    pts = trail_xy()
    hs = smooth([raw_height(p.x, p.y) for p in pts], 6)
    # Stops sit on flat landings: hold the height around each stop.
    n = len(pts)
    stops = []
    for (name, sid, f), pr in zip(STOPS, PLATEAU_R):
        i = min(n - 1, round(f * (n - 1)))
        stops.append((name, sid, i, pr))
    for _, _, i, pr in stops:
        k = int(pr / TRAIL_STEP)
        h0 = hs[i]
        for j in range(max(0, i - k), min(n, i + k + 1)):
            hs[j] = h0
    hs = smooth(hs, 3, 2)
    trail = [Vector((p.x, p.y, h)) for p, h in zip(pts, hs)]
    return trail, stops


def kd(points):
    t = KDTree(len(points))
    for i, p in enumerate(points):
        t.insert(Vector((p.x, p.y, 0)), i)
    t.balance()
    return t
