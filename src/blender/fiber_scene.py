"""Procedural 3D Scene Generator for Phase 3: Plant Fiber & Microbe Decomposition.
Version: 4.0 (Scientific Documentary Grade: 90+ Score Target)

Scene ID: C02_S004
NOTE: This is a SCHEMATIC CG representation (模式図), NOT actual microscopy footage.

Scientific Basis & Visual Narrative:
  0-2s (F1-60)   : Pristine hierarchical cellulose microfibril architecture (48 fine braided strands).
  2-4s (F61-120)  : Specific adhesion of Fibrobacter succinogenes (capsule rods, groove-aligned)
                     and Ruminococcus albus (pili-anchored diplococci chains).
  4-7s (F121-210) : Enzymatic hydrolysis: cellulosome cavitation pitting & longitudinal channel erosion;
                     microfibril thinning, fraying, and localized fracture.
  7-10s (F211-300): Microbial fermentation: intracellular hexose metabolism producing diffusing VFA
                     (acetate/propionate/butyrate) metabolite clouds FROM microbe cell surfaces.

Camera Design (v4.0):
  F1   : Wide establishing shot — full fiber bundle visible in frame with context.
  F90  : Medium shot — microbes approaching and attaching, fiber surface detail.
  F180 : Close-medium on erosion zone — enzymatic damage with surrounding context.
  F300 : Medium pull-back — dispersed VFA metabolites in environment, final state.
"""
import sys
import os
import argparse
import math
import random
from pathlib import Path

# Self-contained path resolution: ensure project root is in sys.path
_PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
if str(_PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(_PROJECT_ROOT))


def parse_args():
    args_list = sys.argv
    if "--" in args_list:
        script_args = args_list[args_list.index("--") + 1:]
    else:
        script_args = []

    parser = argparse.ArgumentParser(description="Blender Fiber Decomposition Generator v4.0")
    parser.add_argument("--spec", type=str, default="projects/herbivores/scenes/C02_S004.json", help="Scene spec JSON")
    parser.add_argument("--output", type=str, default="/tmp/fiber_frame.png", help="Output PNG path")
    parser.add_argument("--frame", type=int, default=1, help="Frame number to render (1-300)")
    parser.add_argument("--samples", type=int, default=64, help="Render samples")
    parser.add_argument("--res-x", type=int, default=1920, help="Resolution width")
    parser.add_argument("--res-y", type=int, default=1080, help="Resolution height")
    parser.add_argument("--device", type=str, default="CUDA", choices=["CUDA", "OPTIX"])
    parser.add_argument("--save-blend", type=str, default="", help="Save .blend file path")
    parser.add_argument("--camera-variant", type=int, default=0,
                        help="Camera angle variant for multi-camera proposal (0=default, 1=high, 2=low-angle, 3=orbital)")
    return parser.parse_args(script_args)


# ─────────────────────────────────────────────────────────────
# SHADERS
# ─────────────────────────────────────────────────────────────

def create_cellulose_shader(time_sec: float):
    """PBR Subsurface cellulose microfibril shader with procedural micro-grooves and lignin patches."""
    import bpy
    mat = bpy.data.materials.new(name="CelluloseFibrilShader_v4")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()

    output_node = nodes.new(type="ShaderNodeOutputMaterial")
    bsdf = nodes.new(type="ShaderNodeBsdfPrincipled")
    noise_fine = nodes.new(type="ShaderNodeTexNoise")
    noise_coarse = nodes.new(type="ShaderNodeTexNoise")
    color_ramp = nodes.new(type="ShaderNodeValToRGB")
    bump_node = nodes.new(type="ShaderNodeBump")

    # Fine noise for longitudinal micro-grooves (high frequency along fiber axis)
    noise_fine.inputs["Scale"].default_value = 48.0
    noise_fine.inputs["Detail"].default_value = 10.0
    noise_fine.inputs["Roughness"].default_value = 0.75

    # Coarse noise for vegetative color variation (patches of lignin/hemicellulose)
    noise_coarse.inputs["Scale"].default_value = 5.5
    noise_coarse.inputs["Detail"].default_value = 5.0

    deg_prog = min(1.0, max(0.0, (time_sec - 3.8) / 3.8))

    # Color Ramp: Vegetal amber-green transitioning to degraded brownish cellulose
    color_ramp.color_ramp.elements[0].position = 0.22
    color_ramp.color_ramp.elements[0].color = (
        0.36 - 0.14 * deg_prog,
        0.52 - 0.20 * deg_prog,
        0.20 - 0.07 * deg_prog,
        1.0,
    )
    color_ramp.color_ramp.elements[1].position = 0.78
    color_ramp.color_ramp.elements[1].color = (
        0.65 - 0.16 * deg_prog,
        0.48 - 0.20 * deg_prog,
        0.24 - 0.09 * deg_prog,
        1.0,
    )

    bump_node.inputs["Strength"].default_value = 0.60 + 0.30 * deg_prog
    bump_node.inputs["Distance"].default_value = 0.06

    # Principled BSDF with Subsurface Scattering for organic translucency
    try:
        bsdf.inputs["Subsurface Weight"].default_value = 0.35
        bsdf.inputs["Subsurface Radius"].default_value = (0.50, 0.70, 0.30)
    except KeyError:
        if "Subsurface" in bsdf.inputs:
            bsdf.inputs["Subsurface"].default_value = 0.35

    bsdf.inputs["Roughness"].default_value = 0.40 + 0.30 * deg_prog

    links.new(noise_coarse.outputs["Fac"], color_ramp.inputs["Fac"])
    links.new(color_ramp.outputs["Color"], bsdf.inputs["Base Color"])
    links.new(noise_fine.outputs["Fac"], bump_node.inputs["Height"])
    links.new(bump_node.outputs["Normal"], bsdf.inputs["Normal"])
    links.new(bsdf.outputs["BSDF"], output_node.inputs["Surface"])
    return mat


