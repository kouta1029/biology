"""Procedural 3D Scene Generator for Phase 3: Plant Fiber & Microbe Decomposition.
Version: 2.0 (High-Fidelity Scientific Documentary Aesthetics)

Scene ID: C02_S004
Scientific Basis & Visual Narrative:
  0-2s (F1-60)   : Pristine plant cell wall cellulose microfibril bundle architecture.
  2-4s (F61-120)  : Specific adhesion of symbiotic rumen microbes (Fibrobacter, Ruminococcus, Ciliates).
  4-7s (F121-210) : Enzymatic erosion of cellulose fibrils by cellulosome complexes, thinning, pits, fraying.
  7-10s (F211-300): Structural breakdown yielding soluble oligomers & glowing VFA metabolite clouds.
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

    parser = argparse.ArgumentParser(description="Blender Fiber Decomposition Generator v2.0")
    parser.add_argument("--spec", type=str, default="projects/herbivores/scenes/C02_S004.json", help="Scene spec JSON")
    parser.add_argument("--output", type=str, default="/tmp/fiber_frame.png", help="Output PNG path")
    parser.add_argument("--frame", type=int, default=1, help="Frame number to render (1-300)")
    parser.add_argument("--samples", type=int, default=64, help="Render samples")
    parser.add_argument("--res-x", type=int, default=1920, help="Resolution width")
    parser.add_argument("--res-y", type=int, default=1080, help="Resolution height")
    parser.add_argument("--device", type=str, default="CUDA", choices=["CUDA", "OPTIX"])
    parser.add_argument("--save-blend", type=str, default="", help="Save .blend file path")
    return parser.parse_args(script_args)


def create_cellulose_material(time_sec: float):
    import bpy
    mat = bpy.data.materials.new(name="PlantCelluloseMicrofibrilMat")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()

    # Nodes
    output_node = nodes.new(type="ShaderNodeOutputMaterial")
    bsdf = nodes.new(type="ShaderNodeBsdfPrincipled")
    noise_tex = nodes.new(type="ShaderNodeTexNoise")
    color_ramp = nodes.new(type="ShaderNodeValToRGB")
    bump_node = nodes.new(type="ShaderNodeBump")

    # Layout
    output_node.location = (400, 0)
    bsdf.location = (100, 0)
    bump_node.location = (-150, -150)
    color_ramp.location = (-150, 100)
    noise_tex.location = (-400, 0)

    # Noise texture settings for fibrous striation
    noise_tex.inputs["Scale"].default_value = 18.0
    noise_tex.inputs["Detail"].default_value = 6.0
    noise_tex.inputs["Roughness"].default_value = 0.65

    # Color Ramp: vegetative cellulose amber/green with degraded brown patches
    deg = min(1.0, max(0.0, (time_sec - 3.5) / 3.5))
    color_ramp.color_ramp.elements[0].position = 0.2
    # Healthy amber-green
    color_ramp.color_ramp.elements[0].color = (
        0.35 - 0.12 * deg,
        0.52 - 0.20 * deg,
        0.18 - 0.08 * deg,
        1.0
    )
    color_ramp.color_ramp.elements[1].position = 0.8
    # Fibrous golden straw / digested lignin tone
    color_ramp.color_ramp.elements[1].color = (
        0.65 - 0.15 * deg,
        0.50 - 0.20 * deg,
        0.22 - 0.10 * deg,
        1.0
    )

    # Bump settings for micro-grooves
    bump_node.inputs["Strength"].default_value = 0.45 + 0.3 * deg
    bump_node.inputs["Distance"].default_value = 0.1

    # Principled BSDF settings (Subsurface Scattering for organic translucent look)
    try:
        bsdf.inputs["Subsurface Weight"].default_value = 0.35
        bsdf.inputs["Subsurface Radius"].default_value = (0.5, 0.7, 0.2)
    except KeyError:
        if "Subsurface" in bsdf.inputs:
            bsdf.inputs["Subsurface"].default_value = 0.35

    bsdf.inputs["Roughness"].default_value = 0.40 + 0.35 * deg

    # Links
    links.new(noise_tex.outputs["Fac"], color_ramp.inputs["Fac"])
    links.new(color_ramp.outputs["Color"], bsdf.inputs["Base Color"])
    links.new(noise_tex.outputs["Fac"], bump_node.inputs["Height"])
    links.new(bump_node.outputs["Normal"], bsdf.inputs["Normal"])
    links.new(bsdf.outputs["BSDF"], output_node.inputs["Surface"])

    return mat


def create_microbe_material(microbe_type: str):
    import bpy
    mat_name = f"MicrobeMat_{microbe_type}"
    mat = bpy.data.materials.new(name=mat_name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()

    output_node = nodes.new(type="ShaderNodeOutputMaterial")
    bsdf = nodes.new(type="ShaderNodeBsdfPrincipled")
    noise_tex = nodes.new(type="ShaderNodeTexNoise")
    bump_node = nodes.new(type="ShaderNodeBump")

    noise_tex.inputs["Scale"].default_value = 35.0
    noise_tex.inputs["Detail"].default_value = 4.0
    bump_node.inputs["Strength"].default_value = 0.15

    # Color & SSS variations per species
    if microbe_type == "fibrobacter":
        # Fibrobacter: translucent bluish-green rod with rich biological depth
        base_col = (0.12, 0.65, 0.58, 1.0)
        sss_col = (0.3, 0.8, 0.6)
        rough = 0.28
    elif microbe_type == "ruminococcus":
        # Ruminococcus: golden-amber spherical bacteria
        base_col = (0.75, 0.55, 0.25, 1.0)
        sss_col = (0.9, 0.6, 0.3)
        rough = 0.35
    else:  # ciliate protozoan
        # Large translucent eukaryote with delicate internal opalescence
        base_col = (0.45, 0.75, 0.85, 1.0)
        sss_col = (0.6, 0.85, 0.95)
        rough = 0.18

    bsdf.inputs["Base Color"].default_value = base_col
    try:
        bsdf.inputs["Subsurface Weight"].default_value = 0.55
        bsdf.inputs["Subsurface Radius"].default_value = sss_col
    except KeyError:
        if "Subsurface" in bsdf.inputs:
            bsdf.inputs["Subsurface"].default_value = 0.55

    bsdf.inputs["Roughness"].default_value = rough

    links.new(noise_tex.outputs["Fac"], bump_node.inputs["Height"])
    links.new(bump_node.outputs["Normal"], bsdf.inputs["Normal"])
    links.new(bsdf.outputs["BSDF"], output_node.inputs["Surface"])
    return mat


def create_metabolite_material():
    """Bioluminescent emission shader for VFA metabolite nanoparticles."""
    import bpy
    mat = bpy.data.materials.new(name="VFAMetaboliteEmissionMat")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()

    output_node = nodes.new(type="ShaderNodeOutputMaterial")
    emission = nodes.new(type="ShaderNodeEmission")
    emission.inputs["Color"].default_value = (0.2, 0.9, 1.0, 1.0)
    emission.inputs["Strength"].default_value = 4.5

    links.new(emission.outputs["Emission"], output_node.inputs["Surface"])
    return mat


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

    # 1. Reset scene
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # 2. Configure Cycles GPU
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

    # 3. Microscopic Fluid World Background
    world = bpy.data.worlds.new("RumenFluidMicroscopy")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.012, 0.018, 0.015, 1.0)
        bg.inputs["Strength"].default_value = 0.6
    scene.world = world

    # 4. Cinematic 3-Point Scientific Microscopy Lighting
    key_light_data = bpy.data.lights.new(name="MacroKeyLight", type="AREA")
    key_light_data.energy = 950.0
    key_light_data.size = 3.5
    key_light_data.color = (1.0, 0.92, 0.82)
    key_light_obj = bpy.data.objects.new("MacroKeyLight", key_light_data)
    key_light_obj.location = (2.8, -2.5, 3.2)
    scene.collection.objects.link(key_light_obj)

    rim_light_data = bpy.data.lights.new(name="DarkfieldRimLight", type="SPOT")
    rim_light_data.energy = 1800.0
    rim_light_data.spot_size = math.radians(75)
    rim_light_data.color = (0.65, 0.92, 1.0)
    rim_light_obj = bpy.data.objects.new("DarkfieldRimLight", rim_light_data)
    rim_light_obj.location = (-2.8, 3.2, 1.8)
    rim_light_obj.rotation_euler = (math.radians(-55.0), 0.0, math.radians(-130.0))
    scene.collection.objects.link(rim_light_obj)

    fill_light_data = bpy.data.lights.new(name="FluidFillLight", type="AREA")
    fill_light_data.energy = 380.0
    fill_light_data.size = 4.0
    fill_light_data.color = (0.2, 0.5, 0.4)
    fill_light_obj = bpy.data.objects.new("FluidFillLight", fill_light_data)
    fill_light_obj.location = (-3.2, -1.8, -1.2)
    scene.collection.objects.link(fill_light_obj)

    # 5. Camera & Cinematic Depth of Field
    cam_data = bpy.data.cameras.new("MacroCinematicCam")
    cam_data.lens = 85.0
    cam_data.dof.use_dof = True
    cam_data.dof.focus_distance = 3.5
    cam_data.dof.aperture_fstop = 2.4

    cam_obj = bpy.data.objects.new("MacroCinematicCam", cam_data)

    cam_progress = time_sec / 10.0
    cam_x = math.sin(cam_progress * 1.5) * 0.35 + 0.2
    cam_y = -3.8 + (cam_progress * 0.7)
    cam_z = 0.75 + math.cos(cam_progress * 2.0) * 0.15
    cam_obj.location = (cam_x, cam_y, cam_z)
    cam_obj.rotation_euler = (math.radians(78.0 - cam_progress * 4.0), 0.0, math.radians(cam_progress * 5.0))
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    # 6. Procedural Plant Cellulose Microfibril Bundle (繊維束)
    fiber_mat = create_cellulose_material(time_sec)
    deg_factor = min(1.0, max(0.0, (time_sec - 3.8) / 3.8))

    num_strands = 14
    for i in range(num_strands):
        strand_seed = i * 2.399
        base_angle = (i / float(num_strands)) * math.pi * 2.0
        bundle_radius = 0.42 + math.sin(strand_seed * 3) * 0.12

        curve_data = bpy.data.curves.new(name=f"FibrilCurve_{i}", type="CURVE")
        curve_data.dimensions = "3D"
        curve_data.resolution_u = 12
        curve_data.bevel_depth = 0.075 * (1.0 - deg_factor * 0.55)
        curve_data.bevel_resolution = 4

        spline = curve_data.splines.new("BEZIER")
        spline.bezier_points.add(4)

        points_y = [-3.5, -1.8, 0.0, 1.8, 3.5]
        for p_idx, py in enumerate(points_y):
            twist_angle = base_angle + (py * 0.8)
            r = bundle_radius * (1.0 + 0.15 * math.sin(py * 2.0 + strand_seed))
            px = math.cos(twist_angle) * r
            pz = math.sin(twist_angle) * r

            if deg_factor > 0.1 and abs(py) < 1.6:
                fray_dist = deg_factor * (0.35 + 0.2 * math.sin(strand_seed + py))
                px += math.cos(twist_angle * 2.0) * fray_dist
                pz += math.sin(twist_angle * 2.0) * fray_dist
                if deg_factor > 0.6 and (i % 3 == 0):
                    px *= 1.4

            bp = spline.bezier_points[p_idx]
            bp.co = (px, py, pz)
            bp.handle_left_type = "AUTO"
            bp.handle_right_type = "AUTO"

        curve_obj = bpy.data.objects.new(f"FibrilObj_{i}", curve_data)
        curve_data.materials.append(fiber_mat)
        scene.collection.objects.link(curve_obj)

    # 7. Diverse Symbiotic Rumen Microbes
    fibrobacter_mat = create_microbe_material("fibrobacter")
    ruminococcus_mat = create_microbe_material("ruminococcus")
    protozoan_mat = create_microbe_material("ciliate")

    attach_progress = min(1.0, max(0.0, (time_sec - 1.8) / 2.2))

    # A. Fibrobacter succinogenes (Cellulose-degrading rod bacilli)
    for fb in range(32):
        fb_seed = fb * 3.1415
        init_x = math.sin(fb_seed * 4) * 2.2
        init_y = math.cos(fb_seed * 2) * 2.8
        init_z = math.sin(fb_seed * 6) * 1.6

        target_angle = fb_seed * 2.0
        target_r = 0.48
        target_x = math.cos(target_angle) * target_r
        target_y = (math.sin(fb_seed * 5) * 2.0)
        target_z = math.sin(target_angle) * target_r

        cur_x = init_x * (1.0 - attach_progress) + target_x * attach_progress
        cur_y = init_y * (1.0 - attach_progress) + target_y * attach_progress
        cur_z = init_z * (1.0 - attach_progress) + target_z * attach_progress

        cur_x += math.sin(time_sec * 6.0 + fb) * 0.015
        cur_z += math.cos(time_sec * 6.0 + fb) * 0.015

        bpy.ops.mesh.primitive_uv_sphere_add(
            radius=0.065,
            location=(cur_x, cur_y, cur_z),
            segments=24,
            ring_count=16,
        )
        rod = bpy.context.active_object
        rod.name = f"Fibrobacter_{fb}"
        rod.scale = (1.0, 2.2, 1.0)
        bpy.ops.object.shade_smooth()
        rod.data.materials.append(fibrobacter_mat)

    # B. Ruminococcus albus (Spherical cocci in diplococci pairs and chains)
    for rc in range(20):
        rc_seed = rc * 5.432
        init_x = math.cos(rc_seed * 3) * 1.8
        init_y = math.sin(rc_seed * 4) * 2.5
        init_z = math.cos(rc_seed * 7) * 1.5

        target_angle = rc_seed * 3.5
        target_x = math.cos(target_angle) * 0.52
        target_y = math.cos(rc_seed * 2) * 2.2
        target_z = math.sin(target_angle) * 0.52

        cur_x = init_x * (1.0 - attach_progress) + target_x * attach_progress
        cur_y = init_y * (1.0 - attach_progress) + target_y * attach_progress
        cur_z = init_z * (1.0 - attach_progress) + target_z * attach_progress

        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.048, location=(cur_x, cur_y, cur_z), segments=20, ring_count=14)
        cocco1 = bpy.context.active_object
        cocco1.name = f"Ruminococcus_{rc}_A"
        bpy.ops.object.shade_smooth()
        cocco1.data.materials.append(ruminococcus_mat)

        bpy.ops.mesh.primitive_uv_sphere_add(
            radius=0.045,
            location=(cur_x + 0.05, cur_y + 0.04, cur_z + 0.02),
            segments=20,
            ring_count=14
        )
        cocco2 = bpy.context.active_object
        cocco2.name = f"Ruminococcus_{rc}_B"
        bpy.ops.object.shade_smooth()
        cocco2.data.materials.append(ruminococcus_mat)

    # C. Rumen Ciliate Protozoan (Epidinium species)
    proto_progress = time_sec / 10.0
    proto_x = math.sin(proto_progress * 1.2) * 0.9 - 0.7
    proto_y = -2.2 + (proto_progress * 4.2)
    proto_z = math.cos(proto_progress * 1.5) * 0.5 + 0.4
    bpy.ops.mesh.primitive_uv_sphere_add(
        radius=0.32,
        location=(proto_x, proto_y, proto_z),
        segments=36,
        ring_count=24
    )
    ciliate = bpy.context.active_object
    ciliate.name = "RumenCiliateProtozoan"
    ciliate.scale = (1.0, 1.6, 0.9)
    bpy.ops.object.shade_smooth()
    ciliate.data.materials.append(protozoan_mat)

    # 8. Enzymatic Degradation & VFA Metabolite Cloud (7-10s)
    vfa_mat = create_metabolite_material()
    if time_sec > 5.5:
        vfa_progress = min(1.0, (time_sec - 5.5) / 4.5)
        num_vfa = int(60 * vfa_progress)
        for v in range(num_vfa):
            v_seed = v * 7.919
            source_y = (math.sin(v_seed * 3) * 1.5)
            diffusion_dist = (v_seed % 1.0) * 1.6 * vfa_progress
            diff_angle = v_seed * 4.0
            vx = math.cos(diff_angle) * (0.4 + diffusion_dist)
            vz = math.sin(diff_angle) * (0.4 + diffusion_dist)
            vy = source_y + math.sin(time_sec * 3.0 + v) * 0.15

            bpy.ops.mesh.primitive_uv_sphere_add(
                radius=0.022,
                location=(vx, vy, vz),
                segments=12,
                ring_count=8
            )
            vfa_part = bpy.context.active_object
            vfa_part.name = f"VFA_Metabolite_{v}"
            vfa_part.data.materials.append(vfa_mat)

    # 9. Colloidal Floating Organic Specks (Cinematic Bokeh in Rumen Fluid)
    dust_mat = bpy.data.materials.new(name="ColloidalBokehSpeckMat")
    dust_mat.use_nodes = True
    d_bsdf = dust_mat.node_tree.nodes.get("Principled BSDF")
    if d_bsdf:
        d_bsdf.inputs["Base Color"].default_value = (0.5, 0.65, 0.45, 1.0)
        d_bsdf.inputs["Roughness"].default_value = 0.5
        try:
            d_bsdf.inputs["Subsurface Weight"].default_value = 0.6
        except KeyError:
            pass

    for d in range(45):
        d_seed = d * 11.13
        dx = (math.sin(d_seed * 5) * 3.0)
        dy = (math.cos(d_seed * 3) * 3.5)
        dz = (math.sin(d_seed * 7) * 2.2)

        dx += math.sin(time_sec * 0.4 + d) * 0.12
        dy += (time_sec * 0.08)
        dz += math.cos(time_sec * 0.3 + d) * 0.1

        bpy.ops.mesh.primitive_uv_sphere_add(
            radius=0.018 + (d % 3) * 0.012,
            location=(dx, dy, dz),
            segments=10,
            ring_count=8
        )
        speck = bpy.context.active_object
        speck.name = f"BokehSpeck_{d}"
        speck.data.materials.append(dust_mat)

    # 10. Save blend file if requested
    if save_blend:
        os.makedirs(os.path.dirname(os.path.abspath(save_blend)), exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=save_blend)
        print(f"[SCENE SAVED] {save_blend}")

    # 11. Render frame
    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    scene.render.filepath = output_path
    print(f"[RENDERING FIBER SHOT v2.0] Frame {frame_num} ({time_sec:.2f}s) -> {output_path} (Samples={samples}, Device={device})")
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
