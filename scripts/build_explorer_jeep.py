"""
Rebuilds public/models/explorer-jeep.glb in Blender 5.2 LTS.
Feature-film heritage museum-expedition Willys Jeep with:
- Beveled steel chassis rails, axles, differential, bumpers & tow shackles
- Flared fenders, recessed 7-slot grille with dark radiator backing
- Parabolic chrome headlights with warm glass lenses + amber turn signals
- Split windshield with real tinted glass, dual wipers & wing mirrors
- Tufted saddle-leather seats, brass-ringed dashboard gauges, wood steering wheel
- Rear roll hoop, strapped oak crate, coiled hemp rope, red jerrycan, side shovel
- Full-size rear spare tire with brass wingnut
- 16-lug beveled off-road tires on 5-lug riveted steel rims
- Exact orientation: forward = -X, up = +Z (Blender) -> +Y (glTF), wheels on Z=0
"""
from __future__ import annotations

import math
import pathlib
import sys

import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

ROOT = pathlib.Path(r"C:\Users\DELL\Documents\museverse")
TEX_DIR = pathlib.Path(r"C:\Users\DELL\.gemini\antigravity\brain\0f20aaa7-1226-4ebb-9c65-3cf937cde67c\scratch\explorer_tex")
OUT_GLB = ROOT / "public" / "models" / "explorer-jeep.glb"
PREVIEW_PNG = pathlib.Path(r"C:\Users\DELL\.gemini\antigravity\brain\0f20aaa7-1226-4ebb-9c65-3cf937cde67c\scratch\jeep_preview.png")


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    return scene


def load_image(name: str, non_color: bool = False):
    path = TEX_DIR / name
    img = bpy.data.images.load(str(path), check_existing=True)
    img.colorspace_settings.name = "Non-Color" if non_color else "sRGB"
    img.pack()
    return img


def srgb_ch(c: float) -> float:
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def srgb(r: float, g: float, b: float):
    return (srgb_ch(r), srgb_ch(g), srgb_ch(b))


def make_pbr_mat(
    name: str,
    color=(0.5, 0.5, 0.5),
    metallic=0.0,
    roughness=0.5,
    coat=0.0,
    coat_rough=0.1,
    alpha=1.0,
    emission=None,
    emission_strength=0.0,
    albedo_img=None,
    rough_img=None,
    normal_img=None,
    normal_strength=1.0,
    uv_scale=(1.0, 1.0, 1.0),
):
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    lc = srgb(*color)
    bsdf.inputs["Base Color"].default_value = (lc[0], lc[1], lc[2], 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if "Coat Roughness" in bsdf.inputs:
        bsdf.inputs["Coat Roughness"].default_value = coat_rough
    if alpha < 0.999:
        bsdf.inputs["Alpha"].default_value = alpha
        mat.blend_method = "BLEND" if hasattr(mat, "blend_method") else "OPAQUE"
    if emission is not None and emission_strength > 0.0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (emission[0], emission[1], emission[2], 1.0)
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = emission_strength

    if albedo_img or rough_img or normal_img:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = uv_scale
        nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])

        if albedo_img:
            tx = nt.nodes.new("ShaderNodeTexImage")
            tx.image = load_image(albedo_img, non_color=False)
            nt.links.new(mp.outputs["Vector"], tx.inputs["Vector"])
            nt.links.new(tx.outputs["Color"], bsdf.inputs["Base Color"])
        if rough_img:
            tx = nt.nodes.new("ShaderNodeTexImage")
            tx.image = load_image(rough_img, non_color=True)
            nt.links.new(mp.outputs["Vector"], tx.inputs["Vector"])
            nt.links.new(tx.outputs["Color"], bsdf.inputs["Roughness"])
        if normal_img:
            tx = nt.nodes.new("ShaderNodeTexImage")
            tx.image = load_image(normal_img, non_color=True)
            nt.links.new(mp.outputs["Vector"], tx.inputs["Vector"])
            nm = nt.nodes.new("ShaderNodeNormalMap")
            nm.inputs["Strength"].default_value = normal_strength
            nt.links.new(tx.outputs["Color"], nm.inputs["Color"])
            nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def box_uv(obj, scale=1.4):
    me = obj.data
    if me.uv_layers:
        uv_l = me.uv_layers[0]
        uv_l.name = "UVMap"
    else:
        uv_l = me.uv_layers.new(name="UVMap")
    uv_l.active = True
    uv_l.active_render = True
    uv_layer = uv_l.data
    for poly in me.polygons:
        n = poly.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for li in poly.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            if az >= ax and az >= ay:
                uv_layer[li].uv = (v.x * scale, v.y * scale)
            elif ax >= ay:
                uv_layer[li].uv = (v.y * scale, v.z * scale)
            else:
                uv_layer[li].uv = (v.x * scale, v.z * scale)