def create_microbe_shader(species: str):
    """Organic cellular membrane shader with subsurface scattering and surface micro-texture."""
    import bpy
    mat = bpy.data.materials.new(name=f"MicrobeShader_{species}_v4")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()

    output_node = nodes.new(type="ShaderNodeOutputMaterial")
    bsdf = nodes.new(type="ShaderNodeBsdfPrincipled")

    # Surface micro-bumps: two layers of noise for cellular membrane irregularity
    noise_fine = nodes.new(type="ShaderNodeTexNoise")
    noise_coarse = nodes.new(type="ShaderNodeTexNoise")
    bump_fine = nodes.new(type="ShaderNodeBump")
    bump_coarse = nodes.new(type="ShaderNodeBump")

    noise_fine.inputs["Scale"].default_value = 60.0
    noise_fine.inputs["Detail"].default_value = 6.0
    noise_coarse.inputs["Scale"].default_value = 15.0
    noise_coarse.inputs["Detail"].default_value = 3.0

    bump_fine.inputs["Strength"].default_value = 0.18
    bump_fine.inputs["Distance"].default_value = 0.02
    bump_coarse.inputs["Strength"].default_value = 0.12
    bump_coarse.inputs["Distance"].default_value = 0.05

    # Color variation noise
    color_noise = nodes.new(type="ShaderNodeTexNoise")
    color_noise.inputs["Scale"].default_value = 8.0
    color_noise.inputs["Detail"].default_value = 4.0
    color_mix = nodes.new(type="ShaderNodeMixRGB")
    color_mix.blend_type = "MIX"
    color_mix.inputs["Fac"].default_value = 0.15

    if species == "fibrobacter":
        # Curved coccobacillus rod: jade-cyan membrane
        base_color = (0.14, 0.62, 0.48, 1.0)
        alt_color = (0.10, 0.50, 0.38, 1.0)
        sss_color = (0.22, 0.80, 0.60)
        roughness = 0.28
        sss_weight = 0.50
    elif species == "ruminococcus":
        # Cocci: warm golden-amber cell envelope
        base_color = (0.72, 0.54, 0.20, 1.0)
        alt_color = (0.60, 0.44, 0.16, 1.0)
        sss_color = (0.85, 0.60, 0.25)
        roughness = 0.34
        sss_weight = 0.45
    elif species == "protozoan":
        # Large ciliate: opalescent eukaryotic cytoplasm
        base_color = (0.38, 0.68, 0.78, 1.0)
        alt_color = (0.30, 0.58, 0.70, 1.0)
        sss_color = (0.50, 0.80, 0.90)
        roughness = 0.20
        sss_weight = 0.60
    else:  # pili / enzyme / generic
        base_color = (0.90, 0.80, 0.38, 1.0)
        alt_color = (0.80, 0.70, 0.30, 1.0)
        sss_color = (0.95, 0.85, 0.45)
        roughness = 0.42
        sss_weight = 0.18

    color_mix.inputs["Color1"].default_value = base_color
    color_mix.inputs["Color2"].default_value = alt_color

    try:
        bsdf.inputs["Subsurface Weight"].default_value = sss_weight
        bsdf.inputs["Subsurface Radius"].default_value = sss_color
    except KeyError:
        if "Subsurface" in bsdf.inputs:
            bsdf.inputs["Subsurface"].default_value = sss_weight

    bsdf.inputs["Roughness"].default_value = roughness

    # Shader graph wiring
    links.new(color_noise.outputs["Fac"], color_mix.inputs["Fac"])
    links.new(color_mix.outputs["Color"], bsdf.inputs["Base Color"])
    links.new(noise_fine.outputs["Fac"], bump_fine.inputs["Height"])
    links.new(noise_coarse.outputs["Fac"], bump_coarse.inputs["Height"])
    links.new(bump_coarse.outputs["Normal"], bump_fine.inputs["Normal"])
    links.new(bump_fine.outputs["Normal"], bsdf.inputs["Normal"])
    links.new(bsdf.outputs["BSDF"], output_node.inputs["Surface"])
    return mat


