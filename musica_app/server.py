"""Local HTTP server for MUSICA Studio with native folder picker, direct save, and FFmpeg MP4 transcoding."""

from __future__ import annotations

import json
import mimetypes
import os
import platform
import re
import shutil
import socket
import subprocess
import tempfile
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from . import __version__

STATIC_DIR = Path(__file__).resolve().parent / "static"


def has_ffmpeg() -> bool:
    """Return True if ffmpeg is available on PATH."""
    return shutil.which("ffmpeg") is not None


def default_export_dir() -> str:
    """Return a sensible default export directory on the user's machine."""
    home = Path.home()
    downloads = home / "Downloads"
    if downloads.exists():
        return str(downloads)
    return str(home)


def pick_native_folder() -> str | None:
    """Open the OS-native folder selection dialog and return the chosen path, or None if cancelled."""
    sys_name = platform.system()
    try:
        if sys_name == "Darwin":
            script = 'POSIX path of (choose folder with prompt "Choose where MUSICA should save your videos:")'
            proc = subprocess.run(
                ["osascript", "-e", script],
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
                check=False,
            )
            if proc.returncode == 0 and proc.stdout.strip():
                return proc.stdout.strip().rstrip("/")
            return None

        if sys_name == "Windows":
            ps_script = (
                "Add-Type -AssemblyName System.Windows.Forms; "
                "$f = New-Object System.Windows.Forms.FolderBrowserDialog; "
                "$f.Description = 'Choose where MUSICA should save your videos'; "
                "if ($f.ShowDialog() -eq 'OK') { Write-Output $f.SelectedPath }"
            )
            proc = subprocess.run(
                ["powershell", "-NoProfile", "-Command", ps_script],
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
                check=False,
            )
            if proc.returncode == 0 and proc.stdout.strip():
                return proc.stdout.strip()
            return None

        # Linux fallback
        if shutil.which("zenity"):
            proc = subprocess.run(
                ["zenity", "--file-selection", "--directory", "--title=Choose MUSICA Export Folder"],
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
                check=False,
            )
            if proc.returncode == 0 and proc.stdout.strip():
                return proc.stdout.strip()
    except Exception:
        return None
    return None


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


def _sanitize_filename(name: str) -> str:
    clean = re.sub(r"[^a-zA-Z0-9._-]+", "-", name).strip("-.")
    return clean or "musica-export.webm"


VIDEO_FORMAT_EXT = {
    "mp4": ".mp4",
    "hevc": ".mp4",
    "mov": ".mov",
    "webm": ".webm",
    "gif": ".gif",
    "png": ".png",
}


def _is_mp4(path: Path) -> bool:
    """True when the file is already an ISO base-media (MP4) container."""
    with open(path, "rb") as f:
        return f.read(12)[4:8] == b"ftyp"


def _transcode_video(in_path: Path, out_path: Path, fmt: str = "mp4") -> bool:
    """Transcode a captured video into modern social/pro video formats via FFmpeg."""
    ffmpeg_bin = shutil.which("ffmpeg")
    if not ffmpeg_bin:
        return False

    if fmt == "mp4" and _is_mp4(in_path):
        # The browser already encoded H.264: keep the picture untouched, normalise audio to AAC.
        cmd = [
            ffmpeg_bin, "-y", "-i", str(in_path),
            "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart",
            str(out_path),
        ]
    elif fmt == "hevc":
        cmd = [
            ffmpeg_bin, "-y", "-i", str(in_path),
            "-c:v", "libx265", "-tag:v", "hvc1", "-preset", "fast", "-crf", "20",
            "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
            str(out_path),
        ]
    elif fmt == "mov":
        cmd = [
            ffmpeg_bin, "-y", "-i", str(in_path),
            "-c:v", "libx264", "-preset", "fast", "-crf", "16",
            "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart",
            str(out_path),
        ]
    elif fmt == "gif":
        cmd = [
            ffmpeg_bin, "-y", "-i", str(in_path),
            "-vf", "fps=18,scale=480:-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse",
            "-loop", "0", str(out_path),
        ]
    else:
        # Default: universal H.264 + AAC MP4 (TikTok, Reels, Shorts, YouTube, Facebook)
        cmd = [
            ffmpeg_bin, "-y", "-i", str(in_path),
            "-c:v", "libx264", "-preset", "fast", "-crf", "18",
            "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
            str(out_path),
        ]

    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False)
    return proc.returncode == 0 and out_path.exists()


