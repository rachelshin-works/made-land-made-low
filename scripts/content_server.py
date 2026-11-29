"""Serve the site and refresh timeline content from its Google Docs source."""
import json
import re
import time
import threading
import urllib.request
from pathlib import Path
from html.parser import HTMLParser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
import argparse

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "data" / "timeline-content.json"
URL = "https://docs.google.com/document/d/1M_LVK_bQm9azb_0jz0SpCN8zgDiwQdu_b4WMX4zFesY/export?format=html"
lock = threading.Lock()
last_check = 0


class DocumentParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.blocks = []
        self.kind = None
        self.depth = 0
        self.parts = []

    def handle_starttag(self, tag, attrs):
        if tag in ("ol", "h1", "h2", "h3") and self.kind is None:
            self.kind, self.depth, self.parts = "heading", 1, []
        elif self.kind and tag in ("ol", "h1", "h2", "h3"):
            self.depth += 1
        elif tag == "p" and self.kind is None:
            self.kind, self.parts = "paragraph", []
        elif tag == "br" and self.kind:
            self.parts.append("\n")

    def handle_data(self, text):
        if self.kind:
            self.parts.append(text)

    def handle_endtag(self, tag):
        if self.kind == "heading" and tag in ("ol", "h1", "h2", "h3"):
            self.depth -= 1
            if self.depth:
                return
        elif not (self.kind == "paragraph" and tag == "p"):
            return
        text = "".join(self.parts).strip()
        if text:
            self.blocks.append((self.kind, text))
        self.kind = None


def parse_sections(blocks):
    files = sorted((p.name for p in (ROOT / "img").iterdir() if p.is_file()), key=len, reverse=True)
    pattern = re.compile("(" + "|".join(re.escape(name) for name in files) + ")")
    sections = []
    for kind, text in blocks:
        text = re.sub(r'werposes?', lambda match: 'Werpoes' if match[0][0].isupper() else 'werpoes', text, flags=re.I)
        text = "\n".join(line for line in text.splitlines()
                         if not re.match(r"^\s*\d+[a-z]?_[a-z0-9_]+\s*$", line)).strip()
        if not text:
            continue
        if kind == "heading":
            sections.append({"title": text, "paragraphs": [], "blocks": []})
        elif sections:
            section = sections[-1]
            for part in pattern.split(text):
                if part in files:
                    if section["blocks"] and section["blocks"][-1]["type"] == "images":
                        section["blocks"][-1]["files"].append(part)
                    else:
                        section["blocks"].append({"type": "images", "files": [part]})
                elif part.strip(" ,\n\t"):
                    prose = part.strip(" ,\n\t")
                    section["paragraphs"].append(prose)
                    section["blocks"].append({"type": "paragraph", "text": prose})
    return sections


def refresh():
    global last_check
    with lock:
        if time.monotonic() - last_check < 60 and CACHE.exists():
            return
        last_check = time.monotonic()
        try:
            with urllib.request.urlopen(URL, timeout=15) as response:
                parser = DocumentParser()
                parser.feed(response.read().decode("utf-8"))
            sections = parse_sections(parser.blocks)
            if not any("Collect Pond" in section["title"] for section in sections):
                raise ValueError("Expected document headings were not found")
            content = {"source": URL, "updatedAt": time.time(), "sections": sections}
            temporary = CACHE.with_suffix(".tmp")
            temporary.write_text(json.dumps(content, ensure_ascii=False, indent=2))
            temporary.replace(CACHE)
        except Exception as error:
            print(f"Content refresh failed. Keeping cached content. {error}", flush=True)
            if not CACHE.exists():
                raise


class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.split("?")[0] == "/api/timeline-content":
            try:
                refresh()
                body = CACHE.read_bytes()
                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Cache-Control", "no-store")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
            except Exception:
                self.send_error(503, "Document content is unavailable")
            return
        super().do_GET()


if __name__ == "__main__":
    arguments = argparse.ArgumentParser()
    arguments.add_argument("--port", type=int, default=8000)
    arguments.add_argument("--sync-only", action="store_true")
    options = arguments.parse_args()
    os.chdir(ROOT)
    refresh()
    if not options.sync_only:
        ThreadingHTTPServer(("127.0.0.1", options.port), Handler).serve_forever()