def create_vfa_metabolite_shader(vfa_type: str = "acetate"):
    """Soft emission shader for VFA metabolites — color-coded by acid type, moderate glow."""
    import bpy
    mat = bpy.data.materials.new(name=f"VFAShader_{vfa_type}_v4")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()

    output_node = nodes.new(type="ShaderNodeOutputMaterial")

    # Mix emission with translucent BSDF for softer, less overwhelming glow
    emission = nodes.new(type="ShaderNodeEmission")
    translucent = nodes.new(type="ShaderNodeBsdfTranslucent")
    mix_shader = nodes.new(type="ShaderNodeMixShader")
    mix_shader.inputs["Fac"].default_value = 0.6  # 60% emission, 40% translucent

    if vfa_type == "acetate":
        color = (0.20, 0.85, 0.95, 1.0)  # Soft cyan (60-70% abundance)
    elif vfa_type == "propionate":
        color = (0.90, 0.75, 0.30, 1.0)  # Warm amber (15-20%)
    elif vfa_type == "butyrate":
        color = (0.85, 0.50, 0.90, 1.0)  # Soft violet (10-15%)
    else:
        color = (0.20, 0.85, 0.95, 1.0)

    emission.inputs["Color"].default_value = color
    emission.inputs["Strength"].default_value = 2.5  # Reduced from 6.0 for readability
    translucent.inputs["Color"].default_value = color

    links.new(translucent.outputs["BSDF"], mix_shader.inputs[1])
    links.new(emission.outputs["Emission"], mix_shader.inputs[2])
    links.new(mix_shader.outputs["Shader"], output_node.inputs["Surface"])
    return mat


# ─────────────────────────────────────────────────────────────
# GEOMETRY BUILDERS
# ─────────────────────────────────────────────────────────────

def build_hierarchical_fiber_bundle(scene, time_sec: float, fiber_mat):
    """Build 48 intertwined microfibrils: thinner, denser, more varied than v3.

    Architecture mimics cellulose microfibril bundles (3-5nm individual, 20-50nm bundles)
    arranged in multi-layer mesh network of a plant cell wall.
    """
    import bpy

    deg_prog = min(1.0, max(0.0, (time_sec - 3.8) / 3.8))
    num_strands = 48

    for i in range(num_strands):
        seed = i * 1.618033
        # 4 concentric layers: crystalline core → outer braided lamellae
        if i < 10:
            layer = 0  # Dense crystalline core
            base_r = 0.12 + math.sin(seed * 3.5) * 0.03
        elif i < 22:
            layer = 1  # Inner lamella
            base_r = 0.25 + math.sin(seed * 4.0) * 0.05
        elif i < 36:
            layer = 2  # Middle lamella
            base_r = 0.38 + math.sin(seed * 4.5) * 0.06
        else:
            layer = 3  # Outer loose fibrils
            base_r = 0.50 + math.sin(seed * 5.0) * 0.08

        base_angle = (i / float(num_strands)) * math.pi * 2.0

        curve_data = bpy.data.curves.new(name=f"MicrofibrilCurve_{i}", type="CURVE")
        curve_data.dimensions = "3D"
        curve_data.resolution_u = 16

        # Finer fibrils: bevel varies from 0.015 (thinnest) to 0.038 (thickest)
        thickness_variation = (i % 7) * 0.004
        init_bevel = 0.015 + thickness_variation
        erosion_factor = 1.0 - deg_prog * 0.70 if layer < 2 else 1.0 - deg_prog * 0.50
        curve_data.bevel_depth = init_bevel * max(0.08, erosion_factor)
        curve_data.bevel_resolution = 3

        spline = curve_data.splines.new("BEZIER")
        num_points = 9  # More control points for smoother curvature
        spline.bezier_points.add(num_points - 1)

        y_start, y_end = -4.0, 4.0
        for p_idx in range(num_points):
            t = p_idx / (num_points - 1)
            py = y_start + t * (y_end - y_start)

            # Helical braiding with per-layer twist rate
            twist_rate = 0.50 + 0.20 * layer
            twist = base_angle + py * twist_rate
            r = base_r * (1.0 + 0.10 * math.sin(py * 2.8 + seed))

            # Natural waviness variation per strand
            wave_x = math.sin(py * 1.5 + seed * 2.3) * 0.04 * (layer + 1)
            wave_z = math.cos(py * 1.8 + seed * 3.1) * 0.03 * (layer + 1)

            px = math.cos(twist) * r + wave_x
            pz = math.sin(twist) * r + wave_z

            # Localized enzymatic erosion (4.0s - 7.0s):
            if deg_prog > 0.05 and abs(py) < 1.8:
                erosion_intensity = (1.0 - abs(py) / 1.8) * deg_prog
                erosion_depth = erosion_intensity * (0.15 + 0.12 * math.cos(seed * 3.0))
                fray_radial = erosion_intensity * (0.22 + 0.20 * math.sin(seed * 5.0 + py))

                if layer == 0:
                    # Core: cavitation hollows — fiber thins and buckles inward
                    r_eroded = max(0.03, r - erosion_depth)
                    px = math.cos(twist) * r_eroded + wave_x
                    pz = math.sin(twist) * r_eroded + wave_z
                elif layer == 1:
                    # Inner lamella: longitudinal groove channels
                    px += math.cos(twist * 1.5) * erosion_depth * 0.6
                    pz += math.sin(twist * 1.5) * erosion_depth * 0.6
                else:
                    # Outer fibrils: unravel, peel outward
                    px += math.cos(twist * 2.5) * fray_radial
                    pz += math.sin(twist * 2.5) * fray_radial

                # Localized fracture: some strands snap in late stage
                if deg_prog > 0.55 and (i % 5 == 0) and abs(py) < 0.6:
                    snap_angle = seed * 7.0
                    px += math.cos(snap_angle) * 0.15 * deg_prog
                    pz += math.sin(snap_angle) * 0.12 * deg_prog

            bp = spline.bezier_points[p_idx]
            bp.co = (px, py, pz)
            bp.handle_left_type = "AUTO"
            bp.handle_right_type = "AUTO"

        obj = bpy.data.objects.new(f"Microfibril_{i}", curve_data)
        curve_data.materials.append(fiber_mat)
        scene.collection.objects.link(obj)


