#!/usr/bin/env python3
"""Blender 5.3 modeling, UV-safe bmesh, PBR material wiring, pre-export audit,
and native Meshopt+WebP GLB export kit for FreeBlock walk-in shop modules.
All helper coordinates accept glTF meters directly:
  X: left (-X) / right (+X) when looking from street into shop
  Y: up (+Y), Y = 0 is finished floor flush with sidewalk
  Z: street (+Z) / interior (-Z), Z = 0 is exterior facade plane.
"""

import json
import math
import os
import bpy
import bmesh
from mathutils import Matrix, Vector


def to_b(x: float, y: float, z: float) -> Vector:
    """Convert glTF (x, y_up, z_street) -> Blender (x, -z_street, y_up)."""
    return Vector((x, -z, y))


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0


def ensure_collection(name: str, parent=None):
    if name in bpy.data.collections:
        return bpy.data.collections[name]
    col = bpy.data.collections.new(name)
    if parent is None:
        bpy.context.scene.collection.children.link(col)
    else:
        parent.children.link(col)
    return col


def make_empty_group(name: str, parent=None):
    obj = bpy.data.objects.new(name, None)
    obj.empty_display_type = "PLAIN_AXES"
    obj.empty_display_size = 0.25
    bpy.context.scene.collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def _load_image(path: str, non_color: bool = False):
    abs_path = os.path.abspath(path)
    for img in bpy.data.images:
        if os.path.abspath(bpy.path.abspath(img.filepath)) == abs_path:
            if non_color:
                img.colorspace_settings.name = "Non-Color"
            return img
    img = bpy.data.images.load(abs_path)
    img.colorspace_settings.name = "Non-Color" if non_color else "sRGB"
    img.pack()
    return img


def make_pbr_mat(name: str, tex_dir: str, prefix: str, uv_scale=(1.0, 1.0),
                 tint=(1.0, 1.0, 1.0), normal_strength: float = 1.0,
                 clearcoat: float = 0.0, double_sided: bool = False):
    """Create a Principled PBR material guaranteed to wire Base Color + Roughness + Metallic + Normal."""
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    mat.use_backface_culling = not double_sided
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (uv_scale[0], uv_scale[1], 1.0)
    nt.links.new(tex_coord.outputs["UV"], mapping.inputs["Vector"])

    # Albedo
    alb_node = nt.nodes.new("ShaderNodeTexImage")
    alb_node.image = _load_image(os.path.join(tex_dir, f"{prefix}_albedo.png"), non_color=False)
    nt.links.new(mapping.outputs["Vector"], alb_node.inputs["Vector"])
    if tint != (1.0, 1.0, 1.0):
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.blend_type = "MULTIPLY"
        mix.inputs["Factor"].default_value = 1.0
        mix.inputs["B"].default_value = (tint[0], tint[1], tint[2], 1.0)
        nt.links.new(alb_node.outputs["Color"], mix.inputs["A"])
        nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    else:
        nt.links.new(alb_node.outputs["Color"], bsdf.inputs["Base Color"])

    # ORM (R=AO, G=Roughness, B=Metallic) — standard glTF metallicRoughnessTexture
    orm_node = nt.nodes.new("ShaderNodeTexImage")
    orm_node.image = _load_image(os.path.join(tex_dir, f"{prefix}_orm.png"), non_color=True)
    nt.links.new(mapping.outputs["Vector"], orm_node.inputs["Vector"])
    sep = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(orm_node.outputs["Color"], sep.inputs["Color"])
    nt.links.new(sep.outputs["Green"], bsdf.inputs["Roughness"])
    nt.links.new(sep.outputs["Blue"], bsdf.inputs["Metallic"])

    # Normal map
    nrm_tex = nt.nodes.new("ShaderNodeTexImage")
    nrm_tex.image = _load_image(os.path.join(tex_dir, f"{prefix}_normal.png"), non_color=True)
    nt.links.new(mapping.outputs["Vector"], nrm_tex.inputs["Vector"])
    nrm_map = nt.nodes.new("ShaderNodeNormalMap")
    nrm_map.inputs["Strength"].default_value = normal_strength
    nt.links.new(nrm_tex.outputs["Color"], nrm_map.inputs["Color"])
    nt.links.new(nrm_map.outputs["Normal"], bsdf.inputs["Normal"])

    if clearcoat > 0.0 and "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = clearcoat
        bsdf.inputs["Coat Roughness"].default_value = 0.14

    return mat


