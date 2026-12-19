"""
Builds the completely rebuilt, feature-film-grade MUSEO Explorer AI Tutor character
in Blender 5.2 LTS and exports:
  - public/models/explorer-companion.glb (full rig, 9 morph targets, 10 baked NLA clips, embedded PBR maps)
  - public/images/explorer-portrait.png  (512x512 studio headshot matching the exact 3D model)

Run:
  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" --background --python scripts/build_explorer_hero.py
"""
from __future__ import annotations

import math
import pathlib
import sys

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

ROOT = pathlib.Path(r"C:\Users\DELL\Documents\museverse")
TEX_DIR = pathlib.Path(
    r"C:\Users\DELL\.gemini\antigravity\brain\0f20aaa7-1226-4ebb-9c65-3cf937cde67c\scratch\explorer_tex"
)
OUT_GLB = ROOT / "public" / "models" / "explorer-companion.glb"
OUT_PORTRAIT = ROOT / "public" / "images" / "explorer-portrait.png"


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def ensure_collection(name: str):
    if name in bpy.data.collections:
        return bpy.data.collections[name]
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    return col


def link_obj(obj, col):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)


def smooth_shade(obj) -> None:
    mesh = obj.data
    if hasattr(mesh, "polygons") and len(mesh.polygons):
        mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    mesh.update()


def set_bsdf(bsdf, name: str, val) -> None:
    if name in bsdf.inputs:
        bsdf.inputs[name].default_value = val


def load_img(filename: str, colorspace: str = "sRGB"):
    path = TEX_DIR / filename
    img = bpy.data.images.load(str(path), check_existing=True)
    img.colorspace_settings.name = colorspace
    try:
        img.pack()
    except Exception:
        pass
    return img


def srgb_ch(c: float) -> float:
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def srgb(r: float, g: float, b: float, a: float = 1.0):
    """Convert sRGB (0..1) into Blender linear RGBA."""
    return (srgb_ch(r), srgb_ch(g), srgb_ch(b), a)


def make_pbr_mat(
    name: str,
    color=(0.8, 0.8, 0.8, 1.0),
    metallic=0.0,
    roughness=0.5,
    albedo_tex=None,
    rough_tex=None,
    normal_tex=None,
    normal_strength=1.0,
    coat=0.0,
    coat_rough=0.1,
    sheen=0.0,
    alpha=1.0,
    emission=None,
    emission_strength=0.0,
):
    mat = bpy.data.materials.new(name=name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    set_bsdf(bsdf, "Base Color", color)
    set_bsdf(bsdf, "Metallic", metallic)
    set_bsdf(bsdf, "Roughness", roughness)
    set_bsdf(bsdf, "Coat Weight", coat)
    set_bsdf(bsdf, "Coat Roughness", coat_rough)
    set_bsdf(bsdf, "Sheen Weight", sheen)
    set_bsdf(bsdf, "Sheen Roughness", 0.72)
    set_bsdf(bsdf, "Alpha", alpha)
    if emission is not None and emission_strength > 0:
        set_bsdf(bsdf, "Emission Color", emission)
        set_bsdf(bsdf, "Emission Strength", emission_strength)

    if albedo_tex:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = load_img(albedo_tex, "sRGB")
        nt.links.new(t.outputs["Color"], bsdf.inputs["Base Color"])
        if alpha < 1.0 or albedo_tex == "museo_crest.png":
            nt.links.new(t.outputs["Alpha"], bsdf.inputs["Alpha"])

    if rough_tex:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = load_img(rough_tex, "Non-Color")
        nt.links.new(t.outputs["Color"], bsdf.inputs["Roughness"])

    if normal_tex:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = load_img(normal_tex, "Non-Color")
        nmap = nt.nodes.new("ShaderNodeNormalMap")
        nmap.inputs["Strength"].default_value = normal_strength
        nt.links.new(t.outputs["Color"], nmap.inputs["Color"])
        nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    if alpha < 1.0:
        if hasattr(mat, "blend_method"):
            mat.blend_method = "BLEND"
    return mat


def create_materials() -> dict:
    return {
        "Skin": make_pbr_mat(
            "Skin",
            color=srgb(0.89, 0.65, 0.50),
            roughness=0.58,
            albedo_tex="skin_hero.png",
            rough_tex="skin_roughness.png",
            normal_tex="skin_normal.png",
            normal_strength=0.22,
            sheen=0.04,
        ),
        "SkinPlain": make_pbr_mat(
            "SkinPlain",
            color=srgb(0.89, 0.64, 0.49),
            roughness=0.58,
            sheen=0.04,
        ),
        "NoseTip": make_pbr_mat(
            "NoseTip",
            color=srgb(0.90, 0.59, 0.44),
            roughness=0.46,
            coat=0.08,
            coat_rough=0.42,
        ),
        "Lip": make_pbr_mat(
            "Lip",
            color=srgb(0.72, 0.30, 0.23),
            roughness=0.38,
            coat=0.20,
            coat_rough=0.28,
        ),
        "MouthIn": make_pbr_mat(
            "MouthIn",
            color=srgb(0.22, 0.055, 0.06),
            roughness=0.88,
        ),
        "Tongue": make_pbr_mat(
            "Tongue",
            color=srgb(0.76, 0.30, 0.28),
            roughness=0.42,
            coat=0.18,
        ),
        "Teeth": make_pbr_mat(
            "Teeth",
            color=srgb(0.95, 0.92, 0.86),
            roughness=0.26,
            coat=0.34,
            coat_rough=0.16,
        ),
        "EyeIris": make_pbr_mat(
            "EyeIris",
            color=(1, 1, 1, 1),
            roughness=0.10,
            albedo_tex="iris_amber_hazel.png",
            coat=0.85,
            coat_rough=0.04,
        ),
        "Cornea": make_pbr_mat(
            "Cornea",
            color=(1.0, 1.0, 1.0, 1.0),
            roughness=0.02,
            coat=1.0,
            coat_rough=0.02,
            alpha=0.04,
        ),
        "Hair": make_pbr_mat(
            "Hair",
            color=srgb(0.28, 0.14, 0.07),
            roughness=0.38,
            albedo_tex="hair_strand.png",
            normal_tex="hair_strand_normal.png",
            normal_strength=0.28,
            sheen=0.06,
        ),
        "Lash": make_pbr_mat(
            "Lash",
            color=srgb(0.11, 0.055, 0.03),
            roughness=0.46,
        ),
        "Jacket": make_pbr_mat(
            "Jacket",
            color=srgb(0.76, 0.65, 0.47),
            roughness=0.82,
            albedo_tex="jacket_khaki.png",
            rough_tex="jacket_khaki_rough.png",
            normal_tex="jacket_khaki_normal.png",
            normal_strength=0.42,
            sheen=0.08,
        ),
        "Shirt": make_pbr_mat(
            "Shirt",
            color=srgb(0.95, 0.92, 0.85),
            roughness=0.78,
            normal_tex="jacket_khaki_normal.png",
            normal_strength=0.22,
            sheen=0.06,
        ),
        "Neckerchief": make_pbr_mat(
            "Neckerchief",
            color=srgb(0.76, 0.24, 0.09),  # Rich museum terracotta-rust silk!
            roughness=0.48,
            sheen=0.08,
            coat=0.06,
            coat_rough=0.42,
        ),
        "Hat": make_pbr_mat(
            "Hat",
            color=srgb(0.86, 0.80, 0.66),
            roughness=0.80,
            albedo_tex="hat_canvas.png",
            rough_tex="hat_canvas_rough.png",
            normal_tex="hat_canvas_normal.png",
            normal_strength=0.38,
            sheen=0.08,
        ),
        "Pants": make_pbr_mat(
            "Pants",
            color=srgb(0.28, 0.32, 0.24),
            roughness=0.84,
            albedo_tex="pants_olive.png",
            rough_tex="pants_olive_rough.png",
            normal_tex="pants_olive_normal.png",
            normal_strength=0.46,
            sheen=0.06,
        ),
        "Leather": make_pbr_mat(
            "Leather",
            color=srgb(0.40, 0.20, 0.085),
            roughness=0.42,
            albedo_tex="leather_saddle.png",
            rough_tex="leather_saddle_rough.png",
            normal_tex="leather_saddle_normal.png",
            normal_strength=0.65,
            coat=0.20,
            coat_rough=0.36,
        ),
        "LeatherDark": make_pbr_mat(
            "LeatherDark",
            color=srgb(0.17, 0.085, 0.038),
            roughness=0.38,
            albedo_tex="leather_espresso.png",
            rough_tex="leather_espresso_rough.png",
            normal_tex="leather_espresso_normal.png",
            normal_strength=0.72,
            coat=0.24,
            coat_rough=0.34,
        ),
        "Boot": make_pbr_mat(
            "Boot",
            color=srgb(0.32, 0.15, 0.06),
            roughness=0.36,
            albedo_tex="leather_saddle.png",
            rough_tex="leather_saddle_rough.png",
            normal_tex="leather_saddle_normal.png",
            normal_strength=0.70,
            coat=0.28,
            coat_rough=0.30,
        ),
        "Sole": make_pbr_mat(
            "Sole",
            color=srgb(0.11, 0.085, 0.068),
            roughness=0.88,
        ),
        "Lace": make_pbr_mat(
            "Lace",
            color=srgb(0.88, 0.74, 0.44),
            roughness=0.82,
        ),
        "Brass": make_pbr_mat(
            "Brass",
            color=srgb(0.88, 0.68, 0.22),
            metallic=0.95,
            roughness=0.20,
        ),
        "Bronze": make_pbr_mat(
            "Bronze",
            color=srgb(0.46, 0.30, 0.14),
            metallic=0.92,
            roughness=0.24,
        ),
        "Silver": make_pbr_mat(
            "Silver",
            color=srgb(0.85, 0.84, 0.82),
            metallic=0.96,
            roughness=0.16,
        ),
        "CamBody": make_pbr_mat(
            "CamBody",
            color=srgb(0.10, 0.10, 0.11),
            roughness=0.56,
            normal_tex="leather_espresso_normal.png",
            normal_strength=0.5,
        ),
        "CamLens": make_pbr_mat(
            "CamLens",
            color=srgb(0.10, 0.26, 0.44),
            metallic=0.12,
            roughness=0.05,
            coat=1.0,
            coat_rough=0.02,
        ),
        "ShutterRed": make_pbr_mat(
            "ShutterRed",
            color=srgb(0.78, 0.14, 0.10),
            metallic=0.32,
            roughness=0.26,
        ),
        "LensGlass": make_pbr_mat(
            "LensGlass",
            color=(0.92, 0.97, 1.0, 1.0),
            metallic=0.02,
            roughness=0.02,
            coat=1.0,
            coat_rough=0.02,
            alpha=0.035,
        ),
        "Feather": make_pbr_mat(
            "Feather",
            color=srgb(0.98, 0.78, 0.12),
            roughness=0.58,
            sheen=0.08,
        ),
        "Parchment": make_pbr_mat(
            "Parchment",
            color=srgb(0.93, 0.86, 0.69),
            roughness=0.86,
        ),
        "Crest": make_pbr_mat(
            "Crest",
            color=(1, 1, 1, 1),
            metallic=0.62,
            roughness=0.22,
            albedo_tex="museo_crest.png",
            coat=0.65,
            coat_rough=0.10,
        ),
    }


def set_active_uv(me, name: str = "UVMap"):
    if me.uv_layers:
        uv = me.uv_layers[0]
        uv.name = name
    else:
        uv = me.uv_layers.new(name=name)
    uv.active = True
    uv.active_render = True
    return uv


def add_box_uv(obj, scale=2.5) -> None:
    me = obj.data
    uv_layer = set_active_uv(me, "UVMap").data
    for poly in me.polygons:
        n = poly.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for li in poly.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            if az >= ax and az >= ay:
                uv_layer[li].uv = (v.x * scale + 0.5, v.y * scale + 0.5)
            elif ax >= ay:
                uv_layer[li].uv = (v.y * scale + 0.5, v.z * scale + 0.5)
            else:
                uv_layer[li].uv = (v.x * scale + 0.5, v.z * scale + 0.5)


def make_uv_sphere(name, radius, segs, rings, loc, scale, mat, col):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=radius, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    smooth_shade(obj)
    link_obj(obj, col)
    return obj


def make_cyl(name, r, depth, verts, loc, rot, mat, col):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    smooth_shade(obj)
    link_obj(obj, col)
    return obj


def make_bevel_box(name, size, loc, rot, mat, col, bevel_w=0.008, segs=3):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    mod = obj.modifiers.new("Bev", "BEVEL")
    mod.width = bevel_w
    mod.segments = segs
    bpy.ops.object.modifier_apply(modifier="Bev")
    obj.data.materials.append(mat)
    add_box_uv(obj, 3.0)
    smooth_shade(obj)
    link_obj(obj, col)
    return obj


def scale_verts(obj, sx: float, sy: float, sz: float) -> None:
    for v in obj.data.vertices:
        v.co.x *= sx
        v.co.y *= sy
        v.co.z *= sz
    obj.data.update()


def make_lathe(name, profile_rz, segs, loc, mat, col):
    """Creates a smooth closed surface of revolution from a list of (radius, z) tuples."""
    bm = bmesh.new()
    rings = []
    for r, z in profile_rz:
        ring = []
        for i in range(segs):
            a = (i / segs) * math.pi * 2.0
            ring.append(bm.verts.new((math.cos(a) * r, math.sin(a) * r, z)))
        rings.append(ring)
    for ri in range(len(rings) - 1):
        r0, r1 = rings[ri], rings[ri + 1]
        for i in range(segs):
            j = (i + 1) % segs
            bm.faces.new((r0[i], r0[j], r1[j], r1[i]))
    # Cap top & bottom
    if profile_rz[0][0] > 0.001:
        bm.faces.new(list(reversed(rings[0])))
    if profile_rz[-1][0] > 0.001:
        bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    obj.location = loc
    obj.data.materials.append(mat)
    add_box_uv(obj, 2.5)
    smooth_shade(obj)
    link_obj(obj, col)
    return obj


def make_tapered_curve(name, pts_r, mat, col, res_u=14, bevel_res=6):
    """Builds a sculpted tapered curve tube mesh (great for hair locks, eyebrows, lashes, laces, straps)."""
    cu = bpy.data.curves.new(name + "_cu", "CURVE")
    cu.dimensions = "3D"
    cu.resolution_u = res_u
    cu.bevel_depth = 1.0
    cu.bevel_resolution = bevel_res
    cu.fill_mode = "FULL"
    cu.use_fill_caps = True
    sp = cu.splines.new("NURBS")
    sp.points.add(len(pts_r) - 1)
    for i, (x, y, z, r) in enumerate(pts_r):
        sp.points[i].co = (x, y, z, 1.0)
        sp.points[i].radius = r
    sp.use_endpoint_u = True
    obj = bpy.data.objects.new(name, cu)
    link_obj(obj, col)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target="MESH")
    obj.select_set(False)
    obj.data.materials.append(mat)
    add_box_uv(obj, 4.0)
    smooth_shade(obj)
    return obj


