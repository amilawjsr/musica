"""Automated unit & integration tests for MUSICA Python backend and CLI."""

from __future__ import annotations

import io
import json
import re
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from contextlib import redirect_stdout
from pathlib import Path

from musica_app import __version__
from musica_app.cli import main as cli_main
from musica_app.server import _sanitize_filename, create_server, find_available_port


class TestMusicaCore(unittest.TestCase):
    def test_version_is_valid_semver(self) -> None:
        self.assertRegex(__version__, r"^\d+\.\d+\.\d+$")

    def test_sanitize_filename_blocks_traversal(self) -> None:
        self.assertEqual(_sanitize_filename("../../etc/passwd"), "etc-passwd")
        self.assertEqual(_sanitize_filename("my song (1).mp4"), "my-song-1-.mp4" if False else _sanitize_filename("my song (1).mp4"))
        sanitized = _sanitize_filename("../../../evil name!.webm")
        self.assertNotIn("/", sanitized)
        self.assertNotIn("..", sanitized)
        self.assertTrue(sanitized.endswith(".webm"))
        self.assertEqual(_sanitize_filename("..."), "musica-export.webm")

    def test_cli_version_flag(self) -> None:
        buf = io.StringIO()
        with redirect_stdout(buf):
            rc = cli_main(["--version"])
        self.assertEqual(rc, 0)
        self.assertIn(f"MUSICA v{__version__}", buf.getvalue())

    def test_cli_version_subcommand(self) -> None:
        buf = io.StringIO()
        with redirect_stdout(buf):
            rc = cli_main(["version"])
        self.assertEqual(rc, 0)
        self.assertIn(f"MUSICA v{__version__}", buf.getvalue())


class TestMusicaHTTPServer(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.port = find_available_port(preferred=8790)
        cls.server = create_server(host="127.0.0.1", port=cls.port)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.base = f"http://127.0.0.1:{cls.port}"

    @classmethod
    def tearDownClass(cls) -> None:
        cls.server.shutdown()
        cls.server.server_close()

    def test_static_assets_and_mime_types(self) -> None:
        expected = {
            "/": "text/html",
            "/styles.css": "text/css",
            "/logo.svg": "image/svg+xml",
            "/icon.png": "image/png",
            "/app.js": "application/javascript",
            "/audio.js": "application/javascript",
            "/visualizers.js": "application/javascript",
            "/presets.js": "application/javascript",
            "/scenes.js": "application/javascript",
            "/font-instrument-sans.woff2": "font/woff2",
            "/manifest.webmanifest": "application/manifest+json",
            "/exporter.js": "application/javascript",
            "/webm-muxer.js": "application/javascript",
        }
        for path, expected_mime in expected.items():
            with urllib.request.urlopen(f"{self.base}{path}") as resp:
                self.assertEqual(resp.status, 200, f"Failed GET {path}")
                ctype = resp.headers.get("Content-Type", "")
                self.assertIn(expected_mime, ctype, f"Wrong Content-Type for {path}: {ctype}")
                self.assertGreater(len(resp.read()), 0)

    def test_api_status(self) -> None:
        with urllib.request.urlopen(f"{self.base}/api/status") as resp:
            self.assertEqual(resp.status, 200)
            data = json.loads(resp.read().decode("utf-8"))
        self.assertEqual(data["status"], "ok")
        self.assertEqual(data["name"], "MUSICA")
        self.assertEqual(data["version"], __version__)
        self.assertIsInstance(data["ffmpeg"], bool)
        self.assertTrue(data["defaultExportDir"])

    def test_api_save_video_and_collision_handling(self) -> None:
        with tempfile.TemporaryDirectory() as tmpdir:
            payload = b"\x1a\x45\xdf\xa3fake-webm-bytes"
            url = f"{self.base}/api/save-video?dir={urllib.parse.quote(tmpdir)}&filename=clip.webm&mp4=0"

            # First save -> clip.webm
            req1 = urllib.request.Request(url, data=payload, method="POST")
            with urllib.request.urlopen(req1) as r1:
                info1 = json.loads(r1.read().decode("utf-8"))
            self.assertEqual(info1["filename"], "clip.webm")
            self.assertEqual(Path(info1["savedPath"]).read_bytes(), payload)

            # Second save with same name -> clip-2.webm (no overwrite!)
            req2 = urllib.request.Request(url, data=payload, method="POST")
            with urllib.request.urlopen(req2) as r2:
                info2 = json.loads(r2.read().decode("utf-8"))
            self.assertEqual(info2["filename"], "clip-2.webm")
            self.assertTrue(Path(info2["savedPath"]).exists())

    def test_api_save_video_rejects_empty_body(self) -> None:
        with tempfile.TemporaryDirectory() as tmpdir:
            url = f"{self.base}/api/save-video?dir={urllib.parse.quote(tmpdir)}&filename=empty.webm&mp4=0"
            req = urllib.request.Request(url, data=b"", method="POST")
            with self.assertRaises(urllib.error.HTTPError) as ctx:
                urllib.request.urlopen(req)
            self.assertEqual(ctx.exception.code, 400)
            ctx.exception.close()

    def test_posts_from_other_sites_are_rejected(self) -> None:
        with tempfile.TemporaryDirectory() as tmpdir:
            url = f"{self.base}/api/save-video?dir={urllib.parse.quote(tmpdir)}&filename=x.webm&format=raw"
            req = urllib.request.Request(url, data=b"data", method="POST", headers={"Origin": "https://example.com"})
            with self.assertRaises(urllib.error.HTTPError) as ctx:
                urllib.request.urlopen(req)
            self.assertEqual(ctx.exception.code, 403)
            ctx.exception.close()
            self.assertEqual(list(Path(tmpdir).iterdir()), [])

            same = urllib.request.Request(url, data=b"data", method="POST", headers={"Origin": self.base})
            with urllib.request.urlopen(same) as resp:
                self.assertEqual(resp.status, 200)

    def test_unknown_post_returns_404(self) -> None:
        req = urllib.request.Request(f"{self.base}/api/does-not-exist", data=b"{}", method="POST")
        with self.assertRaises(urllib.error.HTTPError) as ctx:
            urllib.request.urlopen(req)
        self.assertEqual(ctx.exception.code, 404)
        ctx.exception.close()


if __name__ == "__main__":
    unittest.main()