class MusicaRequestHandler(SimpleHTTPRequestHandler):
    """Serves MUSICA static assets and local API endpoints."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(STATIC_DIR), **kwargs)

    def log_message(self, format: str, *args) -> None:  # noqa: A002
        if os.environ.get("MUSICA_DEBUG"):
            super().log_message(format, *args)

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()

    def do_GET(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        if parsed.path == "/api/status":
            self._send_json(
                HTTPStatus.OK,
                {
                    "status": "ok",
                    "name": "MUSICA",
                    "version": __version__,
                    "ffmpeg": has_ffmpeg(),
                    "platform": platform.system(),
                    "defaultExportDir": default_export_dir(),
                },
            )
            return

        if parsed.path == "/":
            self.path = "/index.html"
        super().do_GET()

    def _is_same_origin(self) -> bool:
        """Refuse writes requested by other websites open in the same browser."""
        if self.headers.get("Sec-Fetch-Site", "same-origin") not in ("same-origin", "none"):
            return False
        origin = self.headers.get("Origin")
        return not origin or urlparse(origin).netloc == self.headers.get("Host")

    def do_POST(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        if not self._is_same_origin():
            self.close_connection = True
            self._send_json(HTTPStatus.FORBIDDEN, {"error": "Cross-origin requests are not allowed."})
            return
        if parsed.path == "/api/pick-folder":
            folder = pick_native_folder()
            self._send_json(HTTPStatus.OK, {"folder": folder})
            return
        if parsed.path == "/api/convert-mp4":
            self._handle_convert(parse_qs(parsed.query).get("format", ["mp4"])[0])
            return
        if parsed.path == "/api/save-video":
            self._handle_save_video(parsed.query)
            return
        self.send_error(HTTPStatus.NOT_FOUND, "Endpoint not found")

    def _read_body_to_file(self, path: Path) -> int:
        try:
            content_length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            return 0
        if content_length <= 0:
            return 0
        remaining = content_length
        written = 0
        with open(path, "wb") as f:
            while remaining > 0:
                chunk = self.rfile.read(min(remaining, 1024 * 1024))
                if not chunk:
                    break
                f.write(chunk)
                remaining -= len(chunk)
                written += len(chunk)
        return written

    def _handle_convert(self, fmt: str) -> None:
        fmt = fmt if fmt in ("mp4", "mov", "hevc") else "mp4"
        if not has_ffmpeg():
            self._send_json(
                HTTPStatus.SERVICE_UNAVAILABLE,
                {"error": "ffmpeg is not installed on this machine."},
            )
            return

        tmp_dir = tempfile.mkdtemp(prefix="musica_export_")
        in_path = Path(tmp_dir) / "input.bin"
        out_path = Path(tmp_dir) / f"output{VIDEO_FORMAT_EXT[fmt]}"

        try:
            if self._read_body_to_file(in_path) <= 0:
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Empty video payload."})
                return

            if not _transcode_video(in_path, out_path, fmt):
                self._send_json(
                    HTTPStatus.INTERNAL_SERVER_ERROR,
                    {"error": "FFmpeg conversion failed."},
                )
                return

            mp4_size = out_path.stat().st_size
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", "video/quicktime" if fmt == "mov" else "video/mp4")
            self.send_header("Content-Length", str(mp4_size))
            self.send_header("Content-Disposition", f'attachment; filename="musica-export{VIDEO_FORMAT_EXT[fmt]}"')
            self.end_headers()
            with open(out_path, "rb") as f:
                shutil.copyfileobj(f, self.wfile, length=1024 * 1024)
        finally:
            shutil.rmtree(tmp_dir, ignore_errors=True)

    def _handle_save_video(self, query_str: str) -> None:
        qs = parse_qs(query_str)
        target_dir_str = (qs.get("dir", [""])[0] or default_export_dir()).strip()
        filename = _sanitize_filename(qs.get("filename", ["musica-export.webm"])[0])
        want_mp4 = qs.get("mp4", ["1"])[0] == "1"
        req_fmt = (qs.get("format", [""])[0] or ("mp4" if want_mp4 else "webm")).lower()
        # "raw" stores the upload exactly as the browser made it.
        raw = req_fmt == "raw"
        if not raw and req_fmt not in VIDEO_FORMAT_EXT:
            req_fmt = "mp4"

        target_dir = Path(target_dir_str).expanduser()
        try:
            target_dir.mkdir(parents=True, exist_ok=True)
        except OSError as exc:
            self._send_json(HTTPStatus.BAD_REQUEST, {"error": f"Cannot write to folder: {exc}"})
            return

        tmp_dir = tempfile.mkdtemp(prefix="musica_save_")
        in_path = Path(tmp_dir) / filename
        out_dir = Path(tmp_dir) / "out"
        out_dir.mkdir()
        try:
            written = self._read_body_to_file(in_path)
            if written <= 0:
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Empty video payload."})
                return

            final_src = in_path
            final_name = filename
            if not raw and req_fmt not in ("webm", "png") and has_ffmpeg():
                target_ext = VIDEO_FORMAT_EXT[req_fmt]
                out_tmp = out_dir / (Path(filename).stem + target_ext)
                if _transcode_video(in_path, out_tmp, req_fmt):
                    final_src = out_tmp
                    final_name = out_tmp.name

            dest = target_dir / final_name
            # Avoid overwriting existing file by appending numeric suffix
            if dest.exists():
                stem = dest.stem
                suffix = dest.suffix
                counter = 2
                while dest.exists():
                    dest = target_dir / f"{stem}-{counter}{suffix}"
                    counter += 1

            shutil.move(str(final_src), str(dest))
            self._send_json(
                HTTPStatus.OK,
                {
                    "savedPath": str(dest),
                    "filename": dest.name,
                    "size": dest.stat().st_size,
                },
            )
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
    mimetypes.add_type("image/svg+xml", ".svg")
    mimetypes.add_type("image/png", ".png")
    mimetypes.add_type("image/webp", ".webp")
    mimetypes.add_type("font/woff2", ".woff2")
    mimetypes.add_type("application/manifest+json", ".webmanifest")
    ThreadingHTTPServer.allow_reuse_address = True
    return ThreadingHTTPServer((host, port), MusicaRequestHandler)