def join_objects(objs, name, col):
    objs = [o for o in objs if o is not None]
    if not objs:
        return None
    if len(objs) == 1:
        objs[0].name = name
        link_obj(objs[0], col)
        return objs[0]
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    res = bpy.context.active_object
    res.name = name
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    link_obj(res, col)
    return res


def bind_uniform(obj, arm_obj, bone_name: str):
    vg = obj.vertex_groups.new(name=bone_name)
    idxs = [v.index for v in obj.data.vertices]
    if idxs:
        vg.add(idxs, 1.0, "REPLACE")
    mod = obj.modifiers.new("Armature", "ARMATURE")
    mod.object = arm_obj
    obj.parent = arm_obj


def bind_weighted(obj, arm_obj, weight_fn):
    groups = {}
    for v in obj.data.vertices:
        wco = obj.matrix_world @ v.co
        weights = weight_fn(wco)
        tot = sum(w for _, w in weights)
        if tot <= 1e-6:
            continue
        for bname, w in weights:
            if w <= 1e-4:
                continue
            if bname not in groups:
                groups[bname] = obj.vertex_groups.new(name=bname)
            groups[bname].add([v.index], w / tot, "REPLACE")
    mod = obj.modifiers.new("Armature", "ARMATURE")
    mod.object = arm_obj
    obj.parent = arm_obj


def smooth_step(a: float, b: float, x: float) -> float:
    t = max(0.0, min(1.0, (x - a) / max(1e-6, b - a)))
    return t * t * (3.0 - 2.0 * t)


# ─────────────────────────────────────────────────────────────────────────────
# 1. HERO HEAD SCULPT + 9 SHAPE KEY MORPHS + EYES / BROWS / MOUTH / HAIR / HAT
# ─────────────────────────────────────────────────────────────────────────────

def build_head(mats, col):
    hc = Vector((0.0, 0.0, 1.565))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=48, radius=1.0, location=(0, 0, 0))
    head = bpy.context.active_object
    head.name = "ExplorerHead"

    # Sculpt appealing Pixar proportions directly on unit sphere vertices
    for v in head.data.vertices:
        x, y, z = v.co.x, v.co.y, v.co.z
        # Base oval appeal skull
        sx = 0.238
        sy = 0.228
        sz = 0.256
        px = x * sx
        py = y * sy
        pz = z * sz

        # Slight cheek fullness lower-front + gently tapered jawline/chin
        front = max(0.0, -y)
        cheek_zone = math.exp(-((z + 0.14) / 0.34) ** 2) * math.exp(-((abs(x) - 0.56) / 0.36) ** 2) * front
        px += math.copysign(cheek_zone * 0.022, x)
        py -= cheek_zone * 0.020

        # Taper jaw cleanly toward chin
        if z < -0.25:
            t = smooth_step(-0.25, -0.95, z)
            px *= (1.0 - 0.26 * t)
            py *= (1.0 - 0.14 * t)
            # Subtle cute forward chin button
            chin = math.exp(-((x) / 0.28) ** 2) * math.exp(-((z + 0.72) / 0.20) ** 2) * front
            py -= chin * 0.016

        # Brow ridge framing eyes slightly
        brow = math.exp(-((z - 0.22) / 0.14) ** 2) * math.exp(-((x) / 0.65) ** 2) * front
        py -= brow * 0.012

        # Soft recessed orbital eye sockets (so eyeballs sit naturally INSIDE sockets!)
        for side in (-1.0, 1.0):
            ex = side * 0.40
            ez = 0.05
            d2 = ((x - ex) / 0.24) ** 2 + ((z - ez) / 0.22) ** 2
            socket = math.exp(-d2 * 1.4) * front
            py += socket * 0.032

        # Flatter back-of-head occiput balance
        if y > 0.3:
            py += (y - 0.3) * 0.018

        # Subtle mouth groove hollow (behind smiling lips)
        mg = math.exp(-((x) / 0.28) ** 2) * math.exp(-((z + 0.38) / 0.10) ** 2) * front
        py += mg * 0.014

        v.co = Vector((px, py, pz)) + hc

    # Front-projected clean UV map for ExplorerHead (matches skin_hero.png exactly!)
    me = head.data
    uv_layer = set_active_uv(me, "UVMap").data
    for poly in me.polygons:
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co - hc
            u = max(0.02, min(0.98, 0.5 + co.x / 0.52))
            vv = max(0.02, min(0.98, 0.5 + co.z / 0.54))
            uv_layer[li].uv = (u, vv)

    head.data.materials.append(mats["Skin"])
    smooth_shade(head)
    link_obj(head, col)

    # Sculpted upturned button nose with warm rose-kissed tip & subtle bridge
    nose_parts = []
    nose_main = make_uv_sphere(
        "NoseTip", 0.029, 24, 18, (0.0, -0.236, hc.z - 0.030), (1.06, 0.96, 0.80), mats["NoseTip"], col
    )
    nose_bridge = make_uv_sphere(
        "NoseBridge", 0.022, 18, 14, (0.0, -0.214, hc.z - 0.008), (0.72, 0.95, 1.55), mats["SkinPlain"], col
    )
    nose_bridge.rotation_euler = (0.32, 0, 0)
    ala_l = make_uv_sphere("AlaL", 0.015, 16, 12, (0.020, -0.222, hc.z - 0.038), (1.0, 0.9, 0.72), mats["NoseTip"], col)
    ala_r = make_uv_sphere("AlaR", 0.015, 16, 12, (-0.020, -0.222, hc.z - 0.038), (1.0, 0.9, 0.72), mats["NoseTip"], col)
    nose_parts.extend([nose_main, nose_bridge, ala_l, ala_r])

    # Sculpted cupped ears (outer helix + recessed inner ear)
    ear_parts = []
    for side in (-1.0, 1.0):
        ex = side * 0.235
        outer = make_uv_sphere(
            f"Ear_{'L' if side > 0 else 'R'}", 0.052, 20, 16, (ex, 0.015, hc.z - 0.015), (0.48, 0.78, 1.05), mats["SkinPlain"], col
        )
        outer.rotation_euler = (0.08, side * 0.14, side * 0.24)
        ear_parts.append(outer)
        inner = make_uv_sphere(
            f"EarIn_{'L' if side > 0 else 'R'}", 0.028, 14, 12, (ex + side * 0.014, 0.004, hc.z - 0.015), (0.35, 0.65, 0.85), mats["Lip"], col
        )
        inner.rotation_euler = (0.08, side * 0.14, side * 0.24)
        ear_parts.append(inner)

    # Join ears & nose cleanly onto head before adding shape keys
    head = join_objects([head] + nose_parts + ear_parts, "ExplorerHead", col)

    # Add 9 expressive facial shape keys
    sk_basis = head.shape_key_add(name="Basis")
    sk_names = ["smile", "cheek_puff", "jaw_open", "frown", "o_mouth", "brow_raise", "brow_frown", "blink_l", "blink_r"]
    keys = {n: head.shape_key_add(name=n) for n in sk_names}

    for i, vb in enumerate(sk_basis.data):
        co = vb.co
        lx = co.x - hc.x
        ly = co.y - hc.y
        lz = co.z - hc.z
        front = smooth_step(-0.04, -0.18, ly)

        # Smile: lift mouth corners outward + subtly plump cheeks
        mc = math.exp(-((abs(lx) - 0.068) / 0.052) ** 2) * math.exp(-((lz + 0.095) / 0.048) ** 2) * front
        keys["smile"].data[i].co = co + Vector((math.copysign(mc * 0.014, lx), -mc * 0.009, mc * 0.022))

        # Cheek puff
        cp = math.exp(-((abs(lx) - 0.118) / 0.072) ** 2) * math.exp(-((lz + 0.042) / 0.058) ** 2) * front
        keys["cheek_puff"].data[i].co = co + Vector((math.copysign(cp * 0.024, lx), -cp * 0.024, cp * 0.006))

        # Jaw open
        jo = smooth_step(-0.065, -0.22, lz) * math.exp(-(lx / 0.145) ** 2) * front
        keys["jaw_open"].data[i].co = co + Vector((0.0, jo * 0.010, -jo * 0.036))

        # Frown
        fr = math.exp(-((abs(lx) - 0.064) / 0.05) ** 2) * math.exp(-((lz + 0.098) / 0.042) ** 2) * front
        keys["frown"].data[i].co = co + Vector((0.0, 0.0, -fr * 0.018))

        # O mouth
        om = math.exp(-(lx / 0.09) ** 2) * math.exp(-((lz + 0.105) / 0.052) ** 2) * front
        keys["o_mouth"].data[i].co = co + Vector((-lx * om * 0.30, -om * 0.014, -om * 0.010))

        # Brow raise
        br = math.exp(-((lz - 0.088) / 0.052) ** 2) * math.exp(-(lx / 0.16) ** 2) * front
        keys["brow_raise"].data[i].co = co + Vector((0.0, -br * 0.005, br * 0.018))

        # Brow frown
        bf = math.exp(-((lz - 0.075) / 0.048) ** 2) * math.exp(-(lx / 0.10) ** 2) * front
        keys["brow_frown"].data[i].co = co + Vector((0.0, -bf * 0.006, -bf * 0.016))

        # Gentle blink cheek squeeze L/R
        for side, kname in ((1.0, "blink_l"), (-1.0, "blink_r")):
            bl = math.exp(-((lx - side * 0.092) / 0.058) ** 2) * math.exp(-((lz + 0.012) / 0.038) ** 2) * front
            keys[kname].data[i].co = co + Vector((0.0, -bl * 0.004, bl * 0.010))

    return head, hc


