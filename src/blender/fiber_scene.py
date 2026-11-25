"""Procedural 3D Scene Generator for Phase 3: 10-Second Plant Fiber & Microbe Decomposition.

Scene ID: C02_S004
Scientific Basis:
  - Cellulose microfibril mesh structure of plant cell walls.
  - Rumen symbiotic microbes (Fibrobacter succinogenes, Ruminococcus albus, protozoa).
  - Multi-stage enzymatic degradation: adhesion -> enzymatic cleavage -> structural breakdown -> fermentation precursors (VFA).
"""
import sys
import os
import argparse
import math
import json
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

    parser = argparse.ArgumentParser(description="Blender Fiber Decomposition Generator")
    parser.add_argument("--spec", type=str, default="projects/herbivores/scenes/C02_S004.json", help="Scene spec JSON")
    parser.add_argument("--output", type=str, default="/tmp/fiber_frame.png", help="Output PNG path")
    parser.add_argument("--frame", type=int, default=1, help="Frame number to render")
    parser.add_argument("--samples", type=int, default=64, help="Render samples")
    parser.add_argument("--res-x", type=int, default=1920, help="Resolution width")
    parser.add_argument("--res-y", type=int, default=1080, help="Resolution height")
    parser.add_argument("--device", type=str, default="CUDA", choices=["CUDA", "OPTIX"])
    parser.add_argument("--save-blend", type=str, default="", help="Save .blend file path")
    return parser.parse_args(script_args)


