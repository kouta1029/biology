"""Regression tests for Colab Tesla T4 execution fixes.

Validates:
1. --python-use-system-env and --python-exit-code 1 are always included in Blender CLI.
2. PYTHONPATH is properly injected with the project root.
3. Self-contained sys.path injection in minimal_scene.py and fiber_scene.py.
4. Error trapping on non-zero exit code and missing output files.
5. Blender executable path resolution and centralization.
"""
import os
import sys
from pathlib import Path
from unittest.mock import patch, MagicMock
import pytest

from src.render.blender_runner import (
    build_blender_command,
    run_blender_script,
    resolve_blender_binary,
    get_project_root,
)


def test_blender_command_mandatory_flags():
    """Verify that --python-use-system-env and --python-exit-code 1 are always set."""
    script_path = Path("src/blender/minimal_scene.py")
    script_args = ["--output", "/tmp/out.png", "--samples", "32"]
    cmd = build_blender_command(script_path, script_args, blender_bin="/usr/bin/blender")

    assert cmd[0] == "/usr/bin/blender"
    assert "-b" in cmd
    assert "--python-use-system-env" in cmd
    assert "--python-exit-code" in cmd
    exit_code_idx = cmd.index("--python-exit-code")
    assert cmd[exit_code_idx + 1] == "1"
    assert "--python" in cmd
    assert cmd[cmd.index("--python") + 1] == str(script_path.resolve())
    assert "--" in cmd
    dash_idx = cmd.index("--")
    assert cmd[dash_idx + 1:] == script_args


def test_blender_runner_pythonpath_injection():
    """Verify that project root is injected into PYTHONPATH."""
    script_path = Path("src/blender/minimal_scene.py")
    project_root = get_project_root()

    captured_env = {}

    def fake_subprocess_run(cmd, env=None, **kwargs):
        nonlocal captured_env
        captured_env = env or {}
        mock_proc = MagicMock()
        mock_proc.returncode = 0
        mock_proc.stdout = "OK"
        mock_proc.stderr = ""
        return mock_proc

    with patch("subprocess.run", side_effect=fake_subprocess_run):
        run_blender_script(
            script_path=script_path,
            script_args=["--output", "/tmp/test.png"],
            blender_bin="/usr/bin/blender",
        )

    assert "PYTHONPATH" in captured_env
    assert str(project_root) in captured_env["PYTHONPATH"]


def test_blender_runner_error_on_nonzero_exit():
    """Verify that non-zero exit code raises RuntimeError containing Blender stderr/stdout."""
    def fake_fail(cmd, **kwargs):
        mock_proc = MagicMock()
        mock_proc.returncode = 1
        mock_proc.stdout = "Blender initialized Cycles"
        mock_proc.stderr = "ModuleNotFoundError: No module named 'src'"
        return mock_proc

    with patch("subprocess.run", side_effect=fake_fail):
        with pytest.raises(RuntimeError) as exc_info:
            run_blender_script(
                script_path="src/blender/minimal_scene.py",
                blender_bin="/usr/bin/blender",
            )
        err_text = str(exc_info.value)
        assert "FATAL BLENDER EXECUTION ERROR" in err_text
        assert "Exit Code: 1" in err_text
        assert "ModuleNotFoundError: No module named 'src'" in err_text


def test_blender_runner_error_on_missing_output(tmp_path):
    """Verify that missing or 0-byte output file raises RuntimeError even if exit code is 0."""
    missing_file = tmp_path / "never_created.png"

    def fake_success(cmd, **kwargs):
        mock_proc = MagicMock()
        mock_proc.returncode = 0
        mock_proc.stdout = "Fake render completed"
        mock_proc.stderr = ""
        return mock_proc

    with patch("subprocess.run", side_effect=fake_success):
        with pytest.raises(RuntimeError) as exc_info:
            run_blender_script(
                script_path="src/blender/minimal_scene.py",
                blender_bin="/usr/bin/blender",
                expected_output=missing_file,
            )
        err_text = str(exc_info.value)
        assert "FATAL BLENDER OUTPUT MISSING" in err_text
        assert str(missing_file) in err_text


def test_blender_scripts_self_contained_syspath_injection():
    """Verify minimal_scene.py and fiber_scene.py inject project root before importing src."""
    scripts = [
        Path("src/blender/minimal_scene.py"),
        Path("src/blender/fiber_scene.py"),
    ]
    for script in scripts:
        assert script.exists(), f"Script missing: {script}"
        content = script.read_text(encoding="utf-8")
        assert "_PROJECT_ROOT" in content, f"{script} lacks _PROJECT_ROOT injection"
        assert "sys.path.insert(0, str(_PROJECT_ROOT))" in content, f"{script} does not insert _PROJECT_ROOT into sys.path"
        
        # Verify that the insertion occurs BEFORE 'from src.'
        idx_syspath = content.index("sys.path.insert(0, str(_PROJECT_ROOT))")
        idx_src_import = content.index("from src.")
        assert idx_syspath < idx_src_import, f"{script} imports from src before injecting sys.path"


def test_blender_binary_resolution(monkeypatch, tmp_path):
    """Verify Blender binary resolution priority."""
    # 1. Custom valid path
    fake_custom = tmp_path / "custom_blender"
    fake_custom.write_text("#!/bin/sh\n", encoding="utf-8")
    # Make executable on POSIX systems or simulate executable
    with patch("os.access", return_value=True):
        res = resolve_blender_binary(custom_path=fake_custom)
        assert res == str(fake_custom.resolve())

    # 2. BLENDER_BIN environment variable
    fake_env = tmp_path / "env_blender"
    fake_env.write_text("#!/bin/sh\n", encoding="utf-8")
    monkeypatch.setenv("BLENDER_BIN", str(fake_env))
    with patch("os.access", return_value=True):
        res2 = resolve_blender_binary()
        assert res2 == str(fake_env.resolve())