def _create_capsule(bpy, name, radius, length, location, rotation, mat, seed=0.0):
    """Create a curved capsule shape (cylinder + 2 hemisphere end-caps) for rod bacteria.

    Uses a bmesh UV sphere split at the equator and shifted by +/- length/2,
    with a subtle crescent bend and micro-bump organic variation.
    """
    import bmesh

    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()
    # Odd v_segments ensures no vertices sit exactly on z=0, cleanly separating hemispheres
    bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=15, radius=radius)

    half_len = length * 0.5
    max_z = half_len + radius
    for v in bm.verts:
        if v.co.z > 0.0:
            v.co.z += half_len
        else:
            v.co.z -= half_len

        # Subtle crescent curvature characteristic of Fibrobacter succinogenes
        norm_z = v.co.z / max_z if max_z > 0 else 0.0
        v.co.x += radius * 0.45 * (1.0 - norm_z * norm_z)

        # Subtle organic membrane irregularity
        bump = 1.0 + 0.05 * math.sin(v.co.z * 25.0 + seed) * math.cos(v.co.y * 20.0 + seed)
        v.co.x *= bump
        v.co.y *= bump

    bm.to_mesh(mesh)
    bm.free()

    rod = bpy.data.objects.new(name, mesh)
    rod.location = location
    rod.rotation_euler = rotation
    bpy.context.scene.collection.objects.link(rod)

    # Smooth shading on polygons
    for poly in mesh.polygons:
        poly.use_smooth = True

    subsurf = rod.modifiers.new(name="Capsule_Smooth", type="SUBSURF")
    subsurf.levels = 1
    subsurf.render_levels = 1

    rod.data.materials.append(mat)
    return rod


def build_fibrobacter_rods(scene, time_sec: float, mat, pili_mat):
    """Build Fibrobacter succinogenes: curved capsule-shaped rod bacilli
    aligned along fiber grooves with OMV budding.

    Key improvements v4.0:
    - Capsule shape (rounded end-caps) instead of flat cylinders
    - Subdivision surface for smooth organic appearance
    - Reduced count for less visual clutter (28 instead of 36)
    - Better spatial distribution
    """
    import bpy

    attach_prog = min(1.0, max(0.0, (time_sec - 1.6) / 2.2))
    deg_prog = min(1.0, max(0.0, (time_sec - 3.8) / 3.8))

    num_bacteria = 28
    for fb in range(num_bacteria):
        seed = fb * 2.71828
        # Initial positions: distributed in surrounding fluid
        init_x = math.sin(seed * 4) * 1.8
        init_y = math.cos(seed * 2) * 2.5
        init_z = math.sin(seed * 6) * 1.2

        # Target: aligned along cellulose microfibril grooves (longitudinal axis)
        groove_angle = (fb / float(num_bacteria)) * math.pi * 2.0
        target_r = 0.40 - (deg_prog * 0.12)
        target_x = math.cos(groove_angle) * target_r
        target_y = -2.5 + (fb % 14) * 0.36
        target_z = math.sin(groove_angle) * target_r

        cur_x = init_x * (1.0 - attach_prog) + target_x * attach_prog
        cur_y = init_y * (1.0 - attach_prog) + target_y * attach_prog
        cur_z = init_z * (1.0 - attach_prog) + target_z * attach_prog

        # Gliding along the groove post-attachment
        if attach_prog >= 0.9:
            cur_y += (time_sec * 0.03) * (1.0 if fb % 2 == 0 else -1.0)

        # Size variation: 0.5-0.8 μm width, 1.0-2.0 μm length (relative)
        radius = 0.045 + (fb % 4) * 0.008
        length = 0.22 + (fb % 3) * 0.06

        # Build capsule-shaped rod (rounded end-caps)
        rot_x = math.radians(85 + math.sin(seed) * 10)
        rot_y = math.radians(math.sin(seed * 2) * 12)
        rot_z = math.radians(groove_angle * 57.3)

        _create_capsule(
            bpy, f"Fibrobacter_{fb}", radius, length,
            (cur_x, cur_y, cur_z), (rot_x, rot_y, rot_z), mat, seed=seed
        )

        # Outer membrane vesicle (OMV) budding from bacterial pole
        if attach_prog > 0.5 and (fb % 3 == 0):
            omv_offset = length * 0.55
            omv_x = cur_x + math.cos(rot_z) * omv_offset * 0.15
            omv_y = cur_y + omv_offset * 0.8
            omv_z = cur_z + math.sin(rot_z) * omv_offset * 0.1
            bpy.ops.mesh.primitive_uv_sphere_add(
                radius=0.018,
                location=(omv_x, omv_y, omv_z),
                segments=10,
                ring_count=6,
            )
            omv = bpy.context.active_object
            omv.name = f"OMV_{fb}"
            bpy.ops.object.shade_smooth()
            omv.data.materials.append(mat)


