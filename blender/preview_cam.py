"""Place the scene camera where the web camera will be at trail fraction F.

Mirrors src/scene/CameraRig.tsx: position from CameraPath (parametric),
looking at LookPath (same parametric t). Set F before exec().
"""
import bpy
from mathutils import Vector


def curve_pts(name):
    sp = bpy.data.objects[name].data.splines[0]
    return [Vector(p.co[:3]) for p in sp.points]


def by_length(pts, f):
    cum = [0.0]
    for a, b in zip(pts, pts[1:]):
        cum.append(cum[-1] + (b - a).length)
    target = f * cum[-1]
    for i in range(1, len(pts)):
        if cum[i] >= target:
            u = (target - cum[i - 1]) / max(cum[i] - cum[i - 1], 1e-6)
            return pts[i - 1].lerp(pts[i], u)
    return pts[-1]


def by_param(pts, f):
    x = f * (len(pts) - 1)
    i = min(int(x), len(pts) - 2)
    return pts[i].lerp(pts[i + 1], x - i)


F = globals().get("F", 0.0)
trail = curve_pts("TrailPath")
cam_pts = curve_pts("CameraPath")
pos = by_param(cam_pts, F)
target = by_param(curve_pts("LookPath"), F)

cam = bpy.data.objects.get("Camera")
if cam is None:
    cam = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera"))
    bpy.data.collections["Preview"].objects.link(cam)
bpy.context.scene.camera = cam
cam.data.lens_unit = "FOV"
cam.data.angle = 0.785  # ~45 deg vertical-ish, close to the web fov
cam.data.sensor_fit = "VERTICAL"
cam.data.clip_end = 3000
cam.location = pos
cam.rotation_euler = (target - pos).to_track_quat("-Z", "Y").to_euler()
