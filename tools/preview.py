"""Jalankan dengan: python3 tools/preview.py"""

import errno
import json
import re
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit


ROOT = Path(__file__).resolve().parent.parent
IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif"}


class PreviewHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        url = urlsplit(self.path)
        if url.path != "/project-images.json":
            return super().do_GET()

        project_root = ROOT / "asset" / "projects"
        slug = parse_qs(url.query).get("project", [None])[0]
        if slug is not None and not re.fullmatch(r"[a-z0-9-]+", slug):
            return self.send_error(400, "Nama proyek tidak valid")

        def image_names(folder):
            return [path.name for path in folder.iterdir()
                    if path.is_file() and path.suffix.lower() in IMAGE_EXTENSIONS] if folder.is_dir() else []

        images = image_names(project_root / slug) if slug else {
            folder.name: image_names(folder)
            for folder in project_root.iterdir() if folder.is_dir()
        }
        content = json.dumps(images).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(content)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(content)


if __name__ == "__main__":
    handler = partial(PreviewHandler, directory=str(ROOT))
    for port in range(8000, 8011):
        try:
            server = ThreadingHTTPServer(("127.0.0.1", port), handler)
            break
        except OSError as error:
            if error.errno != errno.EADDRINUSE:
                raise
    else:
        raise OSError("Port 8000–8010 sudah digunakan")

    with server:
        print(f"Buka http://127.0.0.1:{port}/", flush=True)
        server.serve_forever()