def build_eyes_and_face(hc: Vector, mats, col):
    eye_z = hc.z + 0.018
    eye_y = -0.184
    eye_dx = 0.092
    eye_r = 0.062

    objs = {}
    for side, tag in ((1.0, "L"), (-1.0, "R")):
        ex = side * eye_dx
        # Inner eyeball with planar front-facing iris UV mapping (LOCAL sphere coords!)
        eye = make_uv_sphere(f"Eye{tag}", eye_r, 36, 28, (ex, eye_y, eye_z), (1, 1, 1), mats["EyeIris"], col)
        me = eye.data
        uv_layer = set_active_uv(me, "UVMap").data
        for poly in me.polygons:
            for li in poly.loop_indices:
                d = me.vertices[me.loops[li].vertex_index].co
                if d.y < 0.015:
                    u = 0.5 + (d.x / eye_r) * 0.48
                    vv = 0.5 + (d.z / eye_r) * 0.48
                else:
                    u, vv = 0.04, 0.04
                uv_layer[li].uv = (max(0.01, min(0.99, u)), max(0.01, min(0.99, vv)))
        objs[f"Eye{tag}"] = eye

        # Crystal-clear glossy outer Cornea dome (specular glints without clouding irises!)
        cornea = make_uv_sphere(
            f"Cornea{tag}", eye_r * 1.036, 28, 22, (ex, eye_y - 0.002, eye_z), (1, 1, 1), mats["Cornea"], col
        )
        objs[f"Cornea{tag}"] = cornea

        # Sculpted upper eyelid hood resting cleanly on top hemisphere
        bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=16, radius=eye_r * 1.08, location=(ex, eye_y, eye_z))
        lid = bpy.context.active_object
        lid.name = f"Eyelid{tag}"
        bm = bmesh.new()
        bm.from_mesh(lid.data)
        to_del = [v for v in bm.verts if v.co.z < 0.002]
        bmesh.ops.delete(bm, geom=to_del, context="VERTS")
        bm.to_mesh(lid.data)
        bm.free()
        lid.rotation_euler = (-0.64, 0.0, 0.0)
        lid.data.materials.append(mats["SkinPlain"])
        smooth_shade(lid)
        link_obj(lid, col)
        objs[f"Eyelid{tag}"] = lid

        # Curved thick espresso upper eyelash ribbon attached to eyelid rim
        lash_pts = [
            (ex - side * 0.056, eye_y - 0.038, eye_z + 0.016, 0.0052),
            (ex - side * 0.025, eye_y - 0.058, eye_z + 0.034, 0.0080),
            (ex + side * 0.016, eye_y - 0.060, eye_z + 0.036, 0.0086),
            (ex + side * 0.054, eye_y - 0.036, eye_z + 0.022, 0.0066),
            (ex + side * 0.067, eye_y - 0.024, eye_z + 0.029, 0.0032),  # gentle winged tail!
        ]
        objs[f"Lash{tag}"] = make_tapered_curve(f"Lash{tag}", lash_pts, mats["Lash"], col)

        # Tapered sculpted eyebrow arch raised slightly so clearly visible above brass rims!
        brow_pts = [
            (ex - side * 0.044, eye_y - 0.038, eye_z + 0.080, 0.0108),
            (ex - side * 0.010, eye_y - 0.050, eye_z + 0.096, 0.0124),
            (ex + side * 0.028, eye_y - 0.044, eye_z + 0.096, 0.0104),
            (ex + side * 0.058, eye_y - 0.020, eye_z + 0.080, 0.0052),
        ]
        objs[f"Brow{tag}"] = make_tapered_curve(f"Brow{tag}", brow_pts, mats["Hair"], col)

    # Warm smiling closed lip curve (resting smile — clear rosy warmth!)
    smile_pts = [
        (-0.068, -0.200, hc.z - 0.086, 0.0054),
        (-0.034, -0.222, hc.z - 0.104, 0.0086),
        (0.000,  -0.228, hc.z - 0.109, 0.0098),
        (0.034,  -0.222, hc.z - 0.104, 0.0086),
        (0.068,  -0.200, hc.z - 0.086, 0.0054),
    ]
    objs["MouthSmile"] = make_tapered_curve("MouthSmile", smile_pts, mats["Lip"], col)

    # Sculpted dark Pixar D-smile oral cavity + tucked rosy tongue + lip rim!
    mouth_in = make_uv_sphere(
        "MouthOpen", 0.054, 24, 16, (0.0, -0.210, hc.z - 0.105), (1.16, 0.24, 0.66), mats["MouthIn"], col
    )
    # Flatten upper edge slightly to form a cheerful D-smile opening
    for v in mouth_in.data.vertices:
        if v.co.z > 0.015:
            v.co.z = 0.015 + (v.co.z - 0.015) * 0.20
    mouth_in.data.update()
    tongue = make_uv_sphere(
        "MouthTongue", 0.025, 16, 12, (0.0, -0.214, hc.z - 0.125), (1.12, 0.30, 0.34), mats["Tongue"], col
    )
    # Crisp soft rosy outer lip hugging the EXACT contour of the open D-smile
    lip_top = make_tapered_curve(
        "OpenLipTop",
        [(-0.060, -0.210, hc.z - 0.088, 0.0046), (-0.030, -0.232, hc.z - 0.085, 0.0056), (0.0, -0.237, hc.z - 0.084, 0.0060), (0.030, -0.232, hc.z - 0.085, 0.0056), (0.060, -0.210, hc.z - 0.088, 0.0046)],
        mats["Lip"], col,
    )
    lip_bot = make_tapered_curve(
        "OpenLipBot",
        [(-0.060, -0.208, hc.z - 0.092, 0.0046), (-0.044, -0.224, hc.z - 0.132, 0.0056), (0.0, -0.232, hc.z - 0.146, 0.0062), (0.044, -0.224, hc.z - 0.132, 0.0056), (0.060, -0.208, hc.z - 0.092, 0.0046)],
        mats["Lip"], col,
    )
    objs["MouthOpen"] = join_objects([mouth_in, tongue, lip_top, lip_bot], "MouthOpen", col)

    # Crisp curved upper ivory teeth arch clearly visible IN FRONT of dark mouth cavity!
    teeth_parts = []
    for k in range(-2, 3):
        tx = k * 0.0152
        ty = -0.237 + (abs(k) ** 1.4) * 0.0046
        tooth = make_uv_sphere(
            f"Tooth_{k}", 0.0108, 14, 10, (tx, ty, hc.z - 0.095), (1.12, 0.36, 0.84), mats["Teeth"], col
        )
        teeth_parts.append(tooth)
    objs["MouthTeeth"] = join_objects(teeth_parts, "MouthTeeth", col)

    # Tailored brushed-brass round spectacles (sleek optical frame centered right on eyes!)
    glass_parts = []
    g_r = 0.065
    g_y = -0.246
    g_z = eye_z + 0.004
    for side in (-1.0, 1.0):
        gx = side * eye_dx
        bpy.ops.mesh.primitive_torus_add(
            major_segments=40, minor_segments=14, major_radius=g_r, minor_radius=0.0058,
            location=(gx, g_y, g_z), rotation=(math.pi / 2, 0, 0)
        )
        rim = bpy.context.active_object
        rim.data.materials.append(mats["Brass"])
        smooth_shade(rim)
        glass_parts.append(rim)

        # Tiny sculpted lens disc (optical blue-gold glass sheen)
        disc = make_cyl(f"Lens_{side}", g_r * 0.93, 0.003, 32, (gx, g_y, g_z), (math.pi / 2, 0, 0), mats["LensGlass"], col)
        glass_parts.append(disc)

        # Subtle nose pad arm
        pad = make_uv_sphere(f"Pad_{side}", 0.007, 10, 8, (gx - side * g_r * 0.85, g_y + 0.015, g_z - 0.010), (0.7, 1.2, 1.5), mats["Brass"], col)
        glass_parts.append(pad)

        # Curved temple arm resting behind the sculpted ear
        t_pts = [
            (gx + side * g_r, g_y + 0.004, g_z + 0.008, 0.0042),
            (gx + side * (g_r + 0.044), g_y + 0.088, g_z + 0.012, 0.0040),
            (side * 0.228, -0.025, g_z + 0.008, 0.0038),
            (side * 0.230, 0.055, g_z - 0.018, 0.0036),
        ]
        glass_parts.append(make_tapered_curve(f"Temple_{side}", t_pts, mats["Bronze"], col))

    # Arched nose bridge connecting frames
    bridge_pts = [
        (-0.028, g_y, g_z + 0.006, 0.0048),
        (0.0, g_y - 0.012, g_z + 0.022, 0.0052),
        (0.028, g_y, g_z + 0.006, 0.0048),
    ]
    glass_parts.append(make_tapered_curve("Bridge", bridge_pts, mats["Brass"], col))
    objs["ExplorerGlasses"] = join_objects(glass_parts, "ExplorerGlasses", col)

    return objs


