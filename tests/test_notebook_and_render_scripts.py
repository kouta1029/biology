"""Unit tests for Notebook structure, GPU detection logic, and minimal scene parsing."""
import json
from pathlib import Path
import pytest
from unittest.mock import MagicMock
from src.render.gpu_detect import setup_cycles_gpu


def test_render_notebook_valid_json():
    nb_path = Path("notebooks/render.ipynb")
    assert nb_path.exists(), f"Notebook not found: {nb_path}"
    with open(nb_path, "r", encoding="utf-8") as f:
        nb = json.load(f)
    assert "cells" in nb
    assert len(nb["cells"]) >= 6
    assert nb["metadata"]["accelerator"] == "GPU"
    
    # Check that critical zero-CPU and Colab commands exist in cells
    all_code = "".join("".join(c.get("source", [])) for c in nb["cells"])
    assert "nvidia-smi" in all_code
    assert "BLENDER_BIN" in all_code
    assert "minimal_scene.py" in all_code
    assert "drive.mount" in all_code


def test_gpu_detect_aborts_without_gpu(monkeypatch):
    """Verify that setup_cycles_gpu aborts if no GPU device is active, avoiding CPU fallback."""
    fake_bpy = MagicMock()
    fake_scene = MagicMock()
    fake_prefs = MagicMock()
    
    # Simulate an environment with only CPU available (no CUDA/OPTIX devices)
    cpu_device = MagicMock()
    cpu_device.name = "AMD Ryzen 5"
    cpu_device.type = "CPU"
    cpu_device.use = True
    
    fake_prefs.devices = [cpu_device]
    fake_bpy.context.preferences.addons.__getitem__.return_value.preferences = fake_prefs
    fake_bpy.context.scene = fake_scene
    
    monkeypatch.setitem(__import__("sys").modules, "bpy", fake_bpy)
    
    with pytest.raises(RuntimeError) as exc_info:
        setup_cycles_gpu(device_type="CUDA", scene=fake_scene)
    assert "No compatible CUDA GPU devices found" in str(exc_info.value)


def test_fiber_scene_script_syntax():
    """Verify fiber_scene.py syntax, AST validity, and v4.0 camera-variant CLI support."""
    import ast
    script_path = Path("src/blender/fiber_scene.py")
    assert script_path.exists()
    content = script_path.read_text(encoding="utf-8")
    parsed = ast.parse(content)
    assert parsed is not None
    assert "--camera-variant" in content
    assert "_create_capsule" in content
    assert "setup_camera" in content


def test_qc_grid_generation(tmp_path):
    """Verify 2x2 comparison grid assembly."""
    from PIL import Image
    from src.quality.preview_grid import create_qc_grid

    frame_tuples = []
    labels = ["0.0s Pristine", "3.0s Adhesion", "6.0s Cleavage", "10.0s VFA Release"]
    for i, f_num in enumerate([1, 90, 180, 300]):
        p = tmp_path / f"frame_{f_num:04d}.png"
        img = Image.new("RGB", (320, 180), color=(i * 40, 120, 160))
        img.save(p)
        frame_tuples.append((f_num, labels[i], str(p)))

    out_grid = tmp_path / "qc_grid.png"
    result_path = create_qc_grid(
        frame_tuples,
        out_grid,
        thumb_width=320,
        thumb_height=180,
        title="Custom Test Title",
    )
    assert result_path.exists()
    assert result_path.stat().st_size > 1000
    with Image.open(result_path) as g_img:
        assert g_img.size[0] > 600
        assert g_img.size[1] > 360


def test_version_comparison_matrix_generation(tmp_path):
    """Verify v1 vs v2 vs v3 comparison matrix generator."""
    from PIL import Image
    from src.quality.version_comparator import create_version_comparison_matrix

    ver_data = {}
    for ver in ["v1", "v2", "v3"]:
        ver_data[ver] = []
        for f in [1, 90, 180, 300]:
            p = tmp_path / f"{ver}_f{f}.png"
            img = Image.new("RGB", (200, 112), color=(50, 100, 150))
            img.save(p)
            ver_data[ver].append(p)

    out_mat = tmp_path / "matrix.png"
    stages = ["F1 (0.0s)", "F90 (3.0s)", "F180 (6.0s)", "F300 (10.0s)"]
    mat_path = create_version_comparison_matrix(ver_data, stages, out_mat, thumb_w=200, thumb_h=112)
    assert mat_path.exists()
    assert mat_path.stat().st_size > 1000
    with Image.open(mat_path) as m_img:
        assert m_img.size[0] > 800
        assert m_img.size[1] > 300