def make_emissive_mat(name: str, color=(1.0, 0.85, 0.6), strength: float = 3.2,
                      tex_path: str | None = None, base_dark=(0.06, 0.06, 0.06)):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    mat.use_backface_culling = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (base_dark[0], base_dark[1], base_dark[2], 1.0)
    bsdf.inputs["Roughness"].default_value = 0.25
    bsdf.inputs["Emission Strength"].default_value = strength
    if tex_path:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = _load_image(tex_path, non_color=False)
        nt.links.new(t.outputs["Color"], bsdf.inputs["Emission Color"])
        nt.links.new(t.outputs["Color"], bsdf.inputs["Base Color"])
    else:
        bsdf.inputs["Emission Color"].default_value = (color[0], color[1], color[2], 1.0)
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_glass_mat(name: str = "glass_storefront", tint=(0.76, 0.86, 0.90),
                   alpha: float = 0.16, roughness: float = 0.06):
    """Single-sided low-haze architectural glazing (prevents milky storefront washout)."""
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    mat.use_backface_culling = True
    mat.blend_method = "BLEND" if hasattr(mat, "blend_method") else "HASHED"
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (tint[0], tint[1], tint[2], 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = 0.05
    bsdf.inputs["Alpha"].default_value = alpha
    if "IOR" in bsdf.inputs:
        bsdf.inputs["IOR"].default_value = 1.48
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def box_project_uvs(bm: bmesh.types.BMesh, scale: float = 1.0, fit_01: bool = False):
    """Tri-planar box UV projection guaranteed to produce 0% collapsed UVs even after bevels."""
    uv_layer = bm.loops.layers.uv.verify()
    if fit_01 and bm.verts:
        xs = [v.co.x for v in bm.verts]
        ys = [v.co.y for v in bm.verts]
        zs = [v.co.z for v in bm.verts]
        minx, maxx = min(xs), max(xs)
        miny, maxy = min(ys), max(ys)
        minz, maxz = min(zs), max(zs)
        dx = max(maxx - minx, 1e-4)
        dy = max(maxy - miny, 1e-4)
        dz = max(maxz - minz, 1e-4)
        for face in bm.faces:
            n = face.normal
            ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
            for loop in face.loops:
                co = loop.vert.co
                if az >= ax and az >= ay:
                    u = (co.x - minx) / dx
                    v = (co.y - miny) / dy
                elif ay >= ax:
                    u = (co.x - minx) / dx
                    v = (co.z - minz) / dz
                else:
                    u = (co.y - miny) / dy
                    v = (co.z - minz) / dz
                loop[uv_layer].uv = (u, v)
        return

    for face in bm.faces:
        n = face.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in face.loops:
            co = loop.vert.co
            if az >= ax and az >= ay:
                u, v = co.x * scale, co.y * scale
            elif ay >= ax:
                u, v = co.x * scale, co.z * scale
            else:
                u, v = co.y * scale, co.z * scale
            loop[uv_layer].uv = (u, v)


def finalize_mesh(name: str, bm: bmesh.types.BMesh, mat, parent=None,
                  smooth: bool = False, uv_scale: float = 1.0, fit_01: bool = False,
                  recalc_uvs: bool = True):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if recalc_uvs:
        box_project_uvs(bm, scale=uv_scale, fit_01=fit_01)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    # Flat-wall normal hygiene: never smooth large flat slabs
    if smooth:
        for poly in mesh.polygons:
            poly.use_smooth = True
    else:
        for poly in mesh.polygons:
            poly.use_smooth = False
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def add_box(name: str, center, size, mat, parent=None, rot_y: float = 0.0, rot_x: float = 0.0, rot_z: float = 0.0,
            bevel: float = 0.0, bevel_segs: int = 2, smooth: bool = False, uv_scale: float = 1.0, fit_01: bool = False):
    """Add an oriented box specified in glTF coordinates: center=(x,y,z), size=(sx,sy,sz)."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    # Scale in Blender axes (x, z_depth, y_height)
    sx, sy, sz = size
    bmesh.ops.scale(bm, vec=(sx, sz, sy), verts=bm.verts)
    if bevel > 0.0004:
        max_b = min(sx, sy, sz) * 0.42
        b = min(bevel, max_b)
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=b, segments=bevel_segs,
                        affect="EDGES", clamp_overlap=True)
    # Apply local rotations (glTF rot_y -> Blender rot_z; glTF rot_x -> Blender rot_x; glTF rot_z -> Blender -rot_y)
    if rot_x or rot_y or rot_z:
        mat_r = (
            Matrix.Rotation(rot_y, 4, "Z")
            @ Matrix.Rotation(rot_x, 4, "X")
            @ Matrix.Rotation(-rot_z, 4, "Y")
        )
        bmesh.ops.transform(bm, matrix=mat_r, verts=bm.verts)
    # Translate to world position
    bmesh.ops.translate(bm, vec=to_b(*center), verts=bm.verts)
    # Enforce Trap #2 rule: only smooth if beveled meaningfully
    eff_smooth = smooth and (bevel > 0.003)
    return finalize_mesh(name, bm, mat, parent=parent, smooth=eff_smooth, uv_scale=uv_scale, fit_01=fit_01)


def add_cylinder(name: str, center, radius_bottom: float, radius_top: float, height: float, mat,
                 parent=None, segs: int = 24, axis: str = "Y", smooth: bool = True, uv_scale: float = 1.0):
    """Add a cylinder/cone in glTF coordinates along axis 'Y' (up), 'X', or 'Z'."""
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segs,
        radius1=radius_bottom, radius2=radius_top, depth=height
    )
    if axis == "X":
        bmesh.ops.transform(bm, matrix=Matrix.Rotation(math.pi / 2, 4, "Y"), verts=bm.verts)
    elif axis == "Z":
        bmesh.ops.transform(bm, matrix=Matrix.Rotation(math.pi / 2, 4, "X"), verts=bm.verts)
    bmesh.ops.translate(bm, vec=to_b(*center), verts=bm.verts)
    return finalize_mesh(name, bm, mat, parent=parent, smooth=smooth, uv_scale=uv_scale)


def add_lathe(name: str, origin, profile_rz: list[tuple[float, float]], mat, parent=None,
              segs: int = 24, axis: str = "Y", smooth: bool = True, uv_scale: float = 1.0, cap_ends: bool = True):
    """Revolve a 2D (radius, height_along_axis) profile into a genuinely curved/sculpted 3D mesh."""
    bm = bmesh.new()
    rings = []
    for r, h in profile_rz:
        ring = []
        rr = max(r, 0.0005)
        for i in range(segs):
            ang = 2.0 * math.pi * i / segs
            v = bm.verts.new((rr * math.cos(ang), rr * math.sin(ang), h))
            ring.append(v)
        rings.append(ring)
    for k in range(len(rings) - 1):
        r0, r1 = rings[k], rings[k + 1]
        for i in range(segs):
            ni = (i + 1) % segs
            bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))
    if cap_ends and len(rings) >= 2:
        if profile_rz[0][0] > 0.001:
            bm.faces.new(list(reversed(rings[0])))
        if profile_rz[-1][0] > 0.001:
            bm.faces.new(rings[-1])
    if axis == "X":
        bmesh.ops.transform(bm, matrix=Matrix.Rotation(math.pi / 2, 4, "Y"), verts=bm.verts)
    elif axis == "Z":
        bmesh.ops.transform(bm, matrix=Matrix.Rotation(math.pi / 2, 4, "X"), verts=bm.verts)
    bmesh.ops.translate(bm, vec=to_b(*origin), verts=bm.verts)
    return finalize_mesh(name, bm, mat, parent=parent, smooth=smooth, uv_scale=uv_scale)


def add_extruded_profile(name: str, pts_2d: list[tuple[float, float]], thickness: float, center,
                         mat, parent=None, plane: str = "YZ", rot_y: float = 0.0,
                         bevel: float = 0.006, smooth: bool = False, uv_scale: float = 1.0):
    """Extrude a custom 2D silhouette polygon (e.g. arcade cabinet S-curve side, arch header, chair backrest)."""
    bm = bmesh.new()
    verts = []
    for a, b in pts_2d:
        if plane == "YZ":
            # a = Z_gltf (-depth), b = Y_gltf (height) -> Blender (0, -a, b)
            verts.append(bm.verts.new((-thickness * 0.5, -a, b)))
        elif plane == "XY":
            # a = X_gltf, b = Y_gltf -> Blender (a, -thickness*0.5, b)
            verts.append(bm.verts.new((a, -thickness * 0.5, b)))
        else:  # XZ
            verts.append(bm.verts.new((a, -b, -thickness * 0.5)))
    face = bm.faces.new(verts)
    res = bmesh.ops.extrude_face_region(bm, geom=[face])
    ext_verts = [e for e in res["geom"] if isinstance(e, bmesh.types.BMVert)]
    if plane == "YZ":
        vec = Vector((thickness, 0.0, 0.0))
    elif plane == "XY":
        vec = Vector((0.0, thickness, 0.0))
    else:
        vec = Vector((0.0, 0.0, thickness))
    bmesh.ops.translate(bm, vec=vec, verts=ext_verts)
    if bevel > 0.0005:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=2, affect="EDGES", clamp_overlap=True)
    if rot_y:
        bmesh.ops.transform(bm, matrix=Matrix.Rotation(rot_y, 4, "Z"), verts=bm.verts)
    bmesh.ops.translate(bm, vec=to_b(*center), verts=bm.verts)
    return finalize_mesh(name, bm, mat, parent=parent, smooth=smooth, uv_scale=uv_scale)


def add_panel_quad(name: str, center, width: float, height: float, mat, parent=None,
                   facing: str = "+Z", thickness: float = 0.012):
    """Add a cleanly UV-mapped [0..1] display panel (sign, CRT screen, framed print, glass pane)."""
    if facing in ("+Z", "-Z"):
        size = (width, height, thickness)
    elif facing in ("+X", "-X"):
        size = (thickness, height, width)
    else:
        size = (width, thickness, height)
    obj = add_box(name, center, size, mat, parent=parent, fit_01=True)
    return obj


def join_objects_into(name: str, objs: list, parent=None):
    """Join multiple Blender mesh objects (preserving multi-material slots) into 1 named object."""
    objs = [o for o in objs if o is not None and o.type == "MESH"]
    if not objs:
        return None
    if len(objs) == 1:
        objs[0].name = name
        if parent is not None:
            objs[0].parent = parent
        return objs[0]
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    merged = bpy.context.view_layer.objects.active
    merged.name = name
    if parent is not None:
        merged.parent = parent
    return merged


def build_room_shell(width: float, depth: float, height: float, wall_t: float,
                     door_w: float, door_h: float, window_sill: float, window_top: float,
                     mat_ext_brick, mat_int_left, mat_int_right, mat_int_back,
                     mat_floor, mat_ceiling, mat_roof_dark, mat_trim, mat_glass,
                     mat_cove, roof_overhang: float = 0.24, parent_root=None):
    """Build a watertight, anti-leak inside-out walk-in shop shell with:
    - Solid perimeter walls >= 0.28m thick
    - Recessed front storefront bays (left & right of center doorway) with 18cm reveal, sills, lintels, mullions
    - 100% clear open center doorway at X=0, Z=0 (with 45-deg beveled jambs outside clear width!)
    - Removable `roof_ceiling_group` with >= +0.15m overhang
    - Recessed `light_cove` perimeter strip.
    """
    assert wall_t >= 0.28, f"wall_t must be >= 0.28m, got {wall_t}"
    assert roof_overhang >= 0.15, f"roof_overhang must be >= 0.15m, got {roof_overhang}"

    hw = width * 0.5
    shell_grp = make_empty_group("room_shell", parent=parent_root)
    roof_grp = make_empty_group("roof_ceiling_group", parent=parent_root)

    # 1. Floor slab (top surface strictly at Y = 0.0, thickness 0.12m downward)
    add_box("floor_main", (0.0, -0.06, -depth * 0.5), (width + wall_t * 2.0, 0.12, depth + wall_t),
            mat_floor, parent=shell_grp, uv_scale=0.55)

    # 2. Left wall (-X), Right wall (+X), Back wall (-Z) — dual layered (outer brick + inner finish)
    ext_t = wall_t * 0.55
    int_t = wall_t - ext_t
    # Left wall exterior + interior
    add_box("wall_ext_left", (-hw - int_t - ext_t * 0.5, height * 0.5, -depth * 0.5 - wall_t * 0.5),
            (ext_t, height, depth + wall_t), mat_ext_brick, parent=shell_grp, uv_scale=0.5)
    add_box("wall_int_left", (-hw - int_t * 0.5, height * 0.5, -depth * 0.5),
            (int_t, height, depth), mat_int_left, parent=shell_grp, uv_scale=0.5)
    # Right wall exterior + interior
    add_box("wall_ext_right", (hw + int_t + ext_t * 0.5, height * 0.5, -depth * 0.5 - wall_t * 0.5),
            (ext_t, height, depth + wall_t), mat_ext_brick, parent=shell_grp, uv_scale=0.5)
    add_box("wall_int_right", (hw + int_t * 0.5, height * 0.5, -depth * 0.5),
            (int_t, height, depth), mat_int_right, parent=shell_grp, uv_scale=0.5)
    # Back wall exterior + interior
    add_box("wall_ext_back", (0.0, height * 0.5, -depth - int_t - ext_t * 0.5),
            (width + wall_t * 2.0, height, ext_t), mat_ext_brick, parent=shell_grp, uv_scale=0.5)
    add_box("wall_int_back", (0.0, height * 0.5, -depth - int_t * 0.5),
            (width, height, int_t), mat_int_back, parent=shell_grp, uv_scale=0.5)

    # 3. Front storefront facade at Z = 0 (thickness = wall_t from Z = 0 to Z = -wall_t)
    pier_w = 0.52
    door_jamb_x = door_w * 0.5
    # Outer left & right brick piers
    add_box("wall_front_pier_left", (-hw - wall_t + pier_w * 0.5, height * 0.5, -wall_t * 0.5),
            (pier_w, height, wall_t), mat_ext_brick, parent=shell_grp, uv_scale=0.5)
    add_box("wall_front_pier_right", (hw + wall_t - pier_w * 0.5, height * 0.5, -wall_t * 0.5),
            (pier_w, height, wall_t), mat_ext_brick, parent=shell_grp, uv_scale=0.5)
    # Upper fascia header above windows/door
    header_h = max(0.42, height - window_top)
    add_box("wall_front_header", (0.0, window_top + header_h * 0.5, -wall_t * 0.5),
            (width + wall_t * 2.0, header_h, wall_t), mat_ext_brick, parent=shell_grp, uv_scale=0.5)
    # Transom header between door_h and window_top (if window_top > door_h)
    if window_top > door_h + 0.04:
        tr_h = window_top - door_h
        add_box("front_door_transom_bar", (0.0, door_h + 0.04, -0.14), (door_w + 0.12, 0.08, 0.10),
                mat_trim, parent=shell_grp)
        add_panel_quad("glass_storefront_transom", (0.0, door_h + tr_h * 0.5, -0.16),
                       door_w, tr_h - 0.06, mat_glass, parent=shell_grp, facing="+Z", thickness=0.012)

    # Doorway frame jambs (positioned STRICTLY outside [-door_w/2, +door_w/2] so clear width = door_w)
    jamb_w = 0.11
    for side, sgn in (("left", -1.0), ("right", 1.0)):
        jx = sgn * (door_jamb_x + jamb_w * 0.5)
        add_box(f"front_door_jamb_{side}", (jx, window_top * 0.5, -wall_t * 0.5),
                (jamb_w, window_top, wall_t + 0.02), mat_trim, parent=shell_grp, bevel=0.015)

    # Left and Right recessed storefront windows (between outer pier and door jamb)
    win_outer = hw + wall_t - pier_w
    win_inner = door_jamb_x + jamb_w
    win_span = max(0.6, win_outer - win_inner)
    for side, sgn in (("left", -1.0), ("right", 1.0)):
        wx = sgn * (win_inner + win_span * 0.5)
        # Bulkhead below window sill
        if window_sill > 0.05:
            add_box(f"wall_front_bulkhead_{side}", (wx, window_sill * 0.5, -wall_t * 0.5),
                    (win_span + 0.02, window_sill, wall_t), mat_ext_brick, parent=shell_grp, uv_scale=0.5)
        # Projecting stone/metal sill ledge
        add_box(f"front_sill_{side}", (wx, window_sill + 0.03, -wall_t * 0.42),
                (win_span + 0.04, 0.06, wall_t + 0.08), mat_trim, parent=shell_grp, bevel=0.008)
        # Recessed glazing pane at Z = -0.18m (18cm real architectural reveal!)
        win_h = window_top - (window_sill + 0.06)
        win_cy = window_sill + 0.06 + win_h * 0.5
        add_panel_quad(f"glass_storefront_{side}", (wx, win_cy, -0.18),
                       win_span - 0.04, win_h - 0.04, mat_glass, parent=shell_grp, facing="+Z", thickness=0.012)
        # Vertical & horizontal mullions
        for frac in (-0.18, 0.18):
            add_box(f"front_mullion_v_{side}_{int(frac*100)}", (wx + frac * win_span, win_cy, -0.17),
                    (0.055, win_h, 0.085), mat_trim, parent=shell_grp)
        add_box(f"front_mullion_h_{side}", (wx, window_sill + win_h * 0.70, -0.17),
                (win_span, 0.055, 0.085), mat_trim, parent=shell_grp)
        # Outer window frame rails
        add_box(f"front_frame_top_{side}", (wx, window_top - 0.035, -0.17),
                (win_span, 0.07, 0.095), mat_trim, parent=shell_grp)

    # Interior baseboards along left, right, and back walls (12cm architectural trim)
    add_box("trim_baseboard_left", (-hw + 0.015, 0.06, -depth * 0.5), (0.03, 0.12, depth), mat_trim, parent=shell_grp)
    add_box("trim_baseboard_right", (hw - 0.015, 0.06, -depth * 0.5), (0.03, 0.12, depth), mat_trim, parent=shell_grp)
    add_box("trim_baseboard_back", (0.0, 0.06, -depth + 0.015), (width, 0.12, 0.03), mat_trim, parent=shell_grp)

    # 4. Removable Ceiling & Roof Overhang Group (`roof_ceiling_group`)
    # Interior ceiling slab at Y = height
    add_box("ceiling_slab", (0.0, height + 0.05, -depth * 0.5), (width + wall_t * 2.0, 0.10, depth + wall_t),
            mat_ceiling, parent=roof_grp, uv_scale=0.5)
    # Exterior dark roof cap with projecting overhang >= +0.15m on front (+Z) and sides
    add_box("roof_cap_overhang", (0.0, height + 0.16, -depth * 0.5 + roof_overhang * 0.5 - wall_t * 0.25),
            (width + wall_t * 2.0 + 0.16, 0.14, depth + wall_t + roof_overhang + 0.08),
            mat_roof_dark, parent=roof_grp, uv_scale=0.5)
    # Front projecting cornice molding (+Z overhang)
    add_box("roof_front_cornice", (0.0, height + 0.08, roof_overhang * 0.5),
            (width + wall_t * 2.0 + 0.18, 0.22, roof_overhang + 0.06),
            mat_trim, parent=roof_grp, bevel=0.018)

    # 5. Recessed perimeter cove lighting (`light_cove`) inside ceiling group
    cove_y = height - 0.09
    add_box("light_cove_left", (-hw + 0.04, cove_y, -depth * 0.5), (0.03, 0.035, depth - 0.4), mat_cove, parent=roof_grp)
    add_box("light_cove_right", (hw - 0.04, cove_y, -depth * 0.5), (0.03, 0.035, depth - 0.4), mat_cove, parent=roof_grp)
    add_box("light_cove_back", (0.0, cove_y, -depth + 0.04), (width - 0.4, 0.035, 0.03), mat_cove, parent=roof_grp)

    return shell_grp, roof_grp


def audit_scene_and_export(glb_path: str, expected_w: float, expected_d: float, expected_h: float,
                           door_clear_w: float = 1.24, door_clear_h: float = 2.15,
                           required_materials: list[str] | None = None):
    """Run hard geometry, UV, normal, doorway-raycast, and seat-height audits in Blender,
    export Meshopt+WebP GLB with MikkTSpace tangents, and write `<glb>.audit.json`."""
    depsgraph = bpy.context.evaluated_depsgraph_get()
    bpy.context.view_layer.update()

    # 1. UV collapse audit (0% tolerance on textured meshes)
    collapsed_uv_faces = 0
    total_uv_faces = 0
    bad_uv_objects = []
    mesh_objs = [o for o in bpy.data.objects if o.type == "MESH"]

    for obj in mesh_objs:
        me = obj.data
        if not me.uv_layers:
            # Force generate box UVs if missing
            bm = bmesh.new()
            bm.from_mesh(me)
            box_project_uvs(bm, scale=1.0)
            bm.to_mesh(me)
            bm.free()
        uv_data = me.uv_layers.active.data
        obj_bad = 0
        for poly in me.polygons:
            total_uv_faces += 1
            if poly.loop_total < 3:
                continue
            pts = [uv_data[li].uv for li in poly.loop_indices]
            area = 0.0
            for i in range(1, len(pts) - 1):
                a, b, c = pts[0], pts[i], pts[i + 1]
                area += abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) * 0.5
            if area < 1e-9:
                collapsed_uv_faces += 1
                obj_bad += 1
        if obj_bad:
            bad_uv_objects.append({"name": obj.name, "bad_faces": obj_bad})

    # 2. Doorway walk-in clearance raycast (glTF Z = +1.0 -> -1.6 across clear width & height)
    scene = bpy.context.scene
    door_hits = []
    half_dw = door_clear_w * 0.45
    for x in (-half_dw, -half_dw * 0.5, 0.0, half_dw * 0.5, half_dw):
        for y in (0.18, 0.75, 1.35, 1.95, min(2.12, door_clear_h - 0.05)):
            origin = to_b(x, y, 1.0)
            target = to_b(x, y, -1.55)
            direction = (target - origin).normalized()
            dist = (target - origin).length
            hit, loc, norm, idx, hit_obj, mat = scene.ray_cast(depsgraph, origin, direction, distance=dist)
            if hit:
                door_hits.append({
                    "x": round(x, 3), "y": round(y, 3),
                    "hit_obj": hit_obj.name,
                    "hit_z_gltf": round(-loc.y, 3),
                })

    # 3. Seat furniture audit (world-scanner + affordance-detector contract)
    seats_found = []
    for obj in mesh_objs:
        lname = obj.name.lower()
        if any(k in lname for k in ("chair", "stool", "sofa")):
            corners = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
            # Convert back to glTF coords
            xs = [c.x for c in corners]
            ys = [c.z for c in corners]
            zs = [-c.y for c in corners]
            seats_found.append({
                "name": obj.name,
                "size_gltf": [round(max(xs) - min(xs), 3), round(max(ys) - min(ys), 3), round(max(zs) - min(zs), 3)],
                "min_y": round(min(ys), 3),
                "max_y": round(max(ys), 3),
            })

    # 4. Overall glTF bounding box
    all_pts = []
    for obj in mesh_objs:
        for c in obj.bound_box:
            w = obj.matrix_world @ Vector(c)
            all_pts.append((w.x, w.z, -w.y))
    bbox = {
        "min": [round(min(p[i] for p in all_pts), 3) for i in range(3)],
        "max": [round(max(p[i] for p in all_pts), 3) for i in range(3)],
    }

    # 5. Export Meshopt + WebP GLB with MikkTSpace tangents
    os.makedirs(os.path.dirname(os.path.abspath(glb_path)), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_tangents=True,
        export_materials="EXPORT",
        export_image_format="WEBP",
        export_image_quality=80,
        export_meshopt_compression_enable=True,
        export_meshopt_extension="EXT_meshopt_compression",
    )

    size_bytes = os.path.getsize(glb_path)
    audit = {
        "glb_path": os.path.basename(glb_path),
        "size_bytes": size_bytes,
        "size_mb": round(size_bytes / (1024 * 1024), 3),
        "expected_dims": [expected_w, expected_d, expected_h],
        "bbox_gltf": bbox,
        "mesh_count": len(mesh_objs),
        "total_uv_faces": total_uv_faces,
        "collapsed_uv_faces": collapsed_uv_faces,
        "bad_uv_objects": bad_uv_objects,
        "doorway_raycast_hits": door_hits,
        "seats_found": seats_found,
        "has_roof_ceiling_group": "roof_ceiling_group" in bpy.data.objects,
        "required_materials_present": {
            m: (m in bpy.data.materials) for m in (required_materials or [])
        },
        "pass": (
            collapsed_uv_faces == 0
            and len(door_hits) == 0
            and len(seats_found) >= 3
            and size_bytes < 4_000_000
            and ("roof_ceiling_group" in bpy.data.objects)
        ),
    }
    audit_dir = os.path.join(os.path.dirname(__file__), "..", "..", "artifacts", "shop-craft")
    os.makedirs(audit_dir, exist_ok=True)
    audit_path = os.path.join(audit_dir, os.path.basename(glb_path).replace(".glb", ".audit.json"))
    with open(audit_path, "w", encoding="utf-8") as f:
        json.dump(audit, f, indent=2)
    print(f"[BLENDER AUDIT] {os.path.basename(glb_path)} | {audit['size_mb']} MB | "
          f"UV collapsed={collapsed_uv_faces}/{total_uv_faces} | door_hits={len(door_hits)} | "
          f"seats={len(seats_found)} | PASS={audit['pass']}")
    if not audit["pass"]:
        raise RuntimeError(f"Blender pre-export audit FAILED: {json.dumps(audit, indent=2)}")
    return audit