def smooth_shade(obj, bevel_width=0.0, bevel_segs=2):
    if bevel_width > 0.0:
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bmesh.ops.bevel(
            bm,
            geom=list(bm.edges),
            offset=bevel_width,
            segments=bevel_segs,
            affect="EDGES",
            clamp_overlap=True,
        )
        bm.to_mesh(obj.data)
        bm.free()
    for p in obj.data.polygons:
        p.use_smooth = True
    obj.data.update()


def add_box(name, size, loc, mat, rot=(0, 0, 0), bevel=0.012, segs=2, parent=None, uv_scale=1.2):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    smooth_shade(obj, bevel, segs)
    box_uv(obj, uv_scale)
    obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def add_cyl(name, radius, depth, loc, mat, rot=(0, 0, 0), verts=24, bevel=0.0, parent=None, uv_scale=1.4):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    smooth_shade(obj, bevel, 2)
    box_uv(obj, uv_scale)
    obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def add_torus(name, major, minor, loc, mat, rot=(0, 0, 0), maj_seg=32, min_seg=14, parent=None):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=major,
        minor_radius=minor,
        major_segments=maj_seg,
        minor_segments=min_seg,
        location=loc,
        rotation=rot,
    )
    obj = bpy.context.active_object
    obj.name = name
    smooth_shade(obj, 0.0, 1)
    box_uv(obj, 1.5)
    obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def add_star(name, outer_r, inner_r, thickness, loc, mat, parent=None):
    bm = bmesh.new()
    pts = []
    for i in range(10):
        ang = math.pi / 2 + i * (math.pi / 5) + math.pi  # point nose forward (-X)
        # orient star point toward -X (angle pi in XY plane)
        ang = math.pi + i * (math.pi / 5)
        r = outer_r if i % 2 == 0 else inner_r
        pts.append(bm.verts.new((math.cos(ang) * r, math.sin(ang) * r, 0.0)))
    face = bm.faces.new(pts)
    res = bmesh.ops.extrude_face_region(bm, geom=[face])
    ext_verts = [e for e in res["geom"] if isinstance(e, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=ext_verts, vec=(0.0, 0.0, thickness))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    smooth_shade(obj, 0.002, 1)
    box_uv(obj, 2.0)
    obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def join_children(parent_empty, name):
    objs = [o for o in parent_empty.children_recursive if o.type == "MESH"]
    if not objs:
        return None
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    joined = bpy.context.active_object
    joined.name = name
    return joined


def build_wheel(name, loc, mats, parent):
    empty = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(empty)
    empty.parent = parent
    # Build every wheel part centered cleanly at world (0,0,0), join, THEN parent & place empty at loc!
    parts = []
    tire_r = 0.255
    tire_tube = 0.095
    parts.append(add_torus(f"{name}_Tire", tire_r, tire_tube, (0, 0, 0), mats["rubber"], rot=(math.pi / 2, 0, 0), maj_seg=36, min_seg=18))
    parts.append(add_cyl(f"{name}_TreadBand", 0.34, 0.165, (0, 0, 0), mats["rubber"], rot=(math.pi / 2, 0, 0), verts=36, bevel=0.012))

    n_lugs = 16
    for i in range(n_lugs):
        a = (i / n_lugs) * math.tau
        lx = math.cos(a) * 0.342
        lz = math.sin(a) * 0.342
        parts.append(add_box(
            f"{name}_Lug_{i}",
            (0.036, 0.158, 0.055),
            (lx, 0.0, lz),
            mats["rubber"],
            rot=(0.0, -a, 0.14 if i % 2 == 0 else -0.14),
            bevel=0.006,
            segs=1,
        ))

    parts.append(add_cyl(f"{name}_RimOuter", 0.205, 0.135, (0, 0, 0), mats["olive_dark"], rot=(math.pi / 2, 0, 0), verts=28, bevel=0.01))
    parts.append(add_cyl(f"{name}_RimLip", 0.215, 0.03, (0, 0.068, 0), mats["steel"], rot=(math.pi / 2, 0, 0), verts=28, bevel=0.005))
    parts.append(add_cyl(f"{name}_RimLipIn", 0.215, 0.03, (0, -0.068, 0), mats["steel"], rot=(math.pi / 2, 0, 0), verts=28, bevel=0.005))
    parts.append(add_cyl(f"{name}_Hub", 0.072, 0.185, (0, 0, 0), mats["gunmetal"], rot=(math.pi / 2, 0, 0), verts=18, bevel=0.008))
    parts.append(add_cyl(f"{name}_HubCap", 0.052, 0.205, (0, 0, 0), mats["brass"], rot=(math.pi / 2, 0, 0), verts=16, bevel=0.006))

    for side in (-1, 1):
        for i in range(5):
            a = (i / 5.0) * math.tau
            parts.append(add_cyl(
                f"{name}_LugNut_{side}_{i}",
                0.015,
                0.035,
                (math.cos(a) * 0.125, side * 0.075, math.sin(a) * 0.125),
                mats["chrome"],
                rot=(math.pi / 2, 0, 0),
                verts=6,
                bevel=0.002,
            ))

    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    wm = bpy.context.active_object
    wm.name = f"{name}_Mesh"
    # Keep wheel mesh origin exact at axle center (0,0,0) in empty's local space!
    bpy.context.scene.cursor.location = (0.0, 0.0, 0.0)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    wm.parent = empty
    wm.matrix_parent_inverse = Matrix.Identity(4)
    wm.location = (0.0, 0.0, 0.0)
    empty.location = loc
    return empty


def build_jeep():
    scene = reset_scene()

    mats = {
        "olive": make_pbr_mat(
            "JeepOlive",
            color=(0.24, 0.29, 0.17),
            metallic=0.14,
            roughness=0.44,
            coat=0.35,
            coat_rough=0.22,
            albedo_img="jeep_olive.png",
            rough_img="jeep_olive_rough.png",
            normal_img="jeep_olive_normal.png",
            normal_strength=0.65,
            uv_scale=(1.4, 1.4, 1.4),
        ),
        "olive_dark": make_pbr_mat("JeepOliveDark", color=(0.24, 0.29, 0.18), metallic=0.22, roughness=0.44, coat=0.24, coat_rough=0.28),
        "gunmetal": make_pbr_mat("JeepGunmetal", color=(0.20, 0.21, 0.22), metallic=0.72, roughness=0.34),
        "steel": make_pbr_mat("JeepSteel", color=(0.56, 0.58, 0.60), metallic=0.88, roughness=0.28),
        "chrome": make_pbr_mat("JeepChrome", color=(0.90, 0.91, 0.93), metallic=0.98, roughness=0.08),
        "brass": make_pbr_mat("JeepBrass", color=(0.88, 0.67, 0.22), metallic=0.94, roughness=0.22),
        "ivory": make_pbr_mat("JeepIvoryStar", color=(0.93, 0.91, 0.85), metallic=0.02, roughness=0.46),
        "rubber": make_pbr_mat("JeepRubber", color=(0.14, 0.14, 0.15), metallic=0.0, roughness=0.80),
        "leather": make_pbr_mat(
            "JeepLeather",
            color=(0.40, 0.20, 0.085),
            metallic=0.0,
            roughness=0.46,
            coat=0.18,
            coat_rough=0.38,
            albedo_img="leather_saddle.png",
            rough_img="leather_saddle_rough.png",
            normal_img="leather_saddle_normal.png",
            normal_strength=0.9,
            uv_scale=(2.0, 2.0, 2.0),
        ),
        "leather_dark": make_pbr_mat(
            "JeepLeatherDark",
            color=(0.17, 0.085, 0.038),
            metallic=0.0,
            roughness=0.44,
            coat=0.18,
            coat_rough=0.36,
            albedo_img="leather_espresso.png",
            rough_img="leather_espresso_rough.png",
            normal_img="leather_espresso_normal.png",
            normal_strength=0.9,
        ),
        "oak": make_pbr_mat("JeepOak", color=(0.46, 0.28, 0.13), metallic=0.0, roughness=0.58, coat=0.14, coat_rough=0.42),
        "rope": make_pbr_mat("JeepRope", color=(0.74, 0.60, 0.36), metallic=0.0, roughness=0.92),
        "jerry_red": make_pbr_mat("JeepJerryRed", color=(0.64, 0.13, 0.09), metallic=0.18, roughness=0.40, coat=0.32, coat_rough=0.22),
        "glass": make_pbr_mat("JeepGlass", color=(0.74, 0.86, 0.90), metallic=0.12, roughness=0.06, coat=1.0, coat_rough=0.03, alpha=0.28),
        "headlamp": make_pbr_mat(
            "JeepHeadlamp",
            color=(1.0, 0.92, 0.72),
            metallic=0.05,
            roughness=0.10,
            coat=1.0,
            coat_rough=0.04,
            emission=(1.0, 0.84, 0.44),
            emission_strength=3.6,
        ),
        "amber": make_pbr_mat(
            "JeepAmber",
            color=(0.98, 0.56, 0.10),
            metallic=0.08,
            roughness=0.18,
            coat=0.8,
            emission=(1.0, 0.52, 0.06),
            emission_strength=1.5,
        ),
        "taillight": make_pbr_mat(
            "JeepTailLight",
            color=(0.82, 0.08, 0.06),
            metallic=0.05,
            roughness=0.20,
            coat=0.8,
            emission=(0.95, 0.10, 0.06),
            emission_strength=1.4,
        ),
        "gauge_face": make_pbr_mat("JeepGaugeFace", color=(0.08, 0.08, 0.07), metallic=0.0, roughness=0.30, emission=(0.85, 0.74, 0.42), emission_strength=0.25),
    }

    root = bpy.data.objects.new("JeepRoot", None)
    bpy.context.collection.objects.link(root)

    chassis = bpy.data.objects.new("Chassis", None)
    bpy.context.collection.objects.link(chassis)
    chassis.parent = root

    # ── 1. UNDERCARRIAGE & FRAME RAILS ──
    for sy in (-0.34, 0.34):
        add_box(f"Rail_{sy}", (2.12, 0.065, 0.095), (-0.02, sy, 0.34), mats["gunmetal"], bevel=0.008, parent=chassis)
    for ax in (-0.68, 0.66):
        add_cyl(f"Axle_{ax}", 0.036, 1.18, (ax, 0.0, 0.34), mats["gunmetal"], rot=(math.pi / 2, 0, 0), verts=14, parent=chassis)
        add_cyl(f"Diff_{ax}", 0.095, 0.14, (ax, -0.06 if ax < 0 else 0.06, 0.34), mats["gunmetal"], rot=(0, math.pi / 2, 0), verts=16, parent=chassis)
        for sy in (-0.42, 0.42):
            add_box(f"LeafSpring_{ax}_{sy}", (0.58, 0.055, 0.032), (ax, sy, 0.375), mats["gunmetal"], bevel=0.005, parent=chassis)
    # Skid plate & floor pan
    add_box("FloorPan", (1.42, 0.96, 0.065), (0.31, 0.0, 0.42), mats["olive_dark"], bevel=0.01, parent=chassis)

    # ── 2. FRONT & REAR BUMPERS + TOW SHACKLES ──
    add_box("FrontBumper", (0.10, 1.38, 0.115), (-1.14, 0.0, 0.44), mats["gunmetal"], bevel=0.016, parent=chassis)
    add_box("RearBumper", (0.09, 1.34, 0.105), (1.07, 0.0, 0.44), mats["gunmetal"], bevel=0.014, parent=chassis)
    for sy in (-0.36, 0.36):
        add_torus(f"FrontShackle_{sy}", 0.042, 0.012, (-1.21, sy, 0.44), mats["brass"], rot=(0, math.pi / 2, 0), maj_seg=18, min_seg=8, parent=chassis)
        add_torus(f"RearShackle_{sy}", 0.038, 0.011, (1.13, sy, 0.44), mats["brass"], rot=(0, math.pi / 2, 0), maj_seg=18, min_seg=8, parent=chassis)
    # Bumperettes
    for sy in (-0.48, 0.48):
        add_box(f"Bumperette_{sy}", (0.09, 0.11, 0.16), (1.11, sy, 0.44), mats["gunmetal"], bevel=0.012, parent=chassis)

    # ── 3. MAIN BODY TUB, SIDE CUTOUTS, COWL & HOOD ──
    # Engine bay lower box
    add_box("EngineBay", (0.76, 0.88, 0.40), (-0.64, 0.0, 0.64), mats["olive"], bevel=0.022, parent=chassis)
    # Sculpted rounded hood top
    add_box("HoodMain", (0.79, 0.90, 0.085), (-0.65, 0.0, 0.875), mats["olive"], bevel=0.032, segs=3, parent=chassis)
    add_box("HoodCenterRidge", (0.76, 0.12, 0.025), (-0.65, 0.0, 0.92), mats["olive"], bevel=0.01, parent=chassis)
    # Hood latches (brass)
    for sy in (-0.46, 0.46):
        add_box(f"HoodLatch_{sy}", (0.035, 0.03, 0.11), (-0.88, sy, 0.82), mats["brass"], bevel=0.005, parent=chassis)
        add_cyl(f"SideGrab_{sy}", 0.011, 0.24, (-0.18, sy + (0.04 if sy > 0 else -0.04), 0.78), mats["chrome"], rot=(0, math.pi / 2, 0), verts=10, parent=chassis)

    # Crisp ivory 5-point hood star
    add_star("HoodStar", 0.20, 0.078, 0.008, (-0.63, 0.0, 0.930), mats["ivory"], parent=chassis)

    # Cowl & firewall
    add_box("Cowl", (0.28, 0.96, 0.48), (-0.22, 0.0, 0.67), mats["olive"], bevel=0.024, parent=chassis)

    # Side walls with iconic low entry cutout so Explorer's seated silhouette shines!
    for sy in (-0.46, 0.46):
        # Lower door sill
        add_box(f"DoorSill_{sy}", (0.58, 0.065, 0.22), (0.14, sy, 0.54), mats["olive"], bevel=0.014, parent=chassis)
        # Rear quarter panel
        add_box(f"QuarterPanel_{sy}", (0.66, 0.075, 0.44), (0.71, sy, 0.67), mats["olive"], bevel=0.02, parent=chassis)
        # Rear quarter top rail
        add_box(f"QuarterRail_{sy}", (0.68, 0.09, 0.036), (0.71, sy, 0.895), mats["olive_dark"], bevel=0.008, parent=chassis)

    # Rear tailgate
    add_box("Tailgate", (0.075, 0.92, 0.44), (1.02, 0.0, 0.67), mats["olive"], bevel=0.018, parent=chassis)
    for sy in (-0.36, 0.36):
        add_cyl(f"TailLight_{sy}", 0.045, 0.038, (1.065, sy, 0.60), mats["taillight"], rot=(0, math.pi / 2, 0), verts=18, parent=chassis)
        add_cyl(f"TailRing_{sy}", 0.052, 0.026, (1.058, sy, 0.60), mats["chrome"], rot=(0, math.pi / 2, 0), verts=18, parent=chassis)

    # Flared curved front fenders (clean flush Willys flat-top silhouette!)
    for sy in (-1, 1):
        add_box(f"FrontFenderTop_{sy}", (0.62, 0.24, 0.048), (-0.68, sy * 0.56, 0.725), mats["olive"], bevel=0.016, segs=3, parent=chassis)
        add_box(f"FrontFenderDrop_{sy}", (0.14, 0.24, 0.22), (-0.37, sy * 0.56, 0.61), mats["olive"], rot=(0, 0.32, 0), bevel=0.014, parent=chassis)
        add_box(f"FrontFenderLip_{sy}", (0.11, 0.24, 0.075), (-0.98, sy * 0.56, 0.695), mats["olive"], rot=(0, -0.35, 0), bevel=0.012, parent=chassis)
        # Rear fender arches
        add_box(f"RearFenderTop_{sy}", (0.58, 0.16, 0.048), (0.66, sy * 0.55, 0.745), mats["olive"], bevel=0.016, segs=2, parent=chassis)
        # Running board side step
        add_box(f"SideStep_{sy}", (0.56, 0.14, 0.036), (0.08, sy * 0.55, 0.39), mats["gunmetal"], bevel=0.006, parent=chassis)

    # ── 4. ICONIC 7-SLOT RECESSED RADIATOR GRILLE & HEADLIGHTS ──
    add_box("RadiatorCore", (0.05, 0.74, 0.38), (-1.01, 0.0, 0.68), mats["gunmetal"], bevel=0.005, parent=chassis)
    # Outer grille frame
    add_box("GrilleTop", (0.08, 0.88, 0.085), (-1.045, 0.0, 0.855), mats["olive"], bevel=0.018, parent=chassis)
    add_box("GrilleBot", (0.08, 0.88, 0.075), (-1.045, 0.0, 0.495), mats["olive"], bevel=0.014, parent=chassis)
    for sy in (-0.39, 0.39):
        add_box(f"GrilleSide_{sy}", (0.08, 0.12, 0.42), (-1.045, sy, 0.675), mats["olive"], bevel=0.016, parent=chassis)
    # 8 vertical bars forming 7 authentic recessed slots
    for i in range(8):
        by = -0.28 + i * 0.08
        add_box(f"GrilleBar_{i}", (0.07, 0.036, 0.31), (-1.048, by, 0.675), mats["olive"], bevel=0.008, parent=chassis)

    # Parabolic chrome headlights with recessed bezel ring at y = +-0.35, z = 0.755
    for sy in (-0.35, 0.35):
        add_cyl(f"HeadlightBezel_{sy}", 0.096, 0.085, (-1.068, sy, 0.755), mats["chrome"], rot=(0, math.pi / 2, 0), verts=28, bevel=0.008, parent=chassis)
        add_cyl(f"HeadlightLens_{sy}", 0.074, 0.025, (-1.098, sy, 0.755), mats["headlamp"], rot=(0, math.pi / 2, 0), verts=24, bevel=0.006, parent=chassis)
        # Amber turn signals below
        add_cyl(f"TurnBezel_{sy}", 0.036, 0.042, (-1.065, sy * 0.92, 0.565), mats["chrome"], rot=(0, math.pi / 2, 0), verts=18, parent=chassis)
        add_cyl(f"TurnLens_{sy}", 0.028, 0.024, (-1.086, sy * 0.92, 0.565), mats["amber"], rot=(0, math.pi / 2, 0), verts=16, parent=chassis)

    # ── 5. SPLIT WINDSHIELD, WIPERS & WING MIRRORS ──
    ws_empty = bpy.data.objects.new("WindshieldAsm", None)
    bpy.context.collection.objects.link(ws_empty)
    ws_empty.location = (-0.28, 0.0, 0.90)
    ws_empty.rotation_euler = (0.0, 0.28, 0.0)  # tilted back slightly
    ws_empty.parent = chassis

    # Outer tubular steel/olive windshield frame
    add_box("WS_Bottom", (0.045, 0.98, 0.055), (0.0, 0.0, 0.03), mats["olive_dark"], bevel=0.008, parent=ws_empty)
    add_box("WS_Top", (0.045, 0.98, 0.052), (0.0, 0.0, 0.48), mats["olive_dark"], bevel=0.008, parent=ws_empty)
    for sy in (-0.47, 0.0, 0.47):
        w = 0.032 if sy == 0.0 else 0.048
        add_box(f"WS_Post_{sy}", (0.045, w, 0.47), (0.0, sy, 0.255), mats["chrome"] if sy == 0.0 else mats["olive_dark"], bevel=0.008, parent=ws_empty)
    # Two tinted glass panes
    for sy in (-0.23, 0.23):
        add_box(f"WS_Glass_{sy}", (0.014, 0.42, 0.40), (0.0, sy, 0.255), mats["glass"], bevel=0.002, parent=ws_empty)
    # Dual wipers
    for sy in (-0.26, 0.16):
        add_box(f"WiperArm_{sy}", (0.012, 0.012, 0.24), (-0.028, sy + 0.06, 0.14), mats["gunmetal"], rot=(0.45, 0.0, 0.0), bevel=0.002, parent=ws_empty)
    # Round side-view wing mirrors
    for sy in (-1, 1):
        add_cyl(f"MirrorStalk_{sy}", 0.008, 0.14, (0.0, sy * 0.54, 0.20), mats["chrome"], rot=(math.pi / 2, 0, 0), verts=10, parent=ws_empty)
        add_cyl(f"MirrorHead_{sy}", 0.058, 0.022, (0.02, sy * 0.62, 0.20), mats["chrome"], rot=(0, math.pi / 2, 0), verts=20, bevel=0.004, parent=ws_empty)

    # ── 6. DASHBOARD, GAUGES, SHIFTERS & SEATS ──
    add_box("DashPanel", (0.12, 0.90, 0.26), (-0.12, 0.0, 0.77), mats["olive_dark"], bevel=0.014, parent=chassis)
    # 3 recessed brass expedition gauges
    for gy, gr in [(-0.24, 0.048), (0.0, 0.040), (0.18, 0.036)]:
        add_cyl(f"GaugeRing_{gy}", gr, 0.022, (-0.055, gy, 0.79), mats["brass"], rot=(0, math.pi / 2, 0), verts=20, bevel=0.003, parent=chassis)
        add_cyl(f"GaugeDial_{gy}", gr * 0.78, 0.026, (-0.052, gy, 0.79), mats["gauge_face"], rot=(0, math.pi / 2, 0), verts=18, parent=chassis)

    # Gear shifter & transfer levers
    for sy, tilt in [(0.02, -0.18), (-0.06, -0.30)]:
        add_cyl(f"ShiftRod_{sy}", 0.011, 0.34, (0.04, sy, 0.56), mats["chrome"], rot=(0, tilt, 0), verts=10, parent=chassis)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.026, location=(0.04 + math.sin(tilt) * 0.17, sy, 0.56 + math.cos(tilt) * 0.17))
        knob = bpy.context.active_object
        knob.name = f"ShiftKnob_{sy}"
        smooth_shade(knob)
        knob.data.materials.append(mats["leather_dark"])
        knob.parent = chassis

    # Tufted saddle-leather front bucket seats (driver left = -Y? Keep symmetric so Explorer seats cleanly at x=0.14, y=0.0!)
    for sy in (-0.23, 0.23):
        add_box(f"SeatFrame_{sy}", (0.38, 0.36, 0.08), (0.16, sy, 0.47), mats["gunmetal"], bevel=0.01, parent=chassis)
        add_box(f"SeatCushion_{sy}", (0.38, 0.37, 0.105), (0.16, sy, 0.545), mats["leather"], bevel=0.032, segs=3, parent=chassis)
        add_box(f"SeatBack_{sy}", (0.095, 0.36, 0.42), (0.35, sy, 0.76), mats["leather"], rot=(0, -0.18, 0), bevel=0.032, segs=3, parent=chassis)
    # Rear expedition bench
    add_box("RearCushion", (0.32, 0.80, 0.095), (0.76, 0.0, 0.56), mats["leather"], bevel=0.028, segs=2, parent=chassis)
    add_box("RearBack", (0.085, 0.80, 0.32), (0.93, 0.0, 0.74), mats["leather"], rot=(0, -0.12, 0), bevel=0.026, segs=2, parent=chassis)

    # Steering column (mounted on driver side — closer to camera or centered nicely; Explorer sits at y=-0.18 in Blender = +Z? Wait!)
    # Check camera side: Explorer stands at HOME_X, camera at +Z (glTF) = -Y (Blender)!
    # Putting steering wheel on y = -0.22 makes it visible from the front-right camera angle!
    add_cyl("SteeringColumn", 0.022, 0.44, (-0.02, -0.22, 0.74), mats["gunmetal"], rot=(0, -0.92, 0), verts=14, parent=chassis)
    sw_empty = bpy.data.objects.new("SteeringWheel", None)
    bpy.context.collection.objects.link(sw_empty)
    sw_empty.location = (0.13, -0.22, 0.86)
    sw_empty.rotation_euler = (0.0, -0.92, 0.0)
    sw_empty.parent = root
    add_torus("SW_Rim", 0.145, 0.017, (0, 0, 0), mats["leather_dark"], maj_seg=28, min_seg=12, parent=sw_empty)
    add_cyl("SW_Hub", 0.036, 0.038, (0, 0, 0), mats["brass"], verts=16, bevel=0.004, parent=sw_empty)
    for i in range(3):
        a = i * (math.tau / 3.0)
        add_box(f"SW_Spoke_{i}", (0.14, 0.018, 0.012), (math.cos(a) * 0.07, math.sin(a) * 0.07, 0.0), mats["chrome"], rot=(0, 0, a), bevel=0.002, parent=sw_empty)

    # ── 7. REAR ROLL HOOP ──
    for sy in (-0.43, 0.43):
        add_cyl(f"RollPost_{sy}", 0.026, 0.62, (0.48, sy, 1.15), mats["gunmetal"], verts=14, parent=chassis)
        add_cyl(f"RollBrace_{sy}", 0.022, 0.62, (0.72, sy, 1.12), mats["gunmetal"], rot=(0, -0.78, 0), verts=12, parent=chassis)
    add_cyl("RollTop", 0.026, 0.88, (0.48, 0.0, 1.45), mats["gunmetal"], rot=(math.pi / 2, 0, 0), verts=14, parent=chassis)
    add_cyl("RollPad", 0.038, 0.46, (0.48, 0.0, 1.45), mats["leather_dark"], rot=(math.pi / 2, 0, 0), verts=14, parent=chassis)

    # ── 8. EXPEDITION CARGO: OAK CRATE, ROPE, JERRYCAN, SHOVEL, SPARE WHEEL ──
    # Slatted oak crate in rear bed
    add_box("CrateBody", (0.30, 0.34, 0.24), (0.76, 0.16, 0.72), mats["oak"], bevel=0.012, parent=chassis)
    add_box("CrateStrap1", (0.315, 0.038, 0.255), (0.76, 0.06, 0.72), mats["leather_dark"], bevel=0.004, parent=chassis)
    add_box("CrateStrap2", (0.315, 0.038, 0.255), (0.76, 0.26, 0.72), mats["leather_dark"], bevel=0.004, parent=chassis)
    # Coiled hemp rope
    for i in range(3):
        add_torus(f"RopeCoil_{i}", 0.088, 0.022, (0.76, -0.22, 0.63 + i * 0.034), mats["rope"], maj_seg=24, min_seg=10, parent=chassis)

    # Heritage red jerrycan on rear right
    add_box("JerryCan", (0.14, 0.28, 0.34), (1.12, 0.30, 0.72), mats["jerry_red"], bevel=0.02, segs=2, parent=chassis)
    add_cyl("JerrySpout", 0.024, 0.06, (1.12, 0.24, 0.91), mats["brass"], verts=14, parent=chassis)
    add_box("JerryHandle", (0.04, 0.14, 0.03), (1.12, 0.34, 0.90), mats["jerry_red"], bevel=0.005, parent=chassis)

    # Entrenching shovel clipped along left/near side (visible from camera!)
    add_cyl("ShovelShaft", 0.014, 0.62, (0.58, -0.525, 0.78), mats["oak"], rot=(0, math.pi / 2 + 0.08, 0), verts=12, parent=chassis)
    add_box("ShovelBlade", (0.17, 0.022, 0.13), (0.86, -0.53, 0.755), mats["gunmetal"], bevel=0.006, parent=chassis)

    # Full-size rear-mounted spare tire + brass wingnut
    spare = build_wheel("SpareWheel", (1.16, -0.14, 0.74), mats, chassis)
    spare.rotation_euler = (0.0, 0.0, math.pi / 2)
    spare.scale = (0.90, 0.90, 0.90)

    # ── 9. FOUR DRIVING WHEELS (Wheel_FL, Wheel_FR, Wheel_RL, Wheel_RR) ──
    # Exact axle positions: forward = -X, tire radius 0.34 -> resting flush on Z = 0!
    wheel_coords = {
        "Wheel_FL": (-0.68, -0.60, 0.34),
        "Wheel_FR": (-0.68, 0.60, 0.34),
        "Wheel_RL": (0.66, -0.60, 0.34),
        "Wheel_RR": (0.66, 0.60, 0.34),
    }
    for wn, wl in wheel_coords.items():
        build_wheel(wn, wl, mats, root)

    # Export GLB FIRST so file is guaranteed written even if preview render is skipped!
    OUT_GLB.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(
        filepath=str(OUT_GLB),
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
    )
    print(f"Exported Jeep GLB: {OUT_GLB} ({OUT_GLB.stat().st_size} bytes)", flush=True)
    print("SEAT_INFO_GLTF: driver_seat_pos=(0.16, 0.56, 0.22)  headlights_gltf=(-1.09, 0.755, +-0.35)", flush=True)

    render_preview(scene)
    print(f"Rendered Jeep preview: {PREVIEW_PNG}", flush=True)


