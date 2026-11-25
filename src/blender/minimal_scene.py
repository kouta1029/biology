"""Minimal 3D Test Scene Generator and GPU Render Script for Blender.

Executed via:
  blender -b --python src/blender/minimal_scene.py -- --output /content/test_render.png --samples 32 --device CUDA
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
    # Blender passes its own arguments before '--'. Filter our script arguments after '--'.
    args_list = sys.argv
    if "--" in args_list:
        script_args = args_list[args_list.index("--") + 1:]
    else:
        script_args = []

    parser = argparse.ArgumentParser(description="Blender Minimal Scene GPU Renderer")
    parser.add_argument("--output", type=str, default="/tmp/minimal_render.png", help="Output PNG path")
    parser.add_argument("--samples", type=int, default=32, help="Cycles render samples")
    parser.add_argument("--res-x", type=int, default=1280, help="Resolution width")
    parser.add_argument("--res-y", type=int, default=720, help="Resolution height")
    parser.add_argument("--device", type=str, default="CUDA", choices=["CUDA", "OPTIX"], help="GPU compute device")
    parser.add_argument("--save-blend", type=str, default="", help="Optional filepath to save .blend file")
    return parser.parse_args(script_args)


def create_minimal_scene(output_path: str, samples: int = 32, res_x: int = 1280, res_y: int = 720,
                         device: str = "CUDA", save_blend: str = ""):
    import bpy
    from src.render.gpu_detect import setup_cycles_gpu

    # 1. Clear existing objects
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # 2. Setup GPU Compute
    gpu_info = setup_cycles_gpu(device_type=device)

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"

    # 3. Create Camera
    cam_data = bpy.data.cameras.new("TestCamera")
    cam_data.lens = 50.0
    cam_obj = bpy.data.objects.new("TestCamera", cam_data)
    cam_obj.location = (0.0, -4.5, 2.2)
    cam_obj.rotation_euler = (math.radians(70.0), 0.0, 0.0)
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    # 4. Create Floor Plane
    bpy.ops.mesh.primitive_plane_add(size=12.0, location=(0.0, 0.0, 0.0))
    floor_obj = bpy.context.active_object
    floor_obj.name = "FloorPlane"
    floor_mat = bpy.data.materials.new(name="FloorMaterial")
    floor_mat.use_nodes = True
    floor_bsdf = floor_mat.node_tree.nodes.get("Principled BSDF")
    if floor_bsdf:
        floor_bsdf.inputs["Base Color"].default_value = (0.08, 0.09, 0.11, 1.0)
        floor_bsdf.inputs["Roughness"].default_value = 0.4
    floor_obj.data.materials.append(floor_mat)

    # 5. Create Test Sphere (Science Specimen Concept)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, location=(0.0, 0.0, 1.0), segments=48, ring_count=24)
    sphere_obj = bpy.context.active_object
    sphere_obj.name = "SpecimenSphere"
    bpy.ops.object.shade_smooth()

    sphere_mat = bpy.data.materials.new(name="SpecimenMaterial")
    sphere_mat.use_nodes = True
    sphere_bsdf = sphere_mat.node_tree.nodes.get("Principled BSDF")
    if sphere_bsdf:
        # Organic emerald / chloroplast green
        sphere_bsdf.inputs["Base Color"].default_value = (0.1, 0.65, 0.35, 1.0)
        sphere_bsdf.inputs["Roughness"].default_value = 0.25
        sphere_bsdf.inputs["Metallic"].default_value = 0.1
    sphere_obj.data.materials.append(sphere_mat)

    # 6. Lighting (Key, Fill, Rim)
    # Key Light (Area)
    key_light_data = bpy.data.lights.new(name="KeyLight", type="AREA")
    key_light_data.energy = 500.0
    key_light_data.size = 2.0
    key_light_obj = bpy.data.objects.new(name="KeyLight", object_data=key_light_data)
    key_light_obj.location = (3.0, -3.0, 4.0)
    key_light_obj.rotation_euler = (math.radians(45.0), 0.0, math.radians(45.0))
    scene.collection.objects.link(key_light_obj)

    # Rim Light (Point/Spot behind the object for rim accent)
    rim_light_data = bpy.data.lights.new(name="RimLight", type="SPOT")
    rim_light_data.energy = 800.0
    rim_light_data.color = (0.8, 0.9, 1.0)  # Cool rim
    rim_light_obj = bpy.data.objects.new(name="RimLight", object_data=rim_light_data)
    rim_light_obj.location = (-2.5, 3.0, 2.5)
    rim_light_obj.rotation_euler = (math.radians(-45.0), 0.0, math.radians(-135.0))
    scene.collection.objects.link(rim_light_obj)

    # 7. Save .blend if requested
    if save_blend:
        os.makedirs(os.path.dirname(os.path.abspath(save_blend)), exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=save_blend)
        print(f"[SCENE SAVED] {save_blend}")

    # 8. Render Still Frame
    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    scene.render.filepath = output_path
    print(f"[RENDERING] Frame 1 -> {output_path} (Samples={samples}, Device={device})")
    bpy.ops.render.render(write_still=True)

    result = {
        "status": "success",
        "output_path": output_path,
        "samples": samples,
        "resolution": [res_x, res_y],
        "gpu_info": gpu_info,
    }
    print("[RENDER COMPLETE JSON]: " + json.dumps(result))
    return result


if __name__ == "__main__":
    args = parse_args()
    create_minimal_scene(
        output_path=args.output,
        samples=args.samples,
        res_x=args.res_x,
        res_y=args.res_y,
        device=args.device,
        save_blend=args.save_blend,
    )