def build_ruminococcus_chains(scene, time_sec: float, mat, pili_mat):
    """Build Ruminococcus albus: diplococci pairs and short chains with Type IV pili
    and cellulosome enzyme clusters on surface.

    Key improvements v4.0:
    - Slightly flattened spheres for diplococcus look
    - Surface irregularity via displacement-like deformation
    - Cellulosome cluster bumps on surface
    - Reduced count (18 pairs)
    """
    import bpy

    attach_prog = min(1.0, max(0.0, (time_sec - 1.8) / 2.0))

    num_cocci = 18
    for rc in range(num_cocci):
        seed = rc * 4.1415
        init_x = math.cos(seed * 3) * 1.6
        init_y = math.sin(seed * 4) * 2.2
        init_z = math.cos(seed * 7) * 1.3

        target_angle = seed * 2.8
        target_r = 0.48
        target_x = math.cos(target_angle) * target_r
        target_y = -1.5 + (rc % 10) * 0.30
        target_z = math.sin(target_angle) * target_r

        cur_x = init_x * (1.0 - attach_prog) + target_x * attach_prog
        cur_y = init_y * (1.0 - attach_prog) + target_y * attach_prog
        cur_z = init_z * (1.0 - attach_prog) + target_z * attach_prog

        # Coccus 1 (slightly ovoid — 0.8-1.2 μm diameter range)
        r1 = 0.042 + (rc % 3) * 0.008
        bpy.ops.mesh.primitive_uv_sphere_add(
            radius=r1,
            location=(cur_x, cur_y, cur_z),
            segments=20,
            ring_count=14,
        )
        cocco1 = bpy.context.active_object
        cocco1.name = f"Ruminococcus_{rc}_1"
        cocco1.scale = (1.0, 0.95, 1.05)  # Slightly ovoid
        bpy.ops.object.shade_smooth()
        cocco1.data.materials.append(mat)

        # Add subdivision for smooth organic surface
        subsurf = cocco1.modifiers.new(name="Smooth", type="SUBSURF")
        subsurf.levels = 1
        subsurf.render_levels = 2

        # Coccus 2 (diplococcus partner, slightly smaller)
        r2 = r1 * 0.92
        c2_offset_x = r1 * 1.3
        c2_offset_y = r1 * 0.8
        bpy.ops.mesh.primitive_uv_sphere_add(
            radius=r2,
            location=(cur_x + c2_offset_x, cur_y + c2_offset_y, cur_z + 0.015),
            segments=20,
            ring_count=14,
        )
        cocco2 = bpy.context.active_object
        cocco2.name = f"Ruminococcus_{rc}_2"
        cocco2.scale = (0.98, 1.02, 0.97)
        bpy.ops.object.shade_smooth()
        cocco2.data.materials.append(mat)

        subsurf2 = cocco2.modifiers.new(name="Smooth", type="SUBSURF")
        subsurf2.levels = 1
        subsurf2.render_levels = 2

        # Cellulosome cluster bumps (small spheres on coccus surface)
        if attach_prog > 0.3:
            for ci in range(3):
                cel_angle = seed + ci * 2.09
                cel_r_offset = r1 * 0.85
                cel_x = cur_x + math.cos(cel_angle) * cel_r_offset
                cel_z = cur_z + math.sin(cel_angle) * cel_r_offset
                bpy.ops.mesh.primitive_uv_sphere_add(
                    radius=0.012,
                    location=(cel_x, cur_y + ci * 0.015, cel_z),
                    segments=8,
                    ring_count=6,
                )
                cel_obj = bpy.context.active_object
                cel_obj.name = f"Cellulosome_{rc}_{ci}"
                bpy.ops.object.shade_smooth()
                cel_obj.data.materials.append(pili_mat)

        # Type IV Pilus Anchor Tether
        if attach_prog > 0.6:
            pilus_curve = bpy.data.curves.new(name=f"Pilus_{rc}", type="CURVE")
            pilus_curve.dimensions = "3D"
            pilus_curve.bevel_depth = 0.005
            pilus_curve.bevel_resolution = 2
            spline = pilus_curve.splines.new("BEZIER")
            spline.bezier_points.add(1)
            spline.bezier_points[0].co = (cur_x, cur_y, cur_z)
            spline.bezier_points[0].handle_left_type = "AUTO"
            spline.bezier_points[0].handle_right_type = "AUTO"
            anchor_x = target_x * 0.70
            anchor_z = target_z * 0.70
            spline.bezier_points[1].co = (anchor_x, cur_y + 0.02, anchor_z)
            spline.bezier_points[1].handle_left_type = "AUTO"
            spline.bezier_points[1].handle_right_type = "AUTO"
            pilus_obj = bpy.data.objects.new(f"PilusObj_{rc}", pilus_curve)
            pilus_curve.materials.append(pili_mat)
            scene.collection.objects.link(pilus_obj)


