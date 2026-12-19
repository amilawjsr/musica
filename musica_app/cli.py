"""CLI entry point for `musica`."""

from __future__ import annotations

import argparse
import sys
import threading
import time
import webbrowser

from . import __version__
from .server import create_server, find_available_port, has_ffmpeg


def _open_browser_delayed(url: str, delay: float = 0.45) -> None:
    time.sleep(delay)
    webbrowser.open(url)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="musica",
        description="Launch MUSICA — Surreal Music Visualization & Social Video Studio.",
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

    port = find_available_port(preferred=args.port, host=args.host)
    server = create_server(host=args.host, port=port)
    url = f"http://{args.host}:{port}"

    ffmpeg_badge = "available (MP4 transcode ready)" if has_ffmpeg() else "not installed (browser native MP4/WebM)"
    print(
        f"\n"
        f"  \033[1;35m✦ MUSICA\033[0m \033[2mv{__version__} — Surreal Music Visualization Studio\033[0m\n"
        f"  \033[36m→ Local Studio:\033[0m  {url}\n"
        f"  \033[36m→ FFmpeg:\033[0m        {ffmpeg_badge}\n"
        f"  \033[2mPress Ctrl+C to stop the server.\033[0m\n",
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
