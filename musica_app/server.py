"""Local HTTP server for MUSICA Studio with optional FFmpeg MP4 transcoding."""

from __future__ import annotations

import json
import mimetypes
import os
import shutil
import socket
import subprocess
import tempfile
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

from . import __version__

STATIC_DIR = Path(__file__).resolve().parent / "static"


def has_ffmpeg() -> bool:
    """Return True if ffmpeg is available on PATH."""
    return shutil.which("ffmpeg") is not None


def find_available_port(preferred: int = 8765, host: str = "127.0.0.1") -> int:
    """Return preferred port if free, otherwise find an available ephemeral port."""
    for port in range(preferred, preferred + 40):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            try:
                sock.bind((host, port))
                return port
            except OSError:
                continue
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind((host, 0))
        return int(sock.getsockname()[1])


class MusicaRequestHandler(SimpleHTTPRequestHandler):
    """Serves MUSICA static assets and local API endpoints."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(STATIC_DIR), **kwargs)

    def log_message(self, format: str, *args) -> None:  # noqa: A002
        # Keep terminal clean unless debugging
        if os.environ.get("MUSICA_DEBUG"):
            super().log_message(format, *args)

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()

    def do_GET(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        if parsed.path == "/api/status":
            payload = json.dumps(
                {
                    "status": "ok",
                    "name": "MUSICA",
                    "version": __version__,
                    "ffmpeg": has_ffmpeg(),
                }
            ).encode("utf-8")
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return

        if parsed.path == "/":
            self.path = "/index.html"
        super().do_GET()

    def do_POST(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        if parsed.path == "/api/convert-mp4":
            self._handle_convert_mp4()
            return
        self.send_error(HTTPStatus.NOT_FOUND, "Endpoint not found")

    def _handle_convert_mp4(self) -> None:
        ffmpeg_bin = shutil.which("ffmpeg")
        if not ffmpeg_bin:
            self._send_json(
                HTTPStatus.SERVICE_UNAVAILABLE,
                {"error": "ffmpeg is not installed on this machine."},
            )
            return

        content_length = int(self.headers.get("Content-Length", "0"))
        if content_length <= 0:
            self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Empty video payload."})
            return

        tmp_dir = tempfile.mkdtemp(prefix="musica_export_")
        in_path = Path(tmp_dir) / "input.webm"
        out_path = Path(tmp_dir) / "output.mp4"

        try:
            remaining = content_length
            with open(in_path, "wb") as f:
                while remaining > 0:
                    chunk = self.rfile.read(min(remaining, 1024 * 1024))
                    if not chunk:
                        break
                    f.write(chunk)
                    remaining -= len(chunk)

            cmd = [
                ffmpeg_bin,
                "-y",
                "-i",
                str(in_path),
                "-c:v",
                "libx264",
                "-preset",
                "fast",
                "-crf",
                "18",
                "-pix_fmt",
                "yuv420p",
                "-c:a",
                "aac",
                "-b:a",
                "192k",
                "-movflags",
                "+faststart",
                str(out_path),
            ]
            proc = subprocess.run(
                cmd,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                check=False,
            )
            if proc.returncode != 0 or not out_path.exists():
                err_tail = proc.stderr.decode("utf-8", errors="ignore")[-400:]
                self._send_json(
                    HTTPStatus.INTERNAL_SERVER_ERROR,
                    {"error": f"FFmpeg conversion failed: {err_tail}"},
                )
                return

            mp4_size = out_path.stat().st_size
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", "video/mp4")
            self.send_header("Content-Length", str(mp4_size))
            self.send_header("Content-Disposition", 'attachment; filename="musica-export.mp4"')
            self.end_headers()
            with open(out_path, "rb") as f:
                shutil.copyfileobj(f, self.wfile, length=1024 * 1024)
        finally:
            shutil.rmtree(tmp_dir, ignore_errors=True)

    def _send_json(self, status: HTTPStatus, data: dict) -> None:
        payload = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)


def create_server(host: str = "127.0.0.1", port: int = 8765) -> ThreadingHTTPServer:
    """Create and bind the local MUSICA HTTP server."""
    mimetypes.add_type("application/javascript", ".js")
    mimetypes.add_type("text/css", ".css")
    ThreadingHTTPServer.allow_reuse_address = True
    return ThreadingHTTPServer((host, port), MusicaRequestHandler)