def build_rumen_ciliate_protozoan(scene, time_sec: float, mat):
    """Build large eukaryotic grazer (Epidinium species): asymmetric pear-shape
    with cytostome oral groove and cilia fringe.
    """
    import bpy

    proto_prog = time_sec / 10.0
    # Swimming trajectory: gentle sinusoidal path through the scene
    px = -0.50 + math.sin(proto_prog * 1.2) * 0.35
    py = -3.0 + (proto_prog * 5.0)
    pz = 0.40 + math.cos(proto_prog * 1.6) * 0.25

    # Main ovoid body (pear-shaped via non-uniform scale)
    bpy.ops.mesh.primitive_uv_sphere_add(
        radius=0.30,
        location=(px, py, pz),
        segments=32,
        ring_count=20,
    )
    ciliate = bpy.context.active_object
    ciliate.name = "RumenCiliateProtozoan_v4"
    ciliate.scale = (0.95, 1.65, 0.90)  # Elongated pear shape
    bpy.ops.object.shade_smooth()
    ciliate.data.materials.append(mat)

    # Subdivision for organic smoothness
    subsurf = ciliate.modifiers.new(name="ProtozoanSmooth", type="SUBSURF")
    subsurf.levels = 1
    subsurf.render_levels = 2

    # Cytostome (Oral groove depression)
    bpy.ops.mesh.primitive_uv_sphere_add(
        radius=0.10,
        location=(px + 0.15, py - 0.22, pz + 0.10),
        segments=16,
        ring_count=10,
    )
    cytostome = bpy.context.active_object
    cytostome.name = "Ciliate_Cytostome_v4"
    cytostome.scale = (0.65, 1.3, 0.55)
    bpy.ops.object.shade_smooth()
    cytostome.data.materials.append(mat)

    # Simple cilia fringe (small elongated spheroids around oral region)
    for ci in range(8):
        c_angle = ci * math.pi / 4.0
        c_r = 0.22
        cx = px + 0.12 + math.cos(c_angle) * c_r * 0.3
        cy = py - 0.28 + ci * 0.03
        cz = pz + 0.08 + math.sin(c_angle) * c_r * 0.3
        bpy.ops.mesh.primitive_uv_sphere_add(
            radius=0.012,
            location=(cx, cy, cz),
            segments=6,
            ring_count=4,
        )
        cilia = bpy.context.active_object
        cilia.name = f"Cilium_{ci}"
        cilia.scale = (0.4, 2.0, 0.4)
        bpy.ops.object.shade_smooth()
        cilia.data.materials.append(mat)


def build_fermentation_vfa_particles(scene, time_sec: float, vfa_mats: dict):
    """VFA metabolite particles diffusing FROM microbe cell surfaces (not from fiber directly).

    Key improvement v4.0:
    - 3 distinct VFA types with separate colors (acetate/propionate/butyrate)
    - Particles originate from bacteria positions (scientifically: intracellular fermentation → export)
    - Reduced emission intensity for readability
    - Delayed onset (after hydrolysis stage clearly established)
    """
    import bpy

    if time_sec < 6.0:  # Only after hydrolysis is well underway
        return

    vfa_prog = min(1.0, (time_sec - 6.0) / 4.0)

    # Approximate bacteria cluster centers as VFA source points
    source_points = [
        (0.0, -0.5, 0.0),   # Central fiber attachment zone
        (0.3, 0.2, 0.2),
        (-0.2, -0.3, -0.15),
        (0.15, 0.5, 0.1),
        (-0.3, -0.8, 0.2),
    ]

    # VFA distribution: acetate 60-70%, propionate 15-20%, butyrate 10-15%
    num_total = int(50 * vfa_prog)
    vfa_types = []
    for _ in range(num_total):
        r = random.random()
        if r < 0.65:
            vfa_types.append("acetate")
        elif r < 0.83:
            vfa_types.append("propionate")
        else:
            vfa_types.append("butyrate")

    for v_idx, vfa_type in enumerate(vfa_types):
        seed = v_idx * 8.919
        # Choose a source bacterium
        src = source_points[v_idx % len(source_points)]
        # Diffuse radially from source
        diff_r = 0.10 + (seed % 1.0) * 1.2 * vfa_prog
        angle = seed * 3.8
        up_drift = vfa_prog * 0.3  # slight upward drift in fluid

        vx = src[0] + math.cos(angle) * diff_r
        vz = src[2] + math.sin(angle) * diff_r
        vy = src[1] + math.sin(time_sec * 2.5 + v_idx) * 0.12 + up_drift

        part_radius = 0.014 + (v_idx % 3) * 0.005
        bpy.ops.mesh.primitive_uv_sphere_add(
            radius=part_radius,
            location=(vx, vy, vz),
            segments=8,
            ring_count=5,
        )
        vfa_obj = bpy.context.active_object
        vfa_obj.name = f"VFA_{vfa_type}_{v_idx}"
        vfa_obj.data.materials.append(vfa_mats[vfa_type])