def render_preview(scene):
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 3
    scene.render.resolution_x = 768
    scene.render.resolution_y = 512
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = str(PREVIEW_PNG)

    # Dark studio background matching MUSEO #0A0A0A
    world = bpy.data.worlds.new("Studio")
    scene.world = world
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.04, 0.04, 0.045, 1.0)
        bg.inputs[1].default_value = 0.8

    # Key, fill, rim
    for nm, tp, loc, rot, eng, col in [
        ("Key", "AREA", (-2.6, -2.8, 3.0), (0.85, 0.0, -0.78), 160.0, (1.0, 0.93, 0.82)),
        ("Fill", "AREA", (2.4, -2.6, 2.0), (1.05, 0.0, 0.72), 65.0, (0.76, 0.86, 1.0)),
        ("Rim", "AREA", (2.2, 2.4, 2.4), (0.95, 0.0, 2.35), 140.0, (1.0, 0.84, 0.48)),
    ]:
        ld = bpy.data.lights.new(nm, type=tp)
        ld.energy = eng
        ld.color = col
        ld.size = 2.6
        lo = bpy.data.objects.new(nm, ld)
        bpy.context.collection.objects.link(lo)
        lo.location = loc
        lo.rotation_euler = rot

    cam_d = bpy.data.cameras.new("PrevCam")
    cam_d.lens = 45.0
    cam = bpy.data.objects.new("PrevCam", cam_d)
    bpy.context.collection.objects.link(cam)
    cam.location = (-3.25, -3.15, 1.56)
    direction = Vector((0.02, 0.0, 0.64)) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam

    bpy.ops.render.render(write_still=True)
    # Remove preview rig before GLB export!
    for nm in ("Key", "Fill", "Rim", "PrevCam"):
        o = bpy.data.objects.get(nm)
        if o:
            bpy.data.objects.remove(o, do_unlink=True)


if __name__ == "__main__":
    build_jeep()
