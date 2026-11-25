"""Centralized Blender Execution, CLI Argument Construction, and Environment Management.

Enforces:
1. --python-use-system-env and --python-exit-code 1 on all Blender CLI invocations.
2. Proper PYTHONPATH injection with the project root.
3. Strict exit code and output file integrity verification with stdout/stderr diagnostic reporting.
"""
import os
import sys
import shutil
import subprocess
from pathlib import Path
from typing import List, Optional, Dict, Any


def get_project_root() -> Path:
    """Resolve repository/project root directory."""
    # This file is at src/render/blender_runner.py
    current_file = Path(__file__).resolve()
    return current_file.parent.parent.parent


def resolve_blender_binary(custom_path: Optional[str | Path] = None) -> str:
    """Centralized resolution of Blender 4.2 LTS executable path.

    Search priority:
    1. custom_path argument (if explicitly provided)
    2. BLENDER_BIN environment variable
    3. /content/blender-4.2.4-linux-x64/blender (Standard Colab installation path)
    4. PATH (via shutil.which)
    """
    if custom_path:
        p = Path(custom_path)
        if p.is_file():
            return str(p.resolve())
        return str(custom_path)

    env_bin = os.environ.get("BLENDER_BIN")
    if env_bin:
        p = Path(env_bin)
        if p.is_file():
            return str(p.resolve())
        return str(env_bin)


    colab_default = Path("/content/blender-4.2.4-linux-x64/blender")
    if colab_default.is_file() and os.access(colab_default, os.X_OK):
        return str(colab_default.resolve())

    which_bin = shutil.which("blender")
    if which_bin:
        return which_bin

    # Default fallback path string for Colab environments
    return str(colab_default)


def build_blender_command(
    script_path: str | Path,
    script_args: Optional[List[str]] = None,
    blender_bin: Optional[str | Path] = None,
) -> List[str]:
    """Construct standard Blender execution command with mandatory flags.

    Mandatory flags:
    - -b : headless / background mode
    - --python-use-system-env : inherit external PYTHONPATH into Blender's embedded Python
    - --python-exit-code 1 : return non-zero exit code if Python script raises an unhandled exception
    - --python <script> : execution target
    - -- <script_args> : pass subsequent arguments to user script
    """
    bin_str = resolve_blender_binary(blender_bin)
    cmd = [
        bin_str,
        "-b",
        "--python-use-system-env",
        "--python-exit-code", "1",
        "--python", str(Path(script_path).resolve()),
        "--",
    ]
    if script_args:
        cmd.extend([str(a) for a in script_args])
    return cmd


def run_blender_script(
    script_path: str | Path,
    script_args: Optional[List[str]] = None,
    blender_bin: Optional[str | Path] = None,
    project_root: Optional[str | Path] = None,
    expected_output: Optional[str | Path] = None,
    extra_env: Optional[Dict[str, str]] = None,
) -> subprocess.CompletedProcess:
    """Execute a Blender Python script with verified environment, exit codes, and output checks.

    Raises RuntimeError with captured stdout/stderr if:
    - Blender returns non-zero exit code
    - expected_output does not exist or is empty
    """
    cmd = build_blender_command(script_path, script_args, blender_bin)

    root = Path(project_root).resolve() if project_root else get_project_root()
    env = os.environ.copy()
    if extra_env:
        env.update(extra_env)

    # Prepend project root to PYTHONPATH so Blender's internal Python finds 'src'
    current_pythonpath = env.get("PYTHONPATH", "")
    env["PYTHONPATH"] = f"{root}{os.pathsep}{current_pythonpath}" if current_pythonpath else str(root)

    proc = subprocess.run(cmd, env=env, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)

    if proc.returncode != 0:
        error_msg = (
            f"[FATAL BLENDER EXECUTION ERROR]\n"
            f"Command: {' '.join(cmd)}\n"
            f"Exit Code: {proc.returncode}\n"
            f"--- BLENDER STDOUT ---\n{proc.stdout}\n"
            f"--- BLENDER STDERR ---\n{proc.stderr}\n"
        )
        print(error_msg, file=sys.stderr)
        raise RuntimeError(error_msg)

    if expected_output:
        out_path = Path(expected_output)
        if not out_path.is_file() or out_path.stat().st_size < 100:
            error_msg = (
                f"[FATAL BLENDER OUTPUT MISSING]\n"
                f"Blender exited with code 0, but expected output file was not generated: {out_path}\n"
                f"--- BLENDER STDOUT ---\n{proc.stdout}\n"
                f"--- BLENDER STDERR ---\n{proc.stderr}\n"
            )
            print(error_msg, file=sys.stderr)
            raise RuntimeError(error_msg)

    return proc