def build_ambient_colloids(scene, time_sec: float):
    """Background floating particles — reduced count, pushed to periphery for depth cueing
    without obstructing main subjects.
    """
    import bpy

    dust_mat = bpy.data.materials.new(name="RumenFluidColloidMat_v4")
    dust_mat.use_nodes = True
    d_bsdf = dust_mat.node_tree.nodes.get("Principled BSDF")
    if d_bsdf:
        d_bsdf.inputs["Base Color"].default_value = (0.40, 0.52, 0.36, 1.0)
        d_bsdf.inputs["Roughness"].default_value = 0.60
        try:
            d_bsdf.inputs["Alpha"].default_value = 0.5
        except KeyError:
            pass

    num_colloids = 18  # Reduced from 40
    for d in range(num_colloids):
        d_seed = d * 13.17
        # Push to background: larger distances from center
        dx = math.sin(d_seed * 4) * 3.5 + (1.2 if d % 2 == 0 else -1.2)
        dy = math.cos(d_seed * 2) * 3.8
        dz = math.sin(d_seed * 5) * 2.5 + (0.8 if d % 3 == 0 else -0.8)
        # Fluid drift
        dy += time_sec * 0.05
        dx += math.sin(time_sec * 0.25 + d) * 0.06
        bpy.ops.mesh.primitive_uv_sphere_add(
            radius=0.012 + (d % 3) * 0.006,
            location=(dx, dy, dz),
            segments=6,
            ring_count=4,
        )
        colloid = bpy.context.active_object
        colloid.name = f"Colloid_{d}"
        colloid.data.materials.append(dust_mat)


# ─────────────────────────────────────────────────────────────
# CAMERA SYSTEM (v4.0 — multi-angle proposals)
# ─────────────────────────────────────────────────────────────

def setup_camera(scene, time_sec: float, cam_data, variant: int = 0):
    """Stage-dependent camera composition with multiple variant proposals.

    Variant 0: Default — wide-to-medium documentary tracking shot (recommended).
    Variant 1: High overhead — top-down architectural view of fiber cross-section.
    Variant 2: Low angle — dramatic upward perspective emphasizing scale.
    Variant 3: Orbital — slow orbit around the central action.
    """
    import bpy
    from mathutils import Vector

    cam_t = time_sec / 10.0  # Normalized 0.0 to 1.0
    target = Vector((0.0, 0.0, 0.0))

    if variant == 0:
        # DEFAULT: Wide establishing → medium close → erosion focus → pull-back
        if time_sec < 2.0:
            # F1-60: Wide shot — show full fiber bundle architecture
            cam_loc = Vector((0.15, -6.2, 1.35))
            target = Vector((0.0, 0.0, 0.0))
        elif time_sec < 4.0:
            # F61-120: Medium — microbes approaching, fiber surface visible
            approach_t = (time_sec - 2.0) / 2.0
            cam_loc = Vector((0.15 + approach_t * 0.15, -6.2 + approach_t * 1.1, 1.35 - approach_t * 0.35))
            target = Vector((0.0, -0.2 * approach_t, 0.0))
        elif time_sec < 7.0:
            # F121-210: Closer on erosion zone — keeping full context
            erosion_t = (time_sec - 4.0) / 3.0
            cam_loc = Vector((
                0.30 + math.sin(erosion_t * 1.5) * 0.25,
                -5.1 + erosion_t * 0.3,
                1.00 + math.cos(erosion_t * 1.2) * 0.12,
            ))
            target = Vector((0.0, -0.2 + erosion_t * 0.2, 0.0))
        else:
            # F211-300: Pull back for VFA dispersal panorama
            vfa_t = (time_sec - 7.0) / 3.0
            cam_loc = Vector((0.20 - vfa_t * 0.10, -5.2 - vfa_t * 0.9, 1.10 + vfa_t * 0.25))
            target = Vector((0.0, 0.0, 0.05))

    elif variant == 1:
        # HIGH OVERHEAD: Elevated 3/4 view showing fiber bundle & microbe distribution
        cam_loc = Vector((1.6, -4.6, 3.4 + cam_t * 0.2))
        target = Vector((0.0, 0.0, 0.0))

    elif variant == 2:
        # LOW ANGLE: Dramatic upward perspective emphasizing scale
        cam_loc = Vector((0.8, -5.6 + cam_t * 0.6, -1.1))
        target = Vector((0.0, 0.0, 0.1))

    else:  # variant == 3
        # ORBITAL: Side-quarter oblique view around the central fiber bundle
        orbit_angle = math.radians(38.0) + cam_t * math.pi * 0.45
        orbit_r = 5.8
        cam_loc = Vector((
            math.sin(orbit_angle) * orbit_r,
            -math.cos(orbit_angle) * orbit_r,
            1.1 + math.sin(cam_t * math.pi) * 0.4,
        ))
        target = Vector((0.0, 0.0, 0.0))

    cam_obj = bpy.data.objects.new(f"CinematicCam_v4_var{variant}", cam_data)
    cam_obj.location = cam_loc
    direction = target - cam_loc
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    cam_data.dof.focus_distance = direction.length

    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj
    return cam_obj


# ─────────────────────────────────────────────────────────────
# MAIN SCENE BUILDER
# ─────────────────────────────────────────────────────────────

