"""Turns the VRoid export (.vrm) into the PS1-style half-body model the website uses (models/seika.glb).

Run with Blender (no window opens):
  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b -P tools/make_lowpoly.py -- <input.vrm> models/seika.glb [cut]

The site frames her as a bust but keeps her whole body, so she never looks chopped off when she turns.
Pass a cut (e.g. 0.585 = keep everything above 58.5% of her height) only if you really want the mesh cut.

What it does:
  1. imports the VRM (it is a glTF file inside)
  2. brings the arms down from the T-pose and bakes that pose into the mesh
  3. drops the face expressions and the skeleton (the site shows her standing still)
  4. (optional) cuts away everything below a given height
  5. cuts the polygons down to PS1 level (a few thousand triangles)
  6. shrinks every texture to PS1 size (256 px) and removes the thumbnail
  7. exports a small .glb
"""
import math
import os
import shutil
import sys
import tempfile

import bpy
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index("--") + 1:]
SRC, DST = argv[0], argv[1]
RATIO = {"face": 0.25, "body": 0.12, "hair": 0.07}     # share of triangles kept per mesh
ARM_DOWN = 68                                           # degrees the arms come down from the T-pose
CUT = float(argv[2]) if len(argv) > 2 else None          # optional: keep only what is above this share of her height
TEX_MAX = 256

bpy.ops.wm.read_factory_settings(use_empty=True)
tmp = os.path.join(tempfile.gettempdir(), "seika_src.glb")
shutil.copy(SRC, tmp)
bpy.ops.import_scene.gltf(filepath=tmp)

arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
# only her body, face and hair (VRoid exports can carry helper meshes that would throw off the measurements)
for o in [o for o in bpy.data.objects if o.type == "MESH" and not any(k in o.name for k in ("Body", "Face", "Hair"))]:
    bpy.data.objects.remove(o, do_unlink=True)
meshes = [o for o in bpy.data.objects if o.type == "MESH"]
tris = lambda o: sum(len(p.vertices) - 2 for p in o.data.polygons)
print("meshes before:", [(o.name, tris(o)) for o in meshes])

# ---------------------------------------------------------------- pose: arms down
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode="POSE")
to_arm = arm.matrix_world.to_3x3().inverted()

def rotate(bone, axis_world, deg):
    pb = arm.pose.bones.get(bone)
    if not pb:
        print("missing bone", bone); return
    pivot = pb.head.copy()
    axis = (to_arm @ Vector(axis_world)).normalized()
    R = Matrix.Translation(pivot) @ Matrix.Rotation(math.radians(deg), 4, axis) @ Matrix.Translation(-pivot)
    pb.matrix = R @ pb.matrix
    bpy.context.view_layer.update()

# glTF +Z (her front) becomes Blender -Y; her left arm points to +X. Rotating about +Y swings +X downward.
rotate("J_Bip_L_UpperArm", (0, 1, 0), ARM_DOWN)
rotate("J_Bip_R_UpperArm", (0, 1, 0), -ARM_DOWN)
rotate("J_Bip_L_LowerArm", (0, 1, 0), 8)
rotate("J_Bip_R_LowerArm", (0, 1, 0), -8)
bpy.ops.object.mode_set(mode="OBJECT")

# ---------------------------------------------------------------- bake pose, drop skeleton + expressions
for o in meshes:
    bpy.context.view_layer.objects.active = o
    if o.data.shape_keys:
        o.shape_key_clear()
    for m in list(o.modifiers):
        if m.type == "ARMATURE":
            bpy.ops.object.modifier_apply(modifier=m.name)
    o.vertex_groups.clear()
bpy.ops.object.select_all(action="DESELECT")
for o in meshes:
    o.select_set(True)
bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
bpy.data.objects.remove(arm, do_unlink=True)
for o in list(bpy.data.objects):          # spring-bone colliders, empties...
    if o.type != "MESH":
        bpy.data.objects.remove(o, do_unlink=True)

# ---------------------------------------------------------------- optional: delete everything below a height
if CUT:
    import bmesh
    zs = [(o.matrix_world @ v.co).z for o in meshes for v in o.data.vertices]
    cut_z = min(zs) + CUT * (max(zs) - min(zs))
    print(f"height {min(zs):.3f}..{max(zs):.3f}, cut at {cut_z:.3f}")
    for o in meshes:
        bm = bmesh.new(); bm.from_mesh(o.data)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if (o.matrix_world @ v.co).z < cut_z], context="VERTS")
        bm.to_mesh(o.data); bm.free()
    meshes = [o for o in meshes if len(o.data.polygons)]

# ---------------------------------------------------------------- low poly
for o in meshes:
    key = "face" if "Face" in o.name else "hair" if "Hair" in o.name else "body"
    bpy.context.view_layer.objects.active = o
    d = o.modifiers.new("lowpoly", "DECIMATE")
    d.ratio = RATIO[key]
    bpy.ops.object.modifier_apply(modifier=d.name)
    o.data.shade_smooth()          # PS1 lit by vertex (gouraud); the low triangle count gives the blocky shape
print("meshes after:", [(o.name, tris(o)) for o in meshes])

# ---------------------------------------------------------------- textures
for img in list(bpy.data.images):
    if img.name.lower().startswith("thumbnail"):
        bpy.data.images.remove(img); continue
    w, h = img.size
    if max(w, h) > TEX_MAX:
        k = TEX_MAX / max(w, h)
        img.scale(max(1, int(w * k)), max(1, int(h * k)))
        img.pack()

# ---------------------------------------------------------------- export
os.makedirs(os.path.dirname(os.path.abspath(DST)), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(DST), export_format="GLB", export_yup=True, export_apply=True,
                          export_animations=False, export_skins=False, export_morph=False)
print("wrote", DST, round(os.path.getsize(DST) / 2**20, 2), "MB")
