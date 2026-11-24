"""GPU Detection and Cycles Compute Device Configuration for Blender Headless Cloud Rendering.

Enforces zero-CPU fallback rule: If a compatible CUDA or OptiX GPU is not detected,
the process terminates with an error code to avoid unbudgeted CPU rendering.
"""
import sys
from typing import Dict, Any, List


def setup_cycles_gpu(device_type: str = "CUDA", scene=None) -> Dict[str, Any]:
    """Configure Blender Cycles preferences to use GPU compute.

    Args:
        device_type: "CUDA" or "OPTIX"
        scene: bpy.types.Scene (defaults to bpy.context.scene if None)

    Returns:
        Dict containing detected devices and configuration status.

    Raises:
        RuntimeError if no compatible GPU device is found.
    """
    try:
        import bpy
    except ImportError:
        raise RuntimeError("bpy module is only available within Blender runtime.")

    if scene is None:
        scene = bpy.context.scene

    # Set render engine to Cycles
    scene.render.engine = "CYCLES"
    cycles_prefs = bpy.context.preferences.addons["cycles"].preferences

    # Validate device type preference
    valid_types = ("CUDA", "OPTIX")
    device_type_upper = device_type.upper()
    if device_type_upper not in valid_types:
        raise ValueError(f"Invalid device_type '{device_type}'. Must be one of {valid_types}.")

    try:
        cycles_prefs.compute_device_type = device_type_upper
    except TypeError:
        # Fallback to CUDA if OPTIX is not supported by driver
        print(f"[WARN] Failed to set {device_type_upper}, attempting CUDA fallback...")
        cycles_prefs.compute_device_type = "CUDA"
        device_type_upper = "CUDA"

    # Refresh devices list
    cycles_prefs.get_devices()

    active_devices: List[str] = []
    available_devices: List[Dict[str, Any]] = []

    for device in cycles_prefs.devices:
        device_info = {
            "name": device.name,
            "type": device.type,
            "use": device.use,
        }
        available_devices.append(device_info)

        # Enable only GPU devices of the selected compute type
        if device.type == device_type_upper:
            device.use = True
            active_devices.append(device.name)
        else:
            # Explicitly disable CPU rendering devices in Cycles
            device.use = False

    if not active_devices:
        error_msg = (
            f"[FATAL ERROR] No compatible {device_type_upper} GPU devices found in Blender Cycles preferences! "
            f"Available devices: {available_devices}. "
            "Aborting execution immediately to prevent unauthorized CPU fallback."
        )
        print(error_msg, file=sys.stderr)
        raise RuntimeError(error_msg)

    # Set scene to use GPU
    scene.cycles.device = "GPU"

    print("==================================================")
    print(f"[CYCLES GPU CONFIGURED] Compute Type: {device_type_upper}")
    for dev_name in active_devices:
        print(f" -> Active GPU: {dev_name}")
    print("==================================================")

    return {
        "compute_device_type": device_type_upper,
        "active_devices": active_devices,
        "total_active": len(active_devices),
    }


if __name__ == "__main__":
    # Can be run directly via: blender -b --python src/render/gpu_detect.py
    try:
        info = setup_cycles_gpu("CUDA")
        print(f"Detection Success: {info}")
    except Exception as e:
        print(f"Detection Failed: {e}", file=sys.stderr)
        sys.exit(1)