def build_fiber_scene(
    frame_num: int,
    output_path: str,
    samples: int = 64,
    res_x: int = 1920,
    res_y: int = 1080,
    device: str = "CUDA",
    save_blend: str = "",
    camera_variant: int = 0,
):
    import bpy
    from src.render.gpu_detect import setup_cycles_gpu

    bpy.ops.wm.read_factory_settings(use_empty=True)
    setup_cycles_gpu(device_type=device)

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"

    # Color management: AgX for natural tonal range (Blender 4.x)
    try:
        scene.view_settings.view_transform = "AgX"
    except TypeError:
        try:
            scene.view_settings.view_transform = "Filmic"
        except TypeError:
            pass

    time_sec = (frame_num - 1) / 30.0  # 0.0s to 9.97s
    random.seed(42)

    # 1. Anaerobic Rumen Fluid World Background
    world = bpy.data.worlds.new("RumenFluidMicroscopy_v4")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        # Deep darkfield anaerobic fluid (39°C rumen matrix)
        bg.inputs["Color"].default_value = (0.008, 0.012, 0.010, 1.0)
        bg.inputs["Strength"].default_value = 0.4
    scene.world = world

    # 2. Cinematic 3-Point Scientific Microscopy Lighting
    # Key Light: Primary warm biological illumination
    key_data = bpy.data.lights.new(name="MacroKey_v4", type="AREA")
    key_data.energy = 1000.0  # Increased for wider camera distance
    key_data.size = 4.0
    key_data.color = (1.0, 0.95, 0.88)
    key_obj = bpy.data.objects.new("MacroKey_v4", key_data)
    key_obj.location = (2.8, -3.0, 3.2)
    scene.collection.objects.link(key_obj)

    # Rim Backlight: Moderate cyan grazing light for silhouette separation
    rim_data = bpy.data.lights.new(name="DarkfieldRim_v4", type="SPOT")
    rim_data.energy = 1400.0  # Reduced from 2200 for less overwhelming rim
    rim_data.spot_size = math.radians(65)
    rim_data.spot_blend = 0.3
    rim_data.color = (0.65, 0.92, 1.0)
    rim_obj = bpy.data.objects.new("DarkfieldRim_v4", rim_data)
    rim_obj.location = (-3.0, 3.2, 1.8)
    rim_obj.rotation_euler = (math.radians(-48.0), 0.0, math.radians(-130.0))
    scene.collection.objects.link(rim_obj)

    # Fill Light: Subtle ambient bounce from below
    fill_data = bpy.data.lights.new(name="FluidFill_v4", type="AREA")
    fill_data.energy = 250.0
    fill_data.size = 5.0
    fill_data.color = (0.20, 0.42, 0.34)
    fill_obj = bpy.data.objects.new("FluidFill_v4", fill_data)
    fill_obj.location = (-2.5, -1.8, -1.5)
    scene.collection.objects.link(fill_obj)

    # Secondary key (subtle) for more even illumination on wide shots
    key2_data = bpy.data.lights.new(name="SecondaryKey_v4", type="AREA")
    key2_data.energy = 350.0
    key2_data.size = 3.0
    key2_data.color = (0.95, 0.90, 0.80)
    key2_obj = bpy.data.objects.new("SecondaryKey_v4", key2_data)
    key2_obj.location = (-1.5, -4.0, 2.0)
    scene.collection.objects.link(key2_obj)

    # 3. Camera with Deep DOF (f/8.0 — most subjects in focus)
    cam_data = bpy.data.cameras.new("CinematicMacroCam_v4")
    cam_data.lens = 85.0
    cam_data.dof.use_dof = True
    cam_data.dof.aperture_fstop = 8.0  # Deep DOF: crisp detail across subjects

    setup_camera(scene, time_sec, cam_data, variant=camera_variant)

    # 4. Materials
    fiber_mat = create_cellulose_shader(time_sec)
    fibrobacter_mat = create_microbe_shader("fibrobacter")
    ruminococcus_mat = create_microbe_shader("ruminococcus")
    protozoan_mat = create_microbe_shader("protozoan")
    pili_mat = create_microbe_shader("pili")
    vfa_mats = {
        "acetate": create_vfa_metabolite_shader("acetate"),
        "propionate": create_vfa_metabolite_shader("propionate"),
        "butyrate": create_vfa_metabolite_shader("butyrate"),
    }

    # 5. Build Scene Geometry
    build_hierarchical_fiber_bundle(scene, time_sec, fiber_mat)
    build_fibrobacter_rods(scene, time_sec, fibrobacter_mat, pili_mat)
    build_ruminococcus_chains(scene, time_sec, ruminococcus_mat, pili_mat)
    build_rumen_ciliate_protozoan(scene, time_sec, protozoan_mat)
    build_fermentation_vfa_particles(scene, time_sec, vfa_mats)

    # 6. Ambient Colloidal Particles (pushed to periphery)
    build_ambient_colloids(scene, time_sec)

    # 7. Save blend if requested
    if save_blend:
        os.makedirs(os.path.dirname(os.path.abspath(save_blend)), exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=save_blend)
        print(f"[SCENE SAVED] {save_blend}")

    # 8. Render Frame
    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    scene.render.filepath = output_path
    print(f"[RENDERING v4.0] Frame {frame_num} ({time_sec:.2f}s) -> {output_path} "
          f"(Samples={samples}, Device={device}, CamVariant={camera_variant})")
    print(f"[NOTE] This is a SCHEMATIC CG representation (模式図), not actual microscopy.")
    bpy.ops.render.render(write_still=True)
    print(f"[RENDER COMPLETE] Successfully rendered frame {frame_num}")


if __name__ == "__main__":
    args = parse_args()
    build_fiber_scene(
        frame_num=args.frame,
        output_path=args.output,
        samples=args.samples,
        res_x=args.res_x,
        res_y=args.res_y,
        device=args.device,
        save_blend=args.save_blend,
        camera_variant=args.camera_variant,
    )
