#!/usr/bin/env python3
"""Start local VOICEVOX (if not already listening), wait for :50021, and run generate_audio_v9."""
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

VOICEVOX_EXE = Path(r"C:\Users\akasofukouta\AppData\Local\Programs\VOICEVOX\VOICEVOX.exe")


def is_up() -> bool:
    try:
        with urllib.request.urlopen("http://127.0.0.1:50021/version", timeout=2) as r:
            return r.status == 200
    except Exception:
        return False


def main():
    proc = None
    if not is_up():
        print(f"Launching VOICEVOX ({VOICEVOX_EXE})...", flush=True)
        proc = subprocess.Popen([str(VOICEVOX_EXE)])
        for i in range(60):
            if is_up():
                print(f"VOICEVOX engine ready on :50021 after {i+1}s!", flush=True)
                break
            time.sleep(1.0)
        else:
            raise RuntimeError("VOICEVOX engine did not respond on :50021 within 60s")
    else:
        print("VOICEVOX engine already listening on :50021!", flush=True)

    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import generate_audio_v9
    generate_audio_v9.main()


if __name__ == "__main__":
    main()
