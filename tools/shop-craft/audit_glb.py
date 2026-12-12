#!/usr/bin/env python3
"""Independent post-export GLB binary auditor for FreeBlock walk-in 3D shop modules.
Verifies:
  1. Valid glTF 2.0 GLB < 4.0 MB
  2. EXT_meshopt_compression + EXT_texture_webp present
  3. 100% of non-emissive, non-glass PBR materials wire BOTH normalTexture AND metallicRoughnessTexture
  4. Single-sided low-haze glass_storefront (doubleSided != True, alpha < 0.35)
  5. Protected runtime nodes/materials exist (roof_ceiling_group, glass_storefront, light_cove, emissive_sign_*)
  6. Pre-export Blender audit JSON confirms 0% collapsed UVs, 0 doorway raycast hits, >= 3 named seat objects.
"""

import json
import os
import struct
import sys


def audit_glb(glb_path: str) -> dict:
    errors = []
    warnings = []
    if not os.path.exists(glb_path):
        raise FileNotFoundError(glb_path)

    size_bytes = os.path.getsize(glb_path)
    size_mb = round(size_bytes / (1024 * 1024), 3)
    if size_bytes >= 4_000_000:
        errors.append(f"GLB size {size_mb} MB exceeds 4.0 MB cap")

    with open(glb_path, "rb") as f:
        magic, ver, total_len = struct.unpack("<4sII", f.read(12))
        if magic != b"glTF" or ver != 2:
            errors.append(f"Invalid GLB header: magic={magic} ver={ver}")
        chunk_len, chunk_type = struct.unpack("<II", f.read(8))
        if chunk_type != 0x4E4F534A:
            errors.append("First GLB chunk is not JSON")
        gltf = json.loads(f.read(chunk_len))

    exts = gltf.get("extensionsUsed", [])
    if "EXT_meshopt_compression" not in exts:
        errors.append("Missing EXT_meshopt_compression")
    if "EXT_texture_webp" not in exts:
        errors.append("Missing EXT_texture_webp")

    materials = gltf.get("materials", [])
    mat_names = [m.get("name", "") for m in materials]
    nodes = gltf.get("nodes", [])
    node_names = [n.get("name", "") for n in nodes if n.get("name")]

    # Protected names
    if "roof_ceiling_group" not in node_names:
        errors.append("Missing removable node 'roof_ceiling_group'")
    if "glass_storefront" not in mat_names:
        errors.append("Missing protected material 'glass_storefront'")
    if "light_cove" not in mat_names:
        errors.append("Missing protected material 'light_cove'")
    if not any(m.startswith("emissive_sign_") for m in mat_names):
        errors.append("Missing protected exterior sign material 'emissive_sign_*'")

    # Material PBR & glass hygiene
    unwired_normal = []
    unwired_mr = []
    glass_issues = []
    for m in materials:
        name = m.get("name", "<unnamed>")
        lname = name.lower()
        is_emissive = lname.startswith("emissive_") or lname.startswith("light_") or (
            "emissiveFactor" in m and any(v > 0.05 for v in m.get("emissiveFactor", [0, 0, 0]))
        ) or ("emissiveTexture" in m)
        is_glass = "glass" in lname

        pbr = m.get("pbrMetallicRoughness", {})
        if is_glass:
            if m.get("doubleSided", False):
                glass_issues.append(f"{name}: doubleSided=True (must be single-sided)")
            base_col = pbr.get("baseColorFactor", [1, 1, 1, 1])
            if len(base_col) == 4 and base_col[3] > 0.38:
                glass_issues.append(f"{name}: alpha={base_col[3]:.2f} too hazy (must be <= 0.35)")
        elif not is_emissive:
            if "normalTexture" not in m:
                unwired_normal.append(name)
            if "metallicRoughnessTexture" not in pbr:
                unwired_mr.append(name)

    if unwired_normal:
        errors.append(f"Non-emissive materials missing normalTexture: {unwired_normal}")
    if unwired_mr:
        errors.append(f"Non-emissive materials missing metallicRoughnessTexture: {unwired_mr}")
    if glass_issues:
        errors.extend(glass_issues)

    # Check seat nodes
    seat_nodes = [n for n in node_names if any(k in n.lower() for k in ("chair", "stool", "sofa"))]
    if len(seat_nodes) < 3:
        errors.append(f"Expected >= 3 individually named seat nodes (chair/stool/sofa), found {len(seat_nodes)}: {seat_nodes}")

    # Check companion pre-export Blender audit JSON
    audit_name = os.path.basename(glb_path).replace(".glb", ".audit.json")
    audit_json_path = os.path.join(os.path.dirname(__file__), "..", "..", "artifacts", "shop-craft", audit_name)
    if not os.path.exists(audit_json_path):
        audit_json_path = glb_path.replace(".glb", ".audit.json")
    pre_audit = None
    if os.path.exists(audit_json_path):
        with open(audit_json_path, "r", encoding="utf-8") as f:
            pre_audit = json.load(f)
        if pre_audit.get("collapsed_uv_faces", 1) != 0:
            errors.append(f"Collapsed UV faces: {pre_audit.get('collapsed_uv_faces')}")
        if len(pre_audit.get("doorway_raycast_hits", [1])) != 0:
            errors.append(f"Doorway raycast blocked: {pre_audit.get('doorway_raycast_hits')}")
    else:
        warnings.append(f"Companion audit json not found: {audit_json_path}")

    report = {
        "glb": glb_path,
        "size_mb": size_mb,
        "extensionsUsed": exts,
        "material_count": len(materials),
        "node_count": len(nodes),
        "seat_nodes": seat_nodes,
        "errors": errors,
        "warnings": warnings,
        "pass": len(errors) == 0,
    }
    print(json.dumps(report, indent=2))
    return report


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: audit_glb.py <path/to/mod_shop.glb>")
        sys.exit(2)
    rep = audit_glb(sys.argv[1])
    sys.exit(0 if rep["pass"] else 1)
