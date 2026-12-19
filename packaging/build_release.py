"""Cross-platform release packager for MUSICA.

Builds:
  - dist/musica-v<version>-universal.zip  (unzip & double-click on macOS, Windows, or Linux)
  - dist/MUSICA-v<version>-macOS.dmg      (when run on macOS)
"""

from __future__ import annotations

import platform
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from musica_app import __version__  # noqa: E402

DIST = ROOT / "dist"
EXCLUDE_DIRS = {".git", "dist", "__pycache__", ".venv", "venv", ".github"}


def build_universal_zip() -> Path:
    DIST.mkdir(parents=True, exist_ok=True)
    zip_path = DIST / f"musica-v{__version__}-universal.zip"
    prefix = f"musica-v{__version__}"

    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for path in sorted(ROOT.rglob("*")):
            rel = path.relative_to(ROOT)
            if any(part in EXCLUDE_DIRS for part in rel.parts):
                continue
            if path.is_dir() or path.name == ".DS_Store" or path.suffix == ".pyc":
                continue
            arcname = f"{prefix}/{rel.as_posix()}"
            zf.write(path, arcname)

    print(f"✓ Built universal ZIP: {zip_path} ({zip_path.stat().st_size / 1024:.1f} KB)")
    return zip_path


def main() -> int:
    build_universal_zip()
    if platform.system() == "Darwin":
        dmg_script = ROOT / "packaging" / "macos" / "build_macos_app.sh"
        subprocess.run(["bash", str(dmg_script)], check=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
