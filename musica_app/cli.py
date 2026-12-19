"""CLI entry point for `musica` (launch studio, `musica update`, `--version`)."""

from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
import threading
import time
import webbrowser
from pathlib import Path

from . import __version__
from .server import create_server, find_available_port, has_ffmpeg

REPO_URL = "https://github.com/amilawjsr/musica"


def _open_browser_delayed(url: str, delay: float = 0.45) -> None:
    time.sleep(delay)
    webbrowser.open(url)


def _find_repo_root() -> Path:
    return Path(__file__).resolve().parent.parent


def _run_update() -> int:
    """Update MUSICA to the latest version from GitHub or Homebrew."""
    root = _find_repo_root()
    print(f"\n  \033[1;35m✦ MUSICA Updater\033[0m \033[2m(current: v{__version__})\033[0m")

    # 1. If installed via Homebrew (inside Cellar), delegate to brew upgrade
    if "Cellar" in root.parts and shutil.which("brew"):
        print("  \033[36m→ Detected Homebrew installation. Running `brew upgrade amilawjsr/musica/musica`...\033[0m\n")
        subprocess.run(["brew", "update"], check=False)
        proc = subprocess.run(["brew", "upgrade", "amilawjsr/musica/musica"], check=False)
        return proc.returncode

    # 2. If running from a Git clone, fetch & fast-forward main
    if (root / ".git").exists() and shutil.which("git"):
        print(f"  \033[36m→ Checking latest release from\033[0m {REPO_URL} ...")
        fetch = subprocess.run(
            ["git", "-C", str(root), "fetch", "origin", "main", "--tags"],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            check=False,
        )
        if fetch.returncode != 0:
            print(f"  \033[31m✗ Could not reach GitHub:\033[0m {fetch.stderr.strip()}")
            return 1

        # Determine current branch
        cur_branch = subprocess.run(
            ["git", "-C", str(root), "rev-parse", "--abbrev-ref", "HEAD"],
            stdout=subprocess.PIPE,
            text=True,
            check=False,
        ).stdout.strip()

        target_ref = "origin/main" if cur_branch in ("main", "HEAD", "") else f"origin/{cur_branch}"
        # Check if remote branch exists; otherwise fall back to origin/main
        ref_check = subprocess.run(
            ["git", "-C", str(root), "rev-parse", "--verify", target_ref],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=False,
        )
        if ref_check.returncode != 0:
            target_ref = "origin/main"

        local_sha = subprocess.run(
            ["git", "-C", str(root), "rev-parse", "HEAD"],
            stdout=subprocess.PIPE,
            text=True,
            check=False,
        ).stdout.strip()
        remote_sha = subprocess.run(
            ["git", "-C", str(root), "rev-parse", target_ref],
            stdout=subprocess.PIPE,
            text=True,
            check=False,
        ).stdout.strip()

        if local_sha == remote_sha:
            print(f"  \033[32m✓ MUSICA is already up to date (v{__version__} on {cur_branch}).\033[0m\n")
            return 0

        pull = subprocess.run(
            ["git", "-C", str(root), "merge", "--ff-only", target_ref],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            check=False,
        )
        if pull.returncode != 0:
            print(
                "  \033[33m! Local uncommitted or diverged changes detected.\033[0m\n"
                f"    Run manually in {root}:\n"
                "    git stash && git pull origin main\n"
            )
            return 1

        # Read updated version from freshly pulled file
        new_ver = __version__
        init_file = root / "musica_app" / "__init__.py"
        if init_file.exists():
            for line in init_file.read_text(encoding="utf-8").splitlines():
                if line.startswith("__version__"):
                    new_ver = line.split("=")[1].strip().strip('"').strip("'")
                    break

        print(f"  \033[32m✓ MUSICA updated successfully to v{new_ver}!\033[0m")
        print("  \033[2mRun `musica` anytime to launch the updated studio.\033[0m\n")
        return 0

    # 3. Standalone ZIP install fallback
    print(
        "  \033[33mℹ Standalone installation detected (no .git or Homebrew metadata).\033[0m\n"
        f"  Download the latest release from: {REPO_URL}/releases/latest\n"
        "  Or install via Homebrew for one-command updates:\n"
        "    brew install amilawjsr/musica/musica\n"
    )
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="musica",
        description="Launch MUSICA — Surreal Music Visualization & Social Video Studio.",
    )
    parser.add_argument(
        "command",
        nargs="?",
        choices=["update", "version"],
        help="Optional command: 'update' to upgrade MUSICA to the latest release, 'version' to print version.",
    )
    parser.add_argument(
        "-v",
        "--version",
        action="store_true",
        help="Show installed MUSICA version and exit.",
    )
    parser.add_argument(
        "--port",
        type=int,
        default=8765,
        help="Preferred local port (default: 8765; auto-increments if busy).",
    )
    parser.add_argument(
        "--host",
        default="127.0.0.1",
        help="Host interface to bind (default: 127.0.0.1).",
    )
    parser.add_argument(
        "--no-open",
        action="store_true",
        help="Start the local server without automatically opening a browser tab.",
    )
    args = parser.parse_args(argv)

    if args.version or args.command == "version":
        print(f"MUSICA v{__version__}")
        return 0

    if args.command == "update":
        return _run_update()

    port = find_available_port(preferred=args.port, host=args.host)
    server = create_server(host=args.host, port=port)
    url = f"http://{args.host}:{port}"

    ffmpeg_badge = "available (MP4 transcode ready)" if has_ffmpeg() else "not installed (WebM Instant / Native MP4)"
    print(
        f"\n"
        f"  \033[1;35m✦ MUSICA\033[0m \033[2mv{__version__} — Surreal Music Visualization Studio\033[0m\n"
        f"  \033[36m→ Local Studio:\033[0m  {url}\n"
        f"  \033[36m→ FFmpeg:\033[0m        {ffmpeg_badge}\n"
        f"  \033[2mTip: Run `musica update` anytime to get the latest version. Press Ctrl+C to stop.\033[0m\n",
        flush=True,
    )

    if not args.no_open:
        threading.Thread(target=_open_browser_delayed, args=(url,), daemon=True).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n  \033[2mMUSICA stopped. See you next session.\033[0m\n")
    finally:
        server.server_close()

    return 0


if __name__ == "__main__":
    sys.exit(main())
