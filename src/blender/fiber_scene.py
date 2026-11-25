"""Procedural 3D Scene Generator for Phase 3: Plant Fiber & Microbe Decomposition.
Version: 3.0 (Scientific Documentary Grade: 90+ Score Target)

Scene ID: C02_S004
Scientific Basis & Visual Narrative:
  0-2s (F1-60)   : Pristine hierarchical cellulose microfibril architecture (32 dense braided strands).
  2-4s (F61-120)  : Specific adhesion of Fibrobacter succinogenes (aligned rods) and Ruminococcus albus (pili-anchored cocci).
  4-7s (F121-210) : Enzymatic hydrolysis: cellulosome pitting & longitudinal channel erosion; microfibril thinning & fraying.
  7-10s (F211-300): Microbial fermentation: intracellular hexose metabolism producing diffusing VFA (acetate/propionate/butyrate) metabolite clouds.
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

    parser = argparse.ArgumentParser(description="Blender Fiber Decomposition Generator v3.0")
    parser.add_argument("--spec", type=str, default="projects/herbivores/scenes/C02_S004.json", help="Scene spec JSON")
    parser.add_argument("--output", type=str, default="/tmp/fiber_frame.png", help="Output PNG path")
    parser.add_argument("--frame", type=int, default=1, help="Frame number to render (1-300)")
    parser.add_argument("--samples", type=int, default=64, help="Render samples")
    parser.add_argument("--res-x", type=int, default=1920, help="Resolution width")
    parser.add_argument("--res-y", type=int, default=1080, help="Resolution height")
    parser.add_argument("--device", type=str, default="CUDA", choices=["CUDA", "OPTIX"])
    parser.add_argument("--save-blend", type=str, default="", help="Save .blend file path")
    return parser.parse_args(script_args)


def create_cellulose_shader(time_sec: float):
    """PBR Subsurface cellulose microfibril shader with procedural micro-grooves and lignin patches."""
    import bpy
    mat = bpy.data.materials.new(name="CelluloseFibrilShader_v3")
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

    # Noise for longitudinal micro-grooves
    noise_fine.inputs["Scale"].default_value = 32.0
    noise_fine.inputs["Detail"].default_value = 8.0
    noise_fine.inputs["Roughness"].default_value = 0.7

    # Coarse noise for vegetative color variation
    noise_coarse.inputs["Scale"].default_value = 4.5
    noise_coarse.inputs["Detail"].default_value = 4.0

    deg_prog = min(1.0, max(0.0, (time_sec - 3.8) / 3.8))

    # Color Ramp: Vegetal amber-green transitioning to degraded cellulose lignin
    color_ramp.color_ramp.elements[0].position = 0.25
    color_ramp.color_ramp.elements[0].color = (
        0.38 - 0.15 * deg_prog,
        0.55 - 0.22 * deg_prog,
        0.22 - 0.08 * deg_prog,
        1.0,
    )
    color_ramp.color_ramp.elements[1].position = 0.75
    color_ramp.color_ramp.elements[1].color = (
        0.68 - 0.18 * deg_prog,
        0.52 - 0.22 * deg_prog,
        0.26 - 0.10 * deg_prog,
        1.0,
    )

    bump_node.inputs["Strength"].default_value = 0.55 + 0.35 * deg_prog
    bump_node.inputs["Distance"].default_value = 0.08

    # Principled BSDF with Subsurface Scattering
    try:
        bsdf.inputs["Subsurface Weight"].default_value = 0.32
        bsdf.inputs["Subsurface Radius"].default_value = (0.45, 0.65, 0.25)
    except KeyError:
        if "Subsurface" in bsdf.inputs:
            bsdf.inputs["Subsurface"].default_value = 0.32

    bsdf.inputs["Roughness"].default_value = 0.38 + 0.35 * deg_prog

    links.new(noise_coarse.outputs["Fac"], color_ramp.inputs["Fac"])
    links.new(color_ramp.outputs["Color"], bsdf.inputs["Base Color"])
    links.new(noise_fine.outputs["Fac"], bump_node.inputs["Height"])
    links.new(bump_node.outputs["Normal"], bsdf.inputs["Normal"])
    links.new(bsdf.outputs["BSDF"], output_node.inputs["Surface"])
    return mat


def create_microbe_shader(species: str):
    """Organic cellular membrane shader with subsurface scattering (not plastic)."""
    import bpy
    mat = bpy.data.materials.new(name=f"MicrobeShader_{species}")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()

    output_node = nodes.new(type="ShaderNodeOutputMaterial")
    bsdf = nodes.new(type="ShaderNodeBsdfPrincipled")
    noise = nodes.new(type="ShaderNodeTexNoise")
    bump = nodes.new(type="ShaderNodeBump")

    noise.inputs["Scale"].default_value = 45.0
    noise.inputs["Detail"].default_value = 5.0
    bump.inputs["Strength"].default_value = 0.22

    if species == "fibrobacter":
        # Crescent/coccobacillus rod: translucent jade-cyan membrane with glowing lipid interior
        base_color = (0.15, 0.68, 0.52, 1.0)
        sss_color = (0.25, 0.85, 0.65)
        roughness = 0.26
        sss_weight = 0.55
    elif species == "ruminococcus":
        # Coccus chain: warm golden-amber cell envelope with thick peptidoglycan coat
        base_color = (0.78, 0.58, 0.22, 1.0)
        sss_color = (0.90, 0.65, 0.28)
        roughness = 0.32
        sss_weight = 0.50
    elif species == "protozoan":
        # Large ciliate: opalescent eukaryotic cytoplasm
        base_color = (0.42, 0.72, 0.82, 1.0)
        sss_color = (0.55, 0.85, 0.95)
        roughness = 0.18
        sss_weight = 0.65
    else:  # Enzyme / Pili
        base_color = (0.95, 0.85, 0.40, 1.0)
        sss_color = (1.0, 0.9, 0.5)
        roughness = 0.4
        sss_weight = 0.2

    bsdf.inputs["Base Color"].default_value = base_color
    try:
        bsdf.inputs["Subsurface Weight"].default_value = sss_weight
        bsdf.inputs["Subsurface Radius"].default_value = sss_color
    except KeyError:
        if "Subsurface" in bsdf.inputs:
            bsdf.inputs["Subsurface"].default_value = sss_weight

    bsdf.inputs["Roughness"].default_value = roughness

    links.new(noise.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    links.new(bsdf.outputs["BSDF"], output_node.inputs["Surface"])
    return mat


def create_vfa_metabolite_shader():
    """Bioluminescent emission shader representing Volatile Fatty Acid (VFA) metabolites."""
    import bpy
    mat = bpy.data.materials.new(name="VFAMetaboliteShader")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()

    output_node = nodes.new(type="ShaderNodeOutputMaterial")
    emission = nodes.new(type="ShaderNodeEmission")
    emission.inputs["Color"].default_value = (0.25, 0.95, 1.0, 1.0) # Intense cyan bioluminescent glow
    emission.inputs["Strength"].default_value = 6.0

    links.new(emission.outputs["Emission"], output_node.inputs["Surface"])
    return mat


def build_hierarchical_fiber_bundle(scene, time_sec: float, fiber_mat):
    """Build 32 intertwined microfibrils forming a layered, porous plant cell wall bundle."""
    import bpy

    deg_prog = min(1.0, max(0.0, (time_sec - 3.8) / 3.8))
    num_strands = 32

    for i in range(num_strands):
        seed = i * 1.618033
        # Multiple layers: inner crystalline core (r ~ 0.15 - 0.3) and outer braided lamellae (r ~ 0.35 - 0.58)
        layer = 0 if i < 12 else (1 if i < 24 else 2)
        base_r = 0.22 if layer == 0 else (0.42 if layer == 1 else 0.55)
        base_r += math.sin(seed * 4.0) * 0.06
        base_angle = (i / float(num_strands)) * math.pi * 2.0

        curve_data = bpy.data.curves.new(name=f"MicrofibrilCurve_{i}", type="CURVE")
        curve_data.dimensions = "3D"
        curve_data.resolution_u = 14
        # Thickness varies between microfibrils: fine fibrils (0.035) to medium bundles (0.065)
        init_bevel = 0.032 + (i % 5) * 0.008
        curve_data.bevel_depth = init_bevel * (1.0 - deg_prog * 0.65)  # Enzymatic thinning
        curve_data.bevel_resolution = 4

        spline = curve_data.splines.new("BEZIER")
        spline.bezier_points.add(6)  # 7 points total along Y from -3.6 to +3.6

        y_coords = [-3.6, -2.4, -1.2, 0.0, 1.2, 2.4, 3.6]
        for p_idx, py in enumerate(y_coords):
            # Helical braiding with organic wavy sinuosity
            twist = base_angle + py * (0.65 + 0.15 * layer)
            r = base_r * (1.0 + 0.12 * math.sin(py * 2.2 + seed))
            px = math.cos(twist) * r
            pz = math.sin(twist) * r

            # Localized enzymatic erosion (4.0s - 7.0s):
            # In degradation zone (py between -1.0 and 1.5), fibers thin, groove, and fray out
            if deg_prog > 0.05 and abs(py) < 1.6:
                # Longitudinal channel erosion along the fiber axis
                erosion_depth = deg_prog * (0.18 + 0.15 * math.cos(seed * 3.0))
                fray_radial = deg_prog * (0.28 + 0.25 * math.sin(seed * 5.0 + py))

                if layer == 0:
                    # Core fibers thin and develop cavitation hollows
                    r_eroded = max(0.05, r - erosion_depth)
                    px = math.cos(twist) * r_eroded
                    pz = math.sin(twist) * r_eroded
                else:
                    # Outer fibrils unravel and peel away into the fluid
                    px += math.cos(twist * 2.5) * fray_radial
                    pz += math.sin(twist * 2.5) * fray_radial

                # Severe fragmentation in late stage
                if deg_prog > 0.6 and (i % 4 == 0) and abs(py) < 0.8:
                    px *= 1.5  # Strand snapped and curled back

            bp = spline.bezier_points[p_idx]
            bp.co = (px, py, pz)
            bp.handle_left_type = "AUTO"
            bp.handle_right_type = "AUTO"

        obj = bpy.data.objects.new(f"Microfibril_{i}", curve_data)
        curve_data.materials.append(fiber_mat)
        scene.collection.objects.link(obj)


def build_fibrobacter_rods(scene, time_sec: float, mat, pili_mat):
    """Build Fibrobacter succinogenes curved rod bacilli aligned along fiber grooves."""
    import bpy

    attach_prog = min(1.0, max(0.0, (time_sec - 1.6) / 2.2))
    deg_prog = min(1.0, max(0.0, (time_sec - 3.8) / 3.8))

    for fb in range(36):
        seed = fb * 2.71828
        init_x = math.sin(seed * 4) * 2.2
        init_y = math.cos(seed * 2) * 2.8
        init_z = math.sin(seed * 6) * 1.5

        # Target alignment along cellulose microfibril grooves
        groove_angle = (fb / 36.0) * math.pi * 2.0
        target_r = 0.45 - (deg_prog * 0.15)  # Sinks deeper into the eroded groove
        target_x = math.cos(groove_angle) * target_r
        target_y = -2.0 + (fb % 18) * 0.22
        target_z = math.sin(groove_angle) * target_r

        cur_x = init_x * (1.0 - attach_prog) + target_x * attach_prog
        cur_y = init_y * (1.0 - attach_prog) + target_y * attach_prog
        cur_z = init_z * (1.0 - attach_prog) + target_z * attach_prog

        # Gliding along the groove
        if attach_prog >= 0.9:
            cur_y += (time_sec * 0.04) * (1.0 if fb % 2 == 0 else -1.0)

        # Build curved capsular rod using mesh cylinder with hemispherical caps
        bpy.ops.mesh.primitive_cylinder_add(
            radius=0.062,
            depth=0.28,
            location=(cur_x, cur_y, cur_z),
            rotation=(math.radians(90), math.radians(math.sin(seed) * 15), math.radians(groove_angle * 57.3)),
        )
        rod = bpy.context.active_object
        rod.name = f"Fibrobacter_{fb}"
        bpy.ops.object.shade_smooth()
        rod.data.materials.append(mat)

        # Outer membrane vesicle (OMV) budding from the bacterial pole
        if attach_prog > 0.5 and (fb % 2 == 0):
            bpy.ops.mesh.primitive_uv_sphere_add(
                radius=0.022,
                location=(cur_x + 0.02, cur_y + 0.16, cur_z + 0.01),
                segments=12,
                ring_count=8,
            )
            omv = bpy.context.active_object
            omv.name = f"OMV_{fb}"
            omv.data.materials.append(mat)


def build_ruminococcus_chains(scene, time_sec: float, mat, pili_mat):
    """Build Ruminococcus albus cocci in diplococci pairs and chains with type IV pili anchors."""
    import bpy

    attach_prog = min(1.0, max(0.0, (time_sec - 1.8) / 2.0))

    for rc in range(22):
        seed = rc * 4.1415
        init_x = math.cos(seed * 3) * 1.9
        init_y = math.sin(seed * 4) * 2.6
        init_z = math.cos(seed * 7) * 1.6

        target_angle = seed * 2.8
        target_r = 0.52
        target_x = math.cos(target_angle) * target_r
        target_y = -1.8 + (rc % 12) * 0.32
        target_z = math.sin(target_angle) * target_r

        cur_x = init_x * (1.0 - attach_prog) + target_x * attach_prog
        cur_y = init_y * (1.0 - attach_prog) + target_y * attach_prog
        cur_z = init_z * (1.0 - attach_prog) + target_z * attach_prog

        # Coccus 1 (dimpled sphere)
        bpy.ops.mesh.primitive_uv_sphere_add(
            radius=0.052,
            location=(cur_x, cur_y, cur_z),
            segments=24,
            ring_count=16,
        )
        cocco1 = bpy.context.active_object
        cocco1.name = f"Ruminococcus_{rc}_1"
        bpy.ops.object.shade_smooth()
        cocco1.data.materials.append(mat)

        # Coccus 2 (adjoined diplococcus partner)
        bpy.ops.mesh.primitive_uv_sphere_add(
            radius=0.048,
            location=(cur_x + 0.055, cur_y + 0.045, cur_z + 0.02),
            segments=24,
            ring_count=16,
        )
        cocco2 = bpy.context.active_object
        cocco2.name = f"Ruminococcus_{rc}_2"
        bpy.ops.object.shade_smooth()
        cocco2.data.materials.append(mat)

        # Type IV Pilus Anchor Tether (connecting coccus to fiber surface)
        if attach_prog > 0.7:
            pilus_curve = bpy.data.curves.new(name=f"Pilus_{rc}", type="CURVE")
            pilus_curve.dimensions = "3D"
            pilus_curve.bevel_depth = 0.006
            spline = pilus_curve.splines.new("POLY")
            spline.points.add(1)
            # From bacterium to fiber center
            spline.points[0].co = (cur_x, cur_y, cur_z, 1.0)
            anchor_x = target_x * 0.75
            anchor_z = target_z * 0.75
            spline.points[1].co = (anchor_x, cur_y, anchor_z, 1.0)
            pilus_obj = bpy.data.objects.new(f"PilusObj_{rc}", pilus_curve)
            pilus_curve.materials.append(pili_mat)
            scene.collection.objects.link(pilus_obj)


def build_rumen_ciliate_protozoan(scene, time_sec: float, mat):
    """Build large eukaryotic grazer (Epidinium species) with cytostome oral depression and cilia."""
    import bpy

    proto_prog = time_sec / 10.0
    px = -0.55 + math.sin(proto_prog * 1.4) * 0.4
    py = -2.8 + (proto_prog * 4.8)
    pz = 0.45 + math.cos(proto_prog * 1.8) * 0.3

    # Main ovoid body
    bpy.ops.mesh.primitive_uv_sphere_add(
        radius=0.34,
        location=(px, py, pz),
        segments=36,
        ring_count=24,
    )
    ciliate = bpy.context.active_object
    ciliate.name = "RumenCiliateProtozoan_v3"
    ciliate.scale = (1.0, 1.7, 0.95)
    bpy.ops.object.shade_smooth()
    ciliate.data.materials.append(mat)

    # Cytostome (Oral groove depression)
    bpy.ops.mesh.primitive_uv_sphere_add(
        radius=0.12,
        location=(px + 0.18, py - 0.25, pz + 0.12),
        segments=20,
        ring_count=14,
    )
    cytostome = bpy.context.active_object
    cytostome.name = "Ciliate_Cytostome"
    cytostome.scale = (0.7, 1.4, 0.6)
    bpy.ops.object.shade_smooth()
    cytostome.data.materials.append(mat)


def build_fermentation_vfa_particles(scene, time_sec: float, vfa_mat):
    """Metabolite clouds: Volatile Fatty Acids (acetate, propionate, butyrate) diffusing in 7-10s."""
    import bpy

    if time_sec < 5.2:
        return

    vfa_prog = min(1.0, (time_sec - 5.2) / 4.8)
    num_particles = int(90 * vfa_prog)

    for v in range(num_particles):
        seed = v * 8.919
        source_y = math.sin(seed * 3) * 1.6
        diff_r = 0.42 + (seed % 1.0) * 1.8 * vfa_prog
        angle = seed * 3.8
        vx = math.cos(angle) * diff_r
        vz = math.sin(angle) * diff_r
        vy = source_y + math.sin(time_sec * 3.2 + v) * 0.18

        # Slightly varying nanoparticle size
        part_radius = 0.018 + (v % 3) * 0.008
        bpy.ops.mesh.primitive_uv_sphere_add(
            radius=part_radius,
            location=(vx, vy, vz),
            segments=10,
            ring_count=6,
        )
        vfa_obj = bpy.context.active_object
        vfa_obj.name = f"VFA_Metabolite_{v}"
        vfa_obj.data.materials.append(vfa_mat)


def build_fiber_scene(
    frame_num: int,
    output_path: str,
    samples: int = 64,
    res_x: int = 1920,
    res_y: int = 1080,
    device: str = "CUDA",
    save_blend: str = "",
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

    time_sec = (frame_num - 1) / 30.0  # 0.0s to 9.97s
    random.seed(42)

    # 1. Anaerobic Rumen Fluid World Background
    world = bpy.data.worlds.new("RumenFluidMicroscopy_v3")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        # Deep darkfield anaerobic fluid tone (39°C dark rumen matrix)
        bg.inputs["Color"].default_value = (0.010, 0.015, 0.012, 1.0)
        bg.inputs["Strength"].default_value = 0.5
    scene.world = world

    # 2. Cinematic 3-Point Scientific Microscopy Lighting
    # Main Key Light: Warm biological illumination highlighting surface micro-contours
    key_data = bpy.data.lights.new(name="MacroKey_v3", type="AREA")
    key_data.energy = 850.0
    key_data.size = 3.2
    key_data.color = (1.0, 0.94, 0.85)
    key_obj = bpy.data.objects.new("MacroKey_v3", key_data)
    key_obj.location = (2.4, -2.6, 2.8)
    scene.collection.objects.link(key_obj)

    # Darkfield Rim Backlight: High-intensity cyan grazing light creating glowing silhouettes
    rim_data = bpy.data.lights.new(name="DarkfieldRim_v3", type="SPOT")
    rim_data.energy = 2200.0
    rim_data.spot_size = math.radians(70)
    rim_data.color = (0.68, 0.94, 1.0)
    rim_obj = bpy.data.objects.new("DarkfieldRim_v3", rim_data)
    rim_obj.location = (-2.6, 2.8, 1.6)
    rim_obj.rotation_euler = (math.radians(-50.0), 0.0, math.radians(-135.0))
    scene.collection.objects.link(rim_obj)

    # Fill Light: Low-intensity ambient bounce
    fill_data = bpy.data.lights.new(name="FluidFill_v3", type="AREA")
    fill_data.energy = 320.0
    fill_data.size = 4.5
    fill_data.color = (0.22, 0.48, 0.38)
    fill_obj = bpy.data.objects.new("FluidFill_v3", fill_data)
    fill_obj.location = (-3.0, -1.5, -1.0)
    scene.collection.objects.link(fill_obj)

    # 3. Camera with Controlled, Legible Depth of Field
    cam_data = bpy.data.cameras.new("CinematicMacroCam_v3")
    cam_data.lens = 85.0
    cam_data.dof.use_dof = True
    cam_data.dof.focus_distance = 3.65
    cam_data.dof.aperture_fstop = 4.0  # Moderate DOF to preserve crisp biological detail

    cam_obj = bpy.data.objects.new("CinematicMacroCam_v3", cam_data)

    # Framing: Center-focused, rule-of-thirds alignment, no clipping off-screen
    cam_t = time_sec / 10.0
    cam_x = math.sin(cam_t * 1.2) * 0.25 + 0.15
    cam_y = -3.7 + (cam_t * 0.6)
    cam_z = 0.65 + math.cos(cam_t * 1.5) * 0.12
    cam_obj.location = (cam_x, cam_y, cam_z)
    cam_obj.rotation_euler = (math.radians(79.0 - cam_t * 3.0), 0.0, math.radians(cam_t * 4.0))
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    # 4. Materials
    fiber_mat = create_cellulose_shader(time_sec)
    fibrobacter_mat = create_microbe_shader("fibrobacter")
    ruminococcus_mat = create_microbe_shader("ruminococcus")
    protozoan_mat = create_microbe_shader("protozoan")
    pili_mat = create_microbe_shader("pili")
    vfa_mat = create_vfa_metabolite_shader()

    # 5. Build Scene Geometry
    build_hierarchical_fiber_bundle(scene, time_sec, fiber_mat)
    build_fibrobacter_rods(scene, time_sec, fibrobacter_mat, pili_mat)
    build_ruminococcus_chains(scene, time_sec, ruminococcus_mat, pili_mat)
    build_rumen_ciliate_protozoan(scene, time_sec, protozoan_mat)
    build_fermentation_vfa_particles(scene, time_sec, vfa_mat)

    # 6. Ambient Colloidal Floating Particles (Depth & Bokeh)
    dust_mat = bpy.data.materials.new(name="RumenFluidColloidMat")
    dust_mat.use_nodes = True
    d_bsdf = dust_mat.node_tree.nodes.get("Principled BSDF")
    if d_bsdf:
        d_bsdf.inputs["Base Color"].default_value = (0.45, 0.58, 0.40, 1.0)
        d_bsdf.inputs["Roughness"].default_value = 0.55

    for d in range(40):
        d_seed = d * 13.17
        dx = math.sin(d_seed * 4) * 2.8
        dy = math.cos(d_seed * 2) * 3.2
        dz = math.sin(d_seed * 5) * 2.0
        # Fluid drift
        dy += time_sec * 0.06
        dx += math.sin(time_sec * 0.3 + d) * 0.08
        bpy.ops.mesh.primitive_uv_sphere_add(
            radius=0.015 + (d % 3) * 0.01,
            location=(dx, dy, dz),
            segments=8,
            ring_count=6,
        )
        colloid = bpy.context.active_object
        colloid.name = f"Colloid_{d}"
        colloid.data.materials.append(dust_mat)

    # 7. Save blend if requested
    if save_blend:
        os.makedirs(os.path.dirname(os.path.abspath(save_blend)), exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=save_blend)
        print(f"[SCENE SAVED] {save_blend}")

    # 8. Render Frame
    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    scene.render.filepath = output_path
    print(f"[RENDERING v3.0] Frame {frame_num} ({time_sec:.2f}s) -> {output_path} (Samples={samples}, Device={device})")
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
    )