def build_fiber_scene(frame_num: int, output_path: str, samples: int = 64,
                      res_x: int = 1920, res_y: int = 1080, device: str = "CUDA",
                      save_blend: str = ""):
    import bpy
    from src.render.gpu_detect import setup_cycles_gpu

    bpy.ops.wm.read_factory_settings(use_empty=True)
    setup_cycles_gpu(device_type=device)

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.image_settings.file_format = "PNG"

    # Current time in shot: frame 1 to 300 (30 fps = 10s)
    current_time_sec = (frame_num - 1) / 30.0

    # 1. Camera Setup (Macro Tracking)
    cam_data = bpy.data.cameras.new("MacroCamera")
    cam_data.lens = 65.0
    cam_data.dof.use_dof = True
    cam_data.dof.focus_distance = 3.2
    cam_data.dof.aperture_fstop = 2.8

    cam_obj = bpy.data.objects.new("MacroCamera", cam_data)
    # Camera slow creeping macro motion
    cam_x = math.sin(current_time_sec * 0.2) * 0.4
    cam_y = -3.5 + (current_time_sec * 0.08)
    cam_z = 0.8 + math.cos(current_time_sec * 0.15) * 0.2
    cam_obj.location = (cam_x, cam_y, cam_z)
    cam_obj.rotation_euler = (math.radians(78.0), 0.0, math.radians(current_time_sec * 1.5))
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    # 2. Lighting: Microscopic Darkfield / Rim Scientific Aesthetics
    # Deep fluid ambient background
    world = bpy.data.worlds.new("RumenFluidWorld")
    world.use_nodes = True
    bg_node = world.node_tree.nodes.get("Background")
    if bg_node:
        bg_node.inputs["Color"].default_value = (0.015, 0.025, 0.02, 1.0) # Deep warm-greenish fluid
        bg_node.inputs["Strength"].default_value = 0.5
    scene.world = world

    # Key Light (Warm Microscopic Illumination)
    key_light_data = bpy.data.lights.new(name="MacroKey", type="AREA")
    key_light_data.energy = 800.0
    key_light_data.size = 3.0
    key_light_data.color = (1.0, 0.95, 0.88)
    key_light_obj = bpy.data.objects.new("MacroKey", key_light_data)
    key_light_obj.location = (2.5, -2.0, 3.0)
    scene.collection.objects.link(key_light_obj)

    # Rim Light (Accent highlighting microfibril edges)
    rim_light_data = bpy.data.lights.new(name="FiberRim", type="SPOT")
    rim_light_data.energy = 1200.0
    rim_light_data.spot_size = math.radians(60)
    rim_light_data.color = (0.6, 0.9, 1.0)
    rim_light_obj = bpy.data.objects.new("FiberRim", rim_light_data)
    rim_light_obj.location = (-3.0, 2.5, 1.5)
    rim_light_obj.rotation_euler = (math.radians(-60.0), 0.0, math.radians(-120.0))
    scene.collection.objects.link(rim_light_obj)

    # 3. Plant Cellulose Fiber Bundle (Cell Wall Mesh)
    # Microfibrils modeled as intertwined organic curved cylinders
    fiber_mat = bpy.data.materials.new(name="CelluloseMaterial")
    fiber_mat.use_nodes = True
    f_bsdf = fiber_mat.node_tree.nodes.get("Principled BSDF")
    if f_bsdf:
        # Golden plant fiber with subsurface scattering feel
        # Color changes slightly over time as decomposition occurs
        deg_factor = min(1.0, max(0.0, (current_time_sec - 4.0) / 4.0)) # Starts breaking down at 4s
        f_bsdf.inputs["Base Color"].default_value = (
            0.65 - 0.2 * deg_factor,
            0.55 - 0.15 * deg_factor,
            0.25 - 0.1 * deg_factor,
            1.0
        )
        f_bsdf.inputs["Roughness"].default_value = 0.45 + 0.3 * deg_factor

    # Create bundle of 8 microfibrils
    for i in range(8):
        angle = (i / 8.0) * math.pi * 2
        radius = 0.35 + math.sin(i) * 0.1
        fx = math.cos(angle) * radius
        fz = math.sin(angle) * radius

        bpy.ops.mesh.primitive_cylinder_add(
            radius=0.08,
            depth=6.0,
            location=(fx, 0.0, fz),
            rotation=(math.radians(90), math.radians(math.sin(i) * 12), 0)
        )
        cyl = bpy.context.active_object
        cyl.name = f"Fiber_{i}"
        cyl.data.materials.append(fiber_mat)

        # Morphological breakdown simulation for later frames
        if deg_factor > 0.3:
            cyl.scale = (1.0 - deg_factor * 0.3, 1.0, 1.0 - deg_factor * 0.3)

    # 4. Symbiotic Microbes (Cocci & Bacilli)
    microbe_mat = bpy.data.materials.new(name="MicrobeMaterial")
    microbe_mat.use_nodes = True
    m_bsdf = microbe_mat.node_tree.nodes.get("Principled BSDF")
    if m_bsdf:
        # Translucent biological appearance (subsurface scattering / bioluminescent hint)
        m_bsdf.inputs["Base Color"].default_value = (0.2, 0.75, 0.65, 1.0)
        m_bsdf.inputs["Roughness"].default_value = 0.15

    # Generate microbe swarm
    # Motion: 0-2s floating around, 2-5s attaching to fiber surface, 5-8s active enzymatic release
    microbe_count = 35
    for m in range(microbe_count):
        m_seed = m * 1.618
        base_x = math.sin(m_seed * 4) * 1.5
        base_y = math.cos(m_seed * 2) * 2.5
        base_z = math.sin(m_seed * 3) * 1.2

        # Attachment trajectory towards center (0, y, 0)
        attach_progress = min(1.0, max(0.0, (current_time_sec - 1.5) / 2.5))
        target_x = math.sin(m_seed * 6) * 0.45
        target_z = math.cos(m_seed * 6) * 0.45

        cur_x = base_x * (1.0 - attach_progress) + target_x * attach_progress
        cur_z = base_z * (1.0 - attach_progress) + target_z * attach_progress
        cur_y = base_y + math.sin(current_time_sec * 2.0 + m) * 0.08

        # Bacterial rod/ellipsoid shape
        bpy.ops.mesh.primitive_uv_sphere_add(
            radius=0.065,
            location=(cur_x, cur_y, cur_z),
            segments=24,
            ring_count=16
        )
        microbe_obj = bpy.context.active_object
        microbe_obj.name = f"Microbe_{m}"
        microbe_obj.scale = (1.0, 1.8, 1.0) # Bacillus rod shape
        microbe_obj.data.materials.append(microbe_mat)

    # 5. Save blend file if path provided
    if save_blend:
        os.makedirs(os.path.dirname(os.path.abspath(save_blend)), exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=save_blend)
        print(f"[SCENE SAVED] {save_blend}")

    # 6. Render frame
    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    scene.render.filepath = output_path
    print(f"[RENDERING FIBER SHOT] Frame {frame_num} ({current_time_sec:.2f}s) -> {output_path}")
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