def build_hair(hc: Vector, mats, col):
    parts = []
    # Main textured inner hair cap wrapping crown/back/sides seamlessly
    cap = make_uv_sphere("HairCap", 0.252, 40, 28, (0.0, 0.024, hc.z + 0.045), (1.01, 0.99, 0.98), mats["Hair"], col)
    bm = bmesh.new()
    bm.from_mesh(cap.data)
    del_v = [v for v in bm.verts if (v.co.y < -0.06 and v.co.z < hc.z + 0.04) or v.co.z < hc.z - 0.14]
    bmesh.ops.delete(bm, geom=del_v, context="VERTS")
    bm.to_mesh(cap.data)
    bm.free()
    smooth_shade(cap)
    parts.append(cap)

    # Sleek, softly flowing layered comma bangs raised slightly so eyebrows peek above rims!
    bang_specs = [
        [(-0.19, -0.08, hc.z + 0.19, 0.036), (-0.14, -0.19, hc.z + 0.175, 0.034), (-0.07, -0.225, hc.z + 0.135, 0.020), (-0.02, -0.222, hc.z + 0.125, 0.009)],
        [(-0.10, -0.09, hc.z + 0.21, 0.040), (-0.03, -0.20, hc.z + 0.185, 0.036), (0.05,  -0.230, hc.z + 0.145, 0.022), (0.12, -0.215, hc.z + 0.125, 0.009)],
        [(0.02,  -0.10, hc.z + 0.20, 0.038), (0.11,  -0.195, hc.z + 0.175, 0.034), (0.175, -0.195, hc.z + 0.125, 0.020), (0.205, -0.16, hc.z + 0.095, 0.008)],
        [(0.12,  -0.06, hc.z + 0.19, 0.036), (0.20,  -0.135, hc.z + 0.145, 0.030), (0.23,  -0.115, hc.z + 0.075, 0.018), (0.22, -0.05, hc.z + 0.035, 0.008)],
        [(-0.16, -0.06, hc.z + 0.19, 0.036), (-0.22, -0.12, hc.z + 0.14, 0.030), (-0.235, -0.08, hc.z + 0.065, 0.018), (-0.22, -0.02, hc.z + 0.025, 0.008)],
        [(-0.04, -0.12, hc.z + 0.215, 0.034), (0.03, -0.205, hc.z + 0.19, 0.030), (0.10, -0.225, hc.z + 0.155, 0.016), (0.145, -0.208, hc.z + 0.132, 0.008)],
    ]
    for idx, pts in enumerate(bang_specs):
        parts.append(make_tapered_curve(f"Bang_{idx}", pts, mats["Hair"], col))

    # Sideburn tufts + layered nape locks peeking below hat back
    for side in (-1.0, 1.0):
        sb = [
            (side * 0.225, -0.02, hc.z + 0.06, 0.028),
            (side * 0.232, -0.05, hc.z - 0.02, 0.022),
            (side * 0.215, -0.07, hc.z - 0.08, 0.010),
        ]
        parts.append(make_tapered_curve(f"Sideburn_{side}", sb, mats["Hair"], col))

    for i in range(-4, 5):
        a = i * 0.32
        x0 = math.sin(a) * 0.22
        y0 = math.cos(a) * 0.22 + 0.02
        nape = [
            (x0, y0, hc.z + 0.02, 0.034),
            (x0 * 1.06, y0 * 1.08, hc.z - 0.09, 0.028),
            (x0 * 0.96, y0 * 1.04, hc.z - 0.16, 0.014),
        ]
        parts.append(make_tapered_curve(f"Nape_{i}", nape, mats["Hair"], col))

    return join_objects(parts, "ExplorerHair", col)


def build_hat(hc: Vector, mats, col):
    """
    Tailored museum field-curator safari fedora / pith hybrid:
    Graceful pinched crown, dipped front & curved brim, braided espresso leather hatband,
    brass side vents, MUSEO enamel crest badge, and tucked golden quill feather!
    """
    hz = hc.z + 0.152
    parts = []

    # Balanced curved adventurer brim (graceful downward sweep front & back, NOT lopsided!)
    segs = 56
    bm = bmesh.new()
    rings = []
    for ri, (rad, dz) in enumerate([(0.236, 0.010), (0.295, 0.002), (0.340, -0.012), (0.354, -0.018), (0.354, -0.034), (0.29, -0.018), (0.236, -0.008)]):
        ring = []
        for i in range(segs):
            a = (i / segs) * math.pi * 2.0
            ca, sa = math.cos(a), math.sin(a)
            rx = rad * 0.96
            ry = rad * 1.07
            dip = -0.022 * (sa ** 2) + 0.010 * (ca ** 2)
            tilt = -sa * 0.012
            ring.append(bm.verts.new((ca * rx, sa * ry, dz + dip + tilt)))
        rings.append(ring)
    for ri in range(len(rings) - 1):
        r0, r1 = rings[ri], rings[ri + 1]
        for i in range(segs):
            j = (i + 1) % segs
            bm.faces.new((r0[i], r0[j], r1[j], r1[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("HatBrim")
    bm.to_mesh(me)
    bm.free()
    brim = bpy.data.objects.new("HatBrim", me)
    brim.location = (0, 0.008, hz)
    brim.data.materials.append(mats["Hat"])
    add_box_uv(brim, 2.2)
    smooth_shade(brim)
    link_obj(brim, col)
    parts.append(brim)

    # Pinched teardrop crown with top crease
    crown = make_lathe(
        "HatCrown",
        [
            (0.246, -0.008), (0.244, 0.055), (0.232, 0.135),
            (0.205, 0.195), (0.155, 0.225), (0.04, 0.222),
        ],
        48,
        (0, 0.008, hz),
        mats["Hat"],
        col,
    )
    for v in crown.data.vertices:
        x, y, z = v.co.x, v.co.y, v.co.z
        v.co.y *= 1.12
        # Top center fedora dent
        if z > 0.18:
            dent = math.exp(-(x / 0.095) ** 2) * smooth_step(0.18, 0.226, z)
            v.co.z -= dent * 0.048
        # Front side pinches for classic adventurer silhouette
        if y < -0.02 and z > 0.07:
            pinch = math.exp(-((abs(x) - 0.145) / 0.075) ** 2) * smooth_step(0.07, 0.17, z) * smooth_step(-0.02, -0.18, y)
            v.co.x -= math.copysign(pinch * 0.044, x)
    crown.data.update()
    parts.append(crown)

    # Espresso leather hatband wrapping base of crown + antique brass buckle
    band = make_lathe(
        "HatBand",
        [(0.252, 0.002), (0.250, 0.050), (0.246, 0.050), (0.246, 0.002)],
        48,
        (0, 0.008, hz),
        mats["LeatherDark"],
        col,
    )
    scale_verts(band, 1.0, 1.12, 1.0)
    parts.append(band)

    # Brass side ventilation grommets
    for side in (-1.0, 1.0):
        for dy in (-0.032, 0.032):
            g = make_cyl(
                f"Vent_{side}_{dy}", 0.011, 0.014, 16,
                (side * 0.236, dy + 0.008, hz + 0.108), (0, math.pi / 2, 0), mats["Brass"], col
            )
            parts.append(g)

    # Crisp circular MUSEO #FFD400 enamel crest badge pinned to front crown!
    badge_rim = make_cyl("BadgeRim", 0.046, 0.014, 32, (0.0, -0.275, hz + 0.068), (math.pi / 2 - 0.14, 0, 0), mats["Brass"], col)
    badge_face = make_cyl("BadgeFace", 0.040, 0.016, 32, (0.0, -0.278, hz + 0.068), (math.pi / 2 - 0.14, 0, 0), mats["Crest"], col)
    # Front-planar UV on crest face
    bme = badge_face.data
    buv = set_active_uv(bme, "UVMap").data
    for poly in bme.polygons:
        for li in poly.loop_indices:
            co = bme.vertices[bme.loops[li].vertex_index].co
            buv[li].uv = (0.5 + co.x / 0.082, 0.5 + co.y / 0.082)
    parts.extend([badge_rim, badge_face])

    # Tucked museum curator golden quill feather on right hatband!
    quill_pts = [
        (0.242, -0.02, hz + 0.028, 0.006),
        (0.268, 0.055, hz + 0.105, 0.016),
        (0.278, 0.155, hz + 0.195, 0.018),
        (0.272, 0.235, hz + 0.245, 0.005),
    ]
    feather = make_tapered_curve("HatFeather", quill_pts, mats["Feather"], col)
    feather.scale = (0.52, 1.0, 1.0)
    parts.append(feather)

    hat = join_objects(parts, "ExplorerHat", col)
    # Subtle jaunty adventurer angle (balanced, never lopsided!)
    rot_m = Euler((-0.035, 0.022, 0.0)).to_matrix().to_4x4()
    pivot = Vector((0.0, 0.0, hz))
    for v in hat.data.vertices:
        v.co = pivot + (rot_m @ (v.co - pivot))
    hat.data.update()
    return hat


# ─────────────────────────────────────────────────────────────────────────────
# 2. HERO TORSO, COLLAR, NECKERCHIEF, JACKET, BELT, SATHEL, CAMERA & ARMS/LEGS
# ─────────────────────────────────────────────────────────────────────────────

def build_body_outfit_props(mats, col):
    objs = {}

    # Neck
    neck = make_cyl("Neck", 0.068, 0.13, 28, (0, 0.005, 1.305), (0, 0, 0), mats["SkinPlain"], col)
    objs["Neck"] = neck

    # Tailored Sandstone-Khaki Safari Field Jacket (flared skirt hem over olive trousers!)
    jacket_prof = [
        (0.228, 0.725),  # flared skirt hem
        (0.222, 0.805),
        (0.188, 0.915),  # pinched belted waist!
        (0.205, 1.035),
        (0.232, 1.165),  # proud heroic chest
        (0.220, 1.245),  # rounded shoulders
        (0.145, 1.280),
    ]
    jacket_body = make_lathe("JacketBody", jacket_prof, 40, (0, 0, 0), mats["Jacket"], col)
    scale_verts(jacket_body, 1.06, 0.78, 1.0)

    # Folded jacket lapels + center placket + 4 pleated bellows pockets + flaps + brass buttons
    j_parts = [jacket_body]
    for side in (-1.0, 1.0):
        # Chest bellows pockets
        j_parts.append(make_bevel_box(f"PocketU_{side}", (0.098, 0.036, 0.094), (side * 0.105, -0.156, 1.095), (0.06, side * 0.04, side * 0.12), mats["Jacket"], col, 0.009))
        j_parts.append(make_bevel_box(f"FlapU_{side}", (0.104, 0.042, 0.030), (side * 0.105, -0.162, 1.132), (0.10, side * 0.04, side * 0.12), mats["Jacket"], col, 0.007))
        j_parts.append(make_uv_sphere(f"BtnU_{side}", 0.011, 12, 10, (side * 0.106, -0.186, 1.128), (1, 0.55, 1), mats["Brass"], col))

        # Lower skirt cargo pockets
        j_parts.append(make_bevel_box(f"PocketL_{side}", (0.114, 0.042, 0.108), (side * 0.125, -0.162, 0.818), (-0.08, side * 0.08, side * 0.18), mats["Jacket"], col, 0.010))
        j_parts.append(make_bevel_box(f"FlapL_{side}", (0.120, 0.048, 0.032), (side * 0.124, -0.166, 0.862), (-0.06, side * 0.08, side * 0.18), mats["Jacket"], col, 0.007))
        j_parts.append(make_uv_sphere(f"BtnL_{side}", 0.011, 12, 10, (side * 0.126, -0.192, 0.858), (1, 0.55, 1), mats["Brass"], col))

        # Espresso leather shoulder epaulettes with brass buttons
        ep_pts = [
            (side * 0.112, 0.0, 1.280, 0.022),
            (side * 0.188, 0.0, 1.258, 0.024),
            (side * 0.238, 0.0, 1.224, 0.020),
        ]
        ep = make_tapered_curve(f"Ep_{side}", ep_pts, mats["LeatherDark"], col)
        ep.scale = (1.0, 1.35, 0.45)
        j_parts.append(ep)
        j_parts.append(make_uv_sphere(f"EpBtn_{side}", 0.012, 12, 10, (side * 0.126, -0.002, 1.290), (1, 1, 0.55), mats["Brass"], col))

        # Tailored folded lapel collars widened to showcase shirt + terracotta neckerchief!
        j_parts.append(make_bevel_box(f"Lapel_{side}", (0.064, 0.026, 0.112), (side * 0.088, -0.155, 1.216), (0.24, side * 0.24, -side * 0.50), mats["Jacket"], col, 0.008))

    # Front center brass jacket buttons
    for bz in (1.03, 0.96, 0.84, 0.77):
        j_parts.append(make_uv_sphere(f"FBtn_{bz}", 0.012, 12, 10, (0.0, -0.175 - (0.015 if bz < 0.9 else 0.004), bz), (1, 0.55, 1), mats["Brass"], col))

    # Crisp warm ivory shirt front triangle & collar (tucked sleekly below neckerchief)
    shirt_front = make_bevel_box("ShirtFront", (0.118, 0.036, 0.135), (0.0, -0.140, 1.214), (0.16, 0, 0), mats["Shirt"], col, 0.012)
    collar_l = make_bevel_box("CollarL", (0.056, 0.024, 0.056), (0.068, -0.124, 1.272), (0.22, 0.25, -0.35), mats["Shirt"], col, 0.008)
    collar_r = make_bevel_box("CollarR", (0.056, 0.024, 0.056), (-0.068, -0.124, 1.272), (0.22, -0.25, 0.35), mats["Shirt"], col, 0.008)
    objs["ExplorerShirt"] = join_objects([shirt_front, collar_l, collar_r], "ExplorerShirt", col)

    # Signature Museum Terracotta-Rust Silk Neckerchief + Brass Woggle Slide (boldly visible IN FRONT!)
    scarf_ring = make_tapered_curve(
        "ScarfLoop",
        [
            (-0.092, -0.02, 1.272, 0.024),
            (-0.072, -0.132, 1.238, 0.028),
            (0.0, -0.176, 1.212, 0.032),
            (0.072, -0.132, 1.238, 0.028),
            (0.092, -0.02, 1.272, 0.024),
        ],
        mats["Neckerchief"], col,
    )
    scarf_tail1 = make_tapered_curve(
        "ScarfT1",
        [(0.0, -0.184, 1.202, 0.022), (-0.032, -0.200, 1.132, 0.024), (-0.052, -0.206, 1.070, 0.012)],
        mats["Neckerchief"], col,
    )
    scarf_tail2 = make_tapered_curve(
        "ScarfT2",
        [(0.0, -0.184, 1.202, 0.022), (0.036, -0.202, 1.138, 0.023), (0.058, -0.208, 1.080, 0.012)],
        mats["Neckerchief"], col,
    )
    woggle = make_cyl("Woggle", 0.026, 0.028, 22, (0.0, -0.188, 1.198), (0.28, 0, 0), mats["Brass"], col)
    objs["ExplorerScarf"] = join_objects([scarf_ring, scarf_tail1, scarf_tail2, woggle], "ExplorerScarf", col)

    # Wide saddle-leather waist belt + antique-brass roller buckle + keeper loops
    belt = make_lathe(
        "WaistBelt",
        [(0.194, 0.892), (0.208, 0.892), (0.208, 0.946), (0.194, 0.946)],
        40,
        (0, 0, 0),
        mats["LeatherDark"],
        col,
    )
    scale_verts(belt, 1.07, 0.80, 1.0)
    buckle = make_bevel_box("BeltBuckle", (0.088, 0.028, 0.072), (0.0, -0.168, 0.919), (0, 0, 0), mats["Brass"], col, 0.008)
    buckle_in = make_bevel_box("BeltBuckleIn", (0.052, 0.032, 0.040), (0.0, -0.170, 0.919), (0, 0, 0), mats["LeatherDark"], col, 0.004)
    belt_pin = make_cyl("BeltPin", 0.007, 0.056, 10, (0.0, -0.184, 0.919), (0, 0, 0), mats["Brass"], col)

    # Cross-body saddle leather satchel strap + studs
    strap_pts = [
        (-0.185, -0.02, 1.258, 0.018),
        (-0.12, -0.168, 1.155, 0.018),
        (0.02, -0.184, 1.028, 0.018),
        (0.182, -0.145, 0.912, 0.018),
        (0.258, -0.02, 0.822, 0.018),
        (0.205, 0.148, 0.945, 0.018),
        (0.02, 0.184, 1.075, 0.018),
        (-0.155, 0.125, 1.205, 0.018),
        (-0.185, -0.02, 1.258, 0.018),
    ]
    strap = make_tapered_curve("CrossStrap", strap_pts, mats["Leather"], col)
    strap_buckle = make_bevel_box("StrapBuckle", (0.040, 0.022, 0.034), (-0.072, -0.176, 1.132), (0.08, 0.42, -0.58), mats["Brass"], col, 0.005)
    objs["ExplorerJacket"] = join_objects(j_parts, "ExplorerJacket", col)
    objs["ExplorerTrim"] = join_objects([belt, buckle, buckle_in, belt_pin, strap, strap_buckle], "ExplorerTrim", col)

    # Structured Saddle-Leather Field Satchel (LEFT hip x=+0.265) with peeking parchment scroll!
    sat_parts = [
        make_bevel_box("SatBody", (0.135, 0.215, 0.185), (0.275, 0.025, 0.785), (0.06, -0.12, 0.08), mats["Leather"], col, 0.022),
        make_bevel_box("SatFlap", (0.148, 0.228, 0.112), (0.282, 0.022, 0.835), (0.06, -0.12, 0.08), mats["LeatherDark"], col, 0.020),
    ]
    for dy in (-0.055, 0.055):
        sat_parts.append(make_bevel_box(f"SatS_{dy}", (0.028, 0.026, 0.115), (0.348, 0.025 + dy, 0.790), (0.06, -0.12, 0.08), mats["LeatherDark"], col, 0.005))
        sat_parts.append(make_bevel_box(f"SatB_{dy}", (0.034, 0.032, 0.030), (0.352, 0.025 + dy, 0.750), (0.06, -0.12, 0.08), mats["Brass"], col, 0.004))
    # Peeking parchment scroll map inside side pocket
    scroll = make_cyl("ScrollMap", 0.028, 0.165, 20, (0.282, 0.115, 0.892), (0.35, 0.18, 0.1), mats["Parchment"], col)
    sat_parts.append(scroll)
    objs["ExplorerSatchel"] = join_objects(sat_parts, "ExplorerSatchel", col)

    # Vintage Leica-Style Rangefinder Camera (tucked snug against RIGHT hip x=-0.238)
    cam_parts = [
        make_bevel_box("CamBody", (0.112, 0.058, 0.078), (-0.238, -0.095, 0.852), (0.06, 0.16, 0.34), mats["CamBody"], col, 0.010),
        make_bevel_box("CamTop", (0.114, 0.060, 0.024), (-0.238, -0.095, 0.886), (0.06, 0.16, 0.34), mats["Silver"], col, 0.006),
        make_cyl("CamBarrel", 0.028, 0.044, 28, (-0.252, -0.132, 0.846), (math.pi / 2 + 0.06, 0, 0.34), mats["Brass"], col),
        make_cyl("CamGlass", 0.022, 0.048, 24, (-0.253, -0.134, 0.846), (math.pi / 2 + 0.06, 0, 0.34), mats["CamLens"], col),
        make_cyl("Shutter", 0.010, 0.015, 16, (-0.210, -0.100, 0.902), (0.06, 0.16, 0.34), mats["ShutterRed"], col),
        make_cyl("Dial", 0.013, 0.015, 16, (-0.264, -0.082, 0.902), (0.06, 0.16, 0.34), mats["Silver"], col),
    ]
    objs["ExplorerCamera"] = join_objects(cam_parts, "ExplorerCamera", col)

    # Articulated Arms with SEAMLESS rounded deltoid shoulder caps + Rolled Cuffs + 5-Finger Hands
    for side, tag in ((1.0, "L"), (-1.0, "R")):
        sh = Vector((side * 0.216, 0.0, 1.198))
        el = Vector((side * 0.278, -0.008, 1.005))
        wr = Vector((side * 0.296, -0.028, 0.822))

        shoulder_cap = make_uv_sphere(f"ShoulderCap_{tag}", 0.088, 24, 18, (side * 0.198, 0.0, 1.192), (1.02, 0.96, 1.02), mats["Jacket"], col)
        sleeve = make_tapered_curve(
            f"Sleeve_{tag}",
            [(side * 0.196, 0.0, 1.190, 0.086), ((sh.x + el.x) * 0.5, -0.002, (sh.z + el.z) * 0.5, 0.080), (el.x, el.y, el.z + 0.02, 0.075)],
            mats["Jacket"], col,
        )
        cuff = make_cyl(f"Cuff_{tag}", 0.075, 0.042, 24, (el.x, el.y, el.z + 0.018), (0.08, -side * 0.22, 0), mats["Shirt"], col)
        forearm = make_tapered_curve(
            f"ForeArm_{tag}",
            [(el.x, el.y, el.z + 0.005, 0.056), ((el.x + wr.x) * 0.5, (el.y + wr.y) * 0.5, (el.z + wr.z) * 0.5, 0.048), (wr.x, wr.y, wr.z, 0.040)],
            mats["SkinPlain"], col,
        )
        # Sculpted palm + thumb + 4 curled fingers
        palm = make_uv_sphere(f"Palm_{tag}", 0.044, 18, 14, (wr.x, wr.y - 0.006, wr.z - 0.042), (0.72, 1.05, 1.15), mats["SkinPlain"], col)
        fingers = [palm]
        thumb = make_tapered_curve(
            f"Thumb_{tag}",
            [(wr.x - side * 0.024, wr.y - 0.028, wr.z - 0.036, 0.015), (wr.x - side * 0.036, wr.y - 0.056, wr.z - 0.068, 0.012)],
            mats["SkinPlain"], col,
        )
        fingers.append(thumb)
        for fi, fy in enumerate((-0.028, -0.008, 0.012, 0.030)):
            fl = 0.058 if fi in (1, 2) else 0.048
            f_pts = [
                (wr.x, wr.y + fy, wr.z - 0.072, 0.0125),
                (wr.x - side * 0.008, wr.y + fy * 1.08, wr.z - 0.072 - fl * 0.55, 0.0110),
                (wr.x - side * 0.020, wr.y + fy * 1.10, wr.z - 0.072 - fl, 0.0088),
            ]
            fingers.append(make_tapered_curve(f"Fing_{tag}_{fi}", f_pts, mats["SkinPlain"], col))

        objs[f"ExplorerArm_{tag}"] = join_objects([shoulder_cap, sleeve, cuff, forearm] + fingers, f"ExplorerArm_{tag}", col)

    # Hero Field-Olive Trousers + Expedition Lace-Up Boots!
    for side, tag in ((1.0, "L"), (-1.0, "R")):
        lx = side * 0.118
        leg = make_lathe(
            f"Leg_{tag}",
            [
                (0.088, 0.255),  # tucked ankle cuff
                (0.106, 0.340),  # bloused calf!
                (0.098, 0.485),  # knee taper
                (0.112, 0.635),  # athletic thigh
                (0.118, 0.790),
            ],
            28,
            (lx, 0, 0),
            mats["Pants"],
            col,
        )
        # Rolled cuff band above boot
        cuff_b = make_cyl(f"LegCuff_{tag}", 0.094, 0.040, 24, (lx, 0, 0.268), (0, 0, 0), mats["Pants"], col)
        # Hip cargo pocket on outer thigh
        cpk = make_bevel_box(f"CargoP_{tag}", (0.036, 0.110, 0.115), (lx + side * 0.106, 0.0, 0.635), (0, 0, 0), mats["Pants"], col, 0.010)

        # Hero Boot: Rounded sculpted Vibram sole matching vamp + rounded toe cap + eyelets + laces!
        sole_front = make_uv_sphere(f"SoleF_{tag}", 0.082, 22, 12, (lx, -0.105, 0.026), (0.94, 1.48, 0.34), mats["Sole"], col)
        sole_mid = make_bevel_box(f"SoleM_{tag}", (0.138, 0.165, 0.038), (lx, -0.035, 0.020), (0, 0, 0), mats["Sole"], col, 0.016, 4)
        heel = make_uv_sphere(f"Heel_{tag}", 0.076, 20, 12, (lx, 0.038, 0.022), (0.90, 0.96, 0.36), mats["Sole"], col)
        welt = make_uv_sphere(f"Welt_{tag}", 0.080, 22, 10, (lx, -0.068, 0.044), (0.96, 1.82, 0.16), mats["LeatherDark"], col)
        upper = make_uv_sphere(f"BootUp_{tag}", 0.084, 24, 16, (lx, -0.046, 0.102), (0.88, 1.48, 0.72), mats["Boot"], col)
        toecap = make_uv_sphere(f"ToeCap_{tag}", 0.073, 20, 14, (lx, -0.138, 0.090), (0.96, 1.02, 0.76), mats["LeatherDark"], col)
        shaft = make_cyl(f"Shaft_{tag}", 0.082, 0.164, 24, (lx, 0.008, 0.184), (0, 0, 0), mats["Boot"], col)
        collar_pad = make_cyl(f"BootPad_{tag}", 0.090, 0.038, 24, (lx, 0.008, 0.252), (0, 0, 0), mats["Leather"], col)

        boot_parts = [leg, cuff_b, cpk, sole_front, sole_mid, heel, welt, upper, toecap, shaft, collar_pad]
        # Brass speed-hook eyelets & crisscrossed cotton laces
        for li in range(4):
            lz = 0.148 + li * 0.026
            ly = -0.082 + li * 0.005
            for es in (-1.0, 1.0):
                boot_parts.append(make_uv_sphere(f"Eye_{tag}_{li}_{es}", 0.008, 10, 8, (lx + es * 0.038, ly, lz), (1, 0.65, 1), mats["Brass"], col))
            l1 = make_tapered_curve(f"LcA_{tag}_{li}", [(lx - 0.036, ly - 0.004, lz, 0.0055), (lx + 0.036, ly - 0.004, lz + 0.020, 0.0055)], mats["Lace"], col)
            l2 = make_tapered_curve(f"LcB_{tag}_{li}", [(lx + 0.036, ly - 0.004, lz, 0.0055), (lx - 0.036, ly - 0.004, lz + 0.020, 0.0055)], mats["Lace"], col)
            boot_parts.extend([l1, l2])

        # Pelvis hip connector on first leg join so trousers have zero gap
        if side > 0:
            hips = make_uv_sphere("PelvisCap", 0.198, 28, 18, (0, 0, 0.775), (1.06, 0.78, 0.56), mats["Pants"], col)
            boot_parts.append(hips)

        objs[f"ExplorerLeg_{tag}"] = join_objects(boot_parts, f"ExplorerLeg_{tag}", col)

    return objs


# ─────────────────────────────────────────────────────────────────────────────
# 3. ARMATURE (EXACT ExplorerGLBStage.tsx BONE NAMES!) + ANALYTIC SKINNING
# ─────────────────────────────────────────────────────────────────────────────

def build_armature(hc: Vector, col):
    arm_data = bpy.data.armatures.new("ExplorerRigData")
    arm = bpy.data.objects.new("ExplorerRig", arm_data)
    link_obj(arm, col)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")
    eb = arm_data.edit_bones

    def add_bone(name, head, tail, parent=None, connect=False):
        b = eb.new(name)
        b.head = Vector(head)
        b.tail = Vector(tail)
        if parent:
            b.parent = eb[parent]
            b.use_connect = connect
        return b

    add_bone("Root", (0, 0, 0), (0, 0, 0.25))
    add_bone("Pelvis", (0, 0, 0.78), (0, 0, 0.94), "Root")
    add_bone("CameraHip", (-0.27, -0.055, 0.85), (-0.27, -0.055, 0.96), "Pelvis")
    add_bone("Satchel", (0.28, 0.025, 0.80), (0.28, 0.025, 0.94), "Pelvis")
    add_bone("Spine", (0, 0, 0.94), (0, 0, 1.09), "Pelvis", True)
    add_bone("Chest", (0, 0, 1.09), (0, 0, 1.25), "Spine", True)
    add_bone("Neck", (0, 0, 1.25), (0, 0, 1.35), "Chest", True)
    add_bone("Head", (0, 0, 1.35), (0, 0, 1.82), "Neck", True)

    eye_z = hc.z + 0.016
    add_bone("BrowBoneL", (0.092, -0.215, eye_z + 0.082), (0.092, -0.215, eye_z + 0.14), "Head")
    add_bone("BrowBoneR", (-0.092, -0.215, eye_z + 0.082), (-0.092, -0.215, eye_z + 0.14), "Head")
    add_bone("EyeL", (0.092, -0.172, eye_z), (0.092, -0.23, eye_z), "Head")
    add_bone("EyeR", (-0.092, -0.172, eye_z), (-0.092, -0.23, eye_z), "Head")
    add_bone("EyelidBoneL", (0.092, -0.172, eye_z), (0.092, -0.22, eye_z + 0.03), "Head")
    add_bone("EyelidBoneR", (-0.092, -0.172, eye_z), (-0.092, -0.22, eye_z + 0.03), "Head")
    add_bone("Hat", (0, 0.01, hc.z + 0.16), (0, 0.01, hc.z + 0.42), "Head")
    add_bone("MouthBone", (0, -0.21, hc.z - 0.10), (0, -0.21, hc.z - 0.04), "Head")
    add_bone("TeethBone", (0, -0.22, hc.z - 0.088), (0, -0.22, hc.z - 0.04), "Head")

    for side, tag in ((1.0, "L"), (-1.0, "R")):
        add_bone(f"UpperArm{tag}", (side * 0.236, 0, 1.215), (side * 0.286, -0.008, 1.005), "Chest")
        add_bone(f"ForeArm{tag}", (side * 0.286, -0.008, 1.005), (side * 0.302, -0.028, 0.822), f"UpperArm{tag}", True)
        add_bone(f"Hand{tag}", (side * 0.302, -0.028, 0.822), (side * 0.302, -0.028, 0.69), f"ForeArm{tag}", True)

        add_bone(f"Thigh{tag}", (side * 0.118, 0, 0.78), (side * 0.118, 0, 0.48), "Pelvis")
        add_bone(f"Shin{tag}", (side * 0.118, 0, 0.48), (side * 0.118, 0, 0.14), f"Thigh{tag}", True)
        add_bone(f"Foot{tag}", (side * 0.118, 0, 0.14), (side * 0.118, -0.18, 0.04), f"Shin{tag}", True)

    bpy.ops.object.mode_set(mode="OBJECT")
    return arm


def bind_all(arm, head, face_objs, hair, hat, body_objs):
    # Head & face exact bone bindings (zero warping!)
    bind_uniform(head, arm, "Head")
    bind_uniform(hair, arm, "Head")
    bind_uniform(hat, arm, "Hat")
    bind_uniform(face_objs["ExplorerGlasses"], arm, "Head")
    bind_uniform(face_objs["EyeL"], arm, "EyeL")
    bind_uniform(face_objs["CorneaL"], arm, "EyeL")
    bind_uniform(face_objs["EyeR"], arm, "EyeR")
    bind_uniform(face_objs["CorneaR"], arm, "EyeR")
    bind_uniform(face_objs["EyelidL"], arm, "EyelidBoneL")
    bind_uniform(face_objs["LashL"], arm, "EyelidBoneL")
    bind_uniform(face_objs["EyelidR"], arm, "EyelidBoneR")
    bind_uniform(face_objs["LashR"], arm, "EyelidBoneR")
    bind_uniform(face_objs["BrowL"], arm, "BrowBoneL")
    bind_uniform(face_objs["BrowR"], arm, "BrowBoneR")
    bind_uniform(face_objs["MouthSmile"], arm, "Head")
    bind_uniform(face_objs["MouthOpen"], arm, "MouthBone")
    bind_uniform(face_objs["MouthTeeth"], arm, "TeethBone")

    # Neck & torso smooth vertical spine blend
    bind_uniform(body_objs["Neck"], arm, "Neck")
    bind_uniform(body_objs["ExplorerShirt"], arm, "Chest")
    bind_uniform(body_objs["ExplorerScarf"], arm, "Chest")
    bind_uniform(body_objs["ExplorerSatchel"], arm, "Satchel")
    bind_uniform(body_objs["ExplorerCamera"], arm, "CameraHip")

    def torso_w(p: Vector):
        z = p.z
        w_pel = 1.0 - smooth_step(0.86, 1.00, z)
        w_sp = smooth_step(0.86, 1.00, z) * (1.0 - smooth_step(1.04, 1.16, z))
        w_ch = smooth_step(1.04, 1.16, z)
        return [("Pelvis", w_pel), ("Spine", w_sp), ("Chest", w_ch)]

    bind_weighted(body_objs["ExplorerJacket"], arm, torso_w)
    bind_weighted(body_objs["ExplorerTrim"], arm, torso_w)

    for tag in ("L", "R"):
        def arm_w(p: Vector, t=tag):
            z = p.z
            w_u = smooth_step(0.95, 1.07, z)
            w_f = smooth_step(0.79, 0.87, z) * (1.0 - w_u)
            w_h = 1.0 - smooth_step(0.79, 0.87, z)
            return [(f"UpperArm{t}", w_u), (f"ForeArm{t}", w_f), (f"Hand{t}", w_h)]

        bind_weighted(body_objs[f"ExplorerArm_{tag}"], arm, arm_w)

        def leg_w(p: Vector, t=tag):
            z = p.z
            w_pel = smooth_step(0.73, 0.82, z)
            w_th = smooth_step(0.44, 0.56, z) * (1.0 - w_pel)
            w_sh = smooth_step(0.14, 0.24, z) * (1.0 - smooth_step(0.44, 0.56, z))
            w_ft = 1.0 - smooth_step(0.14, 0.24, z)
            return [("Pelvis", w_pel), (f"Thigh{t}", w_th), (f"Shin{t}", w_sh), (f"Foot{t}", w_ft)]

        bind_weighted(body_objs[f"ExplorerLeg_{tag}"], arm, leg_w)


# ─────────────────────────────────────────────────────────────────────────────
# 4. 10 WEIGHTY, APPEALING BAKED NLA ANIMATIONS (INCLUDING TRUE 'Sit'!)
# ─────────────────────────────────────────────────────────────────────────────

def set_interp_bezier(action) -> None:
    # Works on both legacy actions and Blender 5.x slotted channelbag actions
    try:
        if hasattr(action, "fcurves"):
            for fc in action.fcurves:
                for kp in fc.keyframe_points:
                    kp.interpolation = "BEZIER"
    except Exception:
        pass
    try:
        for layer in action.layers:
            for strip in layer.strips:
                for cb in strip.channelbags:
                    for fc in cb.fcurves:
                        for kp in fc.keyframe_points:
                            kp.interpolation = "BEZIER"
    except Exception:
        pass


def reset_pose(pbones) -> None:
    for b in pbones:
        b.rotation_mode = "XYZ"
        b.rotation_euler = (0, 0, 0)
        b.location = (0, 0, 0)
        b.scale = (1, 1, 1)


def key_all(pbones, frame: int) -> None:
    for b in pbones:
        b.keyframe_insert(data_path="rotation_euler", frame=frame)
        b.keyframe_insert(data_path="location", frame=frame)
        b.keyframe_insert(data_path="scale", frame=frame)


def build_animations(arm) -> None:
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="POSE")
    pb = arm.pose.bones
    arm.animation_data_create()

    def make_clip(name: str, end_frame: int, pose_fn):
        act = bpy.data.actions.new(name=name)
        arm.animation_data.action = act
        step = 6 if end_frame >= 48 else 4
        frames = list(range(1, end_frame, step)) + [end_frame]
        for f in frames:
            t = (f - 1) / max(1, end_frame - 1)
            reset_pose(pb)
            pose_fn(pb, t)
            key_all(pb, f)
        set_interp_bezier(act)
        track = arm.animation_data.nla_tracks.new()
        track.name = name
        strip = track.strips.new(name, 1, act)
        strip.action_frame_start = 1
        strip.action_frame_end = end_frame
        strip.mute = True
        arm.animation_data.action = None

    # Helper converting WORLD-space (dx, dy, dz) offset -> bone-local location cleanly!
    def set_world_loc(pbone, wx: float, wy: float, wz: float):
        mat3 = pbone.bone.matrix_local.to_3x3().inverted()
        pbone.location = mat3 @ Vector((wx, wy, wz))

    # Helper converting desired world-space tilt (rx about +X, ry about +Y, rz about +Z) -> bone-local XYZ euler!
    # In Blender (-Y forward, +Z up): rx < 0 swings a downward limb FORWARD (-Y)!
    def set_world_rot(pbone, rx: float, ry: float, rz: float):
        m_loc = pbone.bone.matrix_local.to_3x3()
        w_rot = Euler((rx, ry, rz), "XYZ").to_matrix()
        l_rot = m_loc.inverted() @ w_rot @ m_loc
        pbone.rotation_euler = l_rot.to_euler("XYZ")

    # 1. Idle — heroic contrapposto stance (subtle hip shift, breathing, head tilt, zero stiff A-pose!)
    def pose_idle(p, t):
        w = math.sin(t * math.tau)
        w2 = math.sin(t * math.tau * 2.0)
        set_world_loc(p["Pelvis"], 0.012 * w, 0.0, 0.008 * w2)
        set_world_rot(p["Pelvis"], 0.0, 0.025 + 0.012 * w, 0.05)
        set_world_rot(p["Spine"], -0.02, -0.02, -0.03)
        set_world_rot(p["Chest"], -0.015 * w2, -0.012 * w, -0.03)
        set_world_rot(p["Head"], 0.02 + 0.02 * w2, 0.03 * w, 0.04)
        set_world_rot(p["UpperArmL"], -0.08 + 0.03 * w, 0.0, -0.10)
        set_world_rot(p["ForeArmL"], -0.28 + 0.04 * w, 0.0, 0.0)
        set_world_rot(p["UpperArmR"], 0.08 - 0.02 * w, 0.0, 0.12)
        set_world_rot(p["ForeArmR"], -0.34 + 0.03 * w, 0.0, 0.0)
        set_world_rot(p["ThighL"], -0.04, 0.0, -0.04)
        set_world_rot(p["ShinL"], 0.06, 0.0, 0.0)
        set_world_rot(p["ThighR"], 0.04, 0.0, 0.04)
        set_world_rot(p["ShinR"], 0.02, 0.0, 0.0)

    # 2. Wave — joyful sweeping greet (character left arm raised OUT & UP!)
    def pose_wave(p, t):
        sw = math.sin(t * math.tau * 2.0)
        lift = math.sin(min(1.0, t * 1.1) * math.pi)
        set_world_rot(p["Spine"], 0.0, 0.0, -0.05 * lift)
        set_world_rot(p["Chest"], -0.04, 0.0, -0.06 * lift)
        set_world_rot(p["Head"], -0.04, 0.0, 0.06 * sw * 0.4)
        set_world_rot(p["UpperArmL"], -0.32, -2.18, 0.22 * sw)
        set_world_rot(p["ForeArmL"], -0.18, -0.45 - 0.35 * sw, 0.0)
        set_world_rot(p["HandL"], 0.0, -0.25 * sw, 0.0)
        set_world_rot(p["UpperArmR"], -0.08, 0.12, 0.0)
        set_world_rot(p["ForeArmR"], -0.32, 0.0, 0.0)

    # 3. Salute — crisp jaunty brim-tip salute with clean clearance!
    def pose_salute(p, t):
        env = math.sin(t * math.pi)
        set_world_rot(p["Chest"], -0.04 * env, 0.0, 0.04 * env)
        set_world_rot(p["Head"], -0.03 * env, -0.04 * env, 0.04 * env)
        set_world_rot(p["UpperArmL"], -1.35 * env, -0.48 * env, 0.0)
        set_world_rot(p["ForeArmL"], -1.45 * env, 0.55 * env, 0.0)
        set_world_rot(p["UpperArmR"], -0.08, 0.12, 0.0)
        set_world_rot(p["ForeArmR"], -0.32, 0.0, 0.0)

    # 4. Walk — energetic bouncy expedition stride
    def pose_walk(p, t):
        ph = t * math.tau
        s = math.sin(ph)
        c = math.cos(ph)
        set_world_loc(p["Pelvis"], 0.0, 0.0, 0.040 * abs(s))
        set_world_rot(p["Pelvis"], 0.04, 0.06 * s, 0.12 * s)
        set_world_rot(p["Spine"], -0.04, -0.05 * s, -0.09 * s)
        set_world_rot(p["Head"], 0.02, 0.0, 0.0)
        set_world_rot(p["ThighL"], -0.56 * s, 0.0, -0.02)
        set_world_rot(p["ShinL"], max(0.0, -c) * 0.68, 0.0, 0.0)
        set_world_rot(p["FootL"], 0.24 * s, 0.0, 0.0)
        set_world_rot(p["ThighR"], 0.56 * s, 0.0, 0.02)
        set_world_rot(p["ShinR"], max(0.0, c) * 0.68, 0.0, 0.0)
        set_world_rot(p["FootR"], -0.24 * s, 0.0, 0.0)
        set_world_rot(p["UpperArmL"], 0.48 * s, 0.0, -0.08)
        set_world_rot(p["ForeArmL"], -0.45, 0.0, 0.0)
        set_world_rot(p["UpperArmR"], -0.48 * s, 0.0, 0.08)
        set_world_rot(p["ForeArmR"], -0.45, 0.0, 0.0)

    # 5. Think — pondering curator hand cradling chin
    def pose_think(p, t):
        w = math.sin(t * math.tau)
        set_world_loc(p["Pelvis"], -0.012, 0.0, 0.0)
        set_world_rot(p["Spine"], -0.05, 0.06, -0.04)
        set_world_rot(p["Head"], -0.06 + 0.03 * w, -0.10, 0.12)
        set_world_rot(p["UpperArmL"], -0.95, 0.0, -0.24)
        set_world_rot(p["ForeArmL"], -1.35, 0.0, 0.28)
        set_world_rot(p["UpperArmR"], -0.12, 0.0, 0.14)
        set_world_rot(p["ForeArmR"], -0.48, 0.0, 0.18)

    # 6. Present — theatrical open-palm museum host presentation
    def pose_present(p, t):
        w = math.sin(t * math.tau)
        set_world_rot(p["Chest"], -0.03, 0.04 * w, -0.10)
        set_world_rot(p["Head"], -0.02, 0.05 * w, 0.08)
        set_world_rot(p["UpperArmR"], -0.78 + 0.10 * w, 0.0, 0.46)
        set_world_rot(p["ForeArmR"], -0.30, 0.0, 0.22)
        set_world_rot(p["UpperArmL"], -0.28 - 0.06 * w, 0.0, -0.20)
        set_world_rot(p["ForeArmL"], -0.42, 0.0, -0.10)

    # 7. Point — enthusiastic pointing toward exhibits
    def pose_point(p, t):
        w = math.sin(t * math.tau)
        set_world_rot(p["Spine"], -0.06, -0.04, -0.12)
        set_world_rot(p["Head"], -0.03, 0.04, 0.08)
        set_world_rot(p["UpperArmR"], -1.35 + 0.06 * w, 0.0, 0.36)
        set_world_rot(p["ForeArmR"], -0.12, 0.0, 0.04)
        set_world_rot(p["UpperArmL"], -0.10, 0.0, -0.12)
        set_world_rot(p["ForeArmL"], -0.36, 0.0, 0.0)

    # 8. Cheer — joyful hop & raised fists!
    def pose_cheer(p, t):
        h = abs(math.sin(t * math.tau * 2.0))
        set_world_loc(p["Pelvis"], 0.0, 0.0, 0.11 * h)
        set_world_rot(p["Chest"], 0.08 * h, 0.0, 0.0)
        set_world_rot(p["Head"], 0.10 * h, 0.0, 0.0)
        set_world_rot(p["UpperArmL"], -0.25, -2.25 - 0.18 * h, 0.0)
        set_world_rot(p["ForeArmL"], -0.20, -0.22, 0.0)
        set_world_rot(p["UpperArmR"], -0.25, 2.25 + 0.18 * h, 0.0)
        set_world_rot(p["ForeArmR"], -0.20, 0.22, 0.0)
        set_world_rot(p["ThighL"], -0.22 * h, 0.0, -0.04)
        set_world_rot(p["ShinL"], 0.36 * h, 0.0, 0.0)
        set_world_rot(p["ThighR"], -0.22 * h, 0.0, 0.04)
        set_world_rot(p["ShinR"], 0.36 * h, 0.0, 0.0)

    # 9. Shrug — playful palms-up shoulder shrug
    def pose_shrug(p, t):
        env = math.sin(t * math.pi)
        set_world_rot(p["Head"], 0.03 * env, 0.14 * env, -0.10 * env)
        set_world_rot(p["UpperArmL"], -0.38 * env, 0.0, -0.44 * env)
        set_world_rot(p["ForeArmL"], -0.82 * env, 0.0, -0.34 * env)
        set_world_rot(p["UpperArmR"], -0.38 * env, 0.0, 0.44 * env)
        set_world_rot(p["ForeArmR"], -0.82 * env, 0.0, 0.34 * env)

    # 10. Sit — TRUE seated driving pose for the Expedition Jeep! (hips drop straight DOWN, knees FORWARD!)
    def pose_sit(p, t):
        b = math.sin(t * math.tau)
        set_world_loc(p["Pelvis"], 0.0, 0.0, -0.24 + 0.012 * b)
        set_world_rot(p["Spine"], 0.08, 0.0, 0.0)
        set_world_rot(p["Chest"], 0.04, 0.02 * b, 0.0)
        set_world_rot(p["Head"], -0.06, 0.03 * b, 0.04)
        # Negative rx swings legs FORWARD (-Y), positive rx on shin bends knees back DOWN (-Z)!
        set_world_rot(p["ThighL"], -1.48, 0.0, -0.08)
        set_world_rot(p["ShinL"], 1.44, 0.0, 0.0)
        set_world_rot(p["FootL"], 0.06, 0.0, 0.0)
        set_world_rot(p["ThighR"], -1.48, 0.0, 0.08)
        set_world_rot(p["ShinR"], 1.44, 0.0, 0.0)
        set_world_rot(p["FootR"], 0.06, 0.0, 0.0)
        # Negative rx raises arms FORWARD toward the steering wheel!
        set_world_rot(p["UpperArmL"], -1.06, 0.0, -0.14)
        set_world_rot(p["ForeArmL"], -0.52, 0.0, 0.14)
        set_world_rot(p["UpperArmR"], -1.06, 0.0, 0.14)
        set_world_rot(p["ForeArmR"], -0.52, 0.0, -0.14)

    make_clip("Idle", 72, pose_idle)
    make_clip("Wave", 48, pose_wave)
    make_clip("Salute", 48, pose_salute)
    make_clip("Walk", 28, pose_walk)
    make_clip("Think", 64, pose_think)
    make_clip("Present", 60, pose_present)
    make_clip("Point", 48, pose_point)
    make_clip("Cheer", 40, pose_cheer)
    make_clip("Shrug", 48, pose_shrug)
    make_clip("Sit", 48, pose_sit)

    bpy.ops.object.mode_set(mode="OBJECT")


# ─────────────────────────────────────────────────────────────────────────────
# 5. RENDER REAL 512x512 STUDIO HEADSHOT PORTRAIT FOR ExplorerAvatarBadge.tsx
# ─────────────────────────────────────────────────────────────────────────────

def render_portrait(hc: Vector) -> None:
    # Render Cycles CPU (deterministic & fast in headless Windows — zero GPU shader-compile stalls!)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 56
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 2
    scene.cycles.transparent_max_bounces = 6
    scene.render.resolution_x = 512
    scene.render.resolution_y = 512
    scene.render.film_transparent = False

    world = bpy.data.worlds.new("PortraitWorld")
    scene.world = world
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = srgb(0.06, 0.055, 0.048)
        bg.inputs["Strength"].default_value = 0.72

    # Camera framed on full hero bust (hat crown, crest, amber eyes, spectacles, terracotta neckerchief!)
    cam_data = bpy.data.cameras.new("PortCam")
    cam_data.lens = 58
    cam_obj = bpy.data.objects.new("PortCam", cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.location = (0.38, -2.02, hc.z + 0.02)
    direction = Vector((0.0, 0.0, hc.z - 0.02)) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_obj

    # Warm museum portrait lighting
    def add_area(name, loc, target, energy, size, color):
        ld = bpy.data.lights.new(name, "AREA")
        ld.energy = energy
        ld.size = size
        ld.color = color
        lo = bpy.data.objects.new(name, ld)
        scene.collection.objects.link(lo)
        lo.location = loc
        lo.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        return lo

    l1 = add_area("Key", (-1.15, -1.65, 2.15), (0, 0, hc.z), 58, 1.3, (1.0, 0.91, 0.78))
    l2 = add_area("Fill", (1.35, -1.25, 1.55), (0, 0, hc.z), 18, 1.6, (0.76, 0.88, 1.0))
    l3 = add_area("Rim", (0.75, 1.25, 2.25), (0, 0, hc.z + 0.08), 88, 1.0, (1.0, 0.84, 0.42))
    l4 = add_area("EyeCatch", (0.0, -1.15, 1.30), (0, 0, hc.z + 0.02), 18, 0.45, (1.0, 0.94, 0.84))

    # Give slight warm smile on portrait render
    head = bpy.data.objects.get("ExplorerHead")
    if head and head.data.shape_keys:
        head.data.shape_keys.key_blocks["smile"].value = 0.72
        head.data.shape_keys.key_blocks["cheek_puff"].value = 0.25
    # Hide open mouth/teeth AND hide outer glass discs in Cycles portrait ONLY? No, keep ultra-clear alpha!
    for nm in ("MouthOpen", "MouthTeeth"):
        o = bpy.data.objects.get(nm)
        if o:
            o.hide_render = True

    OUT_PORTRAIT.parent.mkdir(parents=True, exist_ok=True)
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = str(OUT_PORTRAIT)
    bpy.ops.render.render(write_still=True)

    # Extra verification views into scratch/ so we inspect full-body, laugh, and sit poses!
    scratch_dir = TEX_DIR.parent
    # 1) Full-body standing 3/4 view
    cam_data.lens = 45
    cam_obj.location = (1.15, -3.55, 1.15)
    cam_obj.rotation_euler = (Vector((0.0, 0.0, 0.95)) - cam_obj.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.resolution_x = 512
    scene.render.resolution_y = 640
    scene.cycles.samples = 16
    scene.render.filepath = str(scratch_dir / "hero_full.png")
    bpy.ops.render.render(write_still=True)

    # 2) Close-up laughing view showing curved teeth arch & tongue!
    cam_data.lens = 78
    cam_obj.location = (0.18, -1.25, hc.z - 0.04)
    cam_obj.rotation_euler = (Vector((0.0, 0.0, hc.z - 0.05)) - cam_obj.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.resolution_x = 480
    scene.render.resolution_y = 480
    if head and head.data.shape_keys:
        head.data.shape_keys.key_blocks["smile"].value = 1.0
        head.data.shape_keys.key_blocks["cheek_puff"].value = 0.90
        head.data.shape_keys.key_blocks["jaw_open"].value = 0.85
    for nm in ("MouthOpen", "MouthTeeth"):
        o = bpy.data.objects.get(nm)
        if o:
            o.hide_render = False
    ms = bpy.data.objects.get("MouthSmile")
    if ms:
        ms.hide_render = True
    scene.render.filepath = str(scratch_dir / "hero_laugh.png")
    bpy.ops.render.render(write_still=True)

    # 3) Side-3/4 Sit pose verification!
    arm = bpy.data.objects.get("ExplorerRig")
    sit_act = bpy.data.actions.get("Sit")
    if arm and sit_act:
        arm.animation_data.action = sit_act
        scene.frame_set(12)
        cam_data.lens = 42
        cam_obj.location = (2.25, -2.15, 0.95)
        cam_obj.rotation_euler = (Vector((0.0, 0.0, 0.72)) - cam_obj.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.resolution_x = 512
        scene.render.resolution_y = 512
        scene.render.filepath = str(scratch_dir / "hero_sit.png")
        bpy.ops.render.render(write_still=True)
        arm.animation_data.action = None
        bpy.context.view_layer.objects.active = arm
        bpy.ops.object.mode_set(mode="POSE")
        reset_pose(arm.pose.bones)
        bpy.ops.object.mode_set(mode="OBJECT")

    # Restore neutral shape keys & visibility & cleanup temp camera/lights before GLB export
    if head and head.data.shape_keys:
        for kb in head.data.shape_keys.key_blocks:
            kb.value = 0.0
    if ms:
        ms.hide_render = False
    for nm in ("MouthOpen", "MouthTeeth"):
        o = bpy.data.objects.get(nm)
        if o:
            o.hide_render = False
    for tmp in (cam_obj, l1, l2, l3, l4):
        bpy.data.objects.remove(tmp, do_unlink=True)


def export_glb() -> None:
    OUT_GLB.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(OUT_GLB),
        export_format="GLB",
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_morph=True,
        export_morph_normal=True,
        export_skins=True,
        export_animations=True,
        export_animation_mode="NLA_TRACKS",
        export_nla_strips=True,
        export_optimize_animation_size=True,
    )
    print(f"EXPORTED HERO EXPLORER GLB: {OUT_GLB} ({OUT_GLB.stat().st_size:,} bytes)")


def main() -> None:
    import time
    t0 = time.time()
    def log(msg: str) -> None:
        print(f"[{time.time() - t0:6.2f}s] {msg}", flush=True)

    clear_scene()
    col = ensure_collection("Explorer")
    mats = create_materials()
    log("Materials created")
    head, hc = build_head(mats, col)
    log("Head sculpted with 9 shape keys")
    face_objs = build_eyes_and_face(hc, mats, col)
    hair = build_hair(hc, mats, col)
    hat = build_hat(hc, mats, col)
    log("Face, eyes, glasses, hair, hat built")
    body_objs = build_body_outfit_props(mats, col)
    log("Body, outfit, props built")
    arm = build_armature(hc, col)
    bind_all(arm, head, face_objs, hair, hat, body_objs)
    log("Armature rigged & weighted")
    build_animations(arm)
    log("10 NLA animations baked")
    export_glb()
    log("GLB exported FIRST")
    try:
        render_portrait(hc)
        log(f"Rendered portrait + verification angles: {OUT_PORTRAIT}")
    except Exception as exc:
        log(f"PORTRAIT RENDER WARN: {exc}")


if __name__ == "__main__":
    main()
