import io
import json
import os
import re
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote

from PIL import Image

OUTPUTS_DIR = Path(os.environ.get("OUTPUTS_DIR", r"D:\seaart\outputs")) / "txt2img"
LORA_DIR = Path(os.environ.get("LORA_DIR", r"D:\seaart\lora"))
PROMPTS_FILE = LORA_DIR / "character-prompts.json"
PORT = int(os.environ.get("OUTPUTS_PORT", "7861"))
IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp"}
WEIGHT_EXTS = {".safetensors", ".pt", ".ckpt"}

OUTPUT_META_CACHE: dict[str, tuple[float, dict]] = {}
THUMB_CACHE: dict[str, tuple[float, bytes]] = {}


def parse_a1111_parameters(raw: str) -> dict:
    info = {
        "prompt": "",
        "negativePrompt": "",
        "steps": 28,
        "sampler": "Euler a",
        "cfgScale": 7.0,
        "seed": 0,
        "modelName": "NL_Illustrious.safetensors",
    }
    if not raw:
        return info

    lines = raw.strip().splitlines()
    neg_idx = None
    param_idx = None

    for i, line in enumerate(lines):
        if line.startswith("Negative prompt:"):
            neg_idx = i
        elif "Steps:" in line and ("Sampler:" in line or "Seed:" in line):
            param_idx = i

    if neg_idx is not None:
        info["prompt"] = "\n".join(lines[:neg_idx]).strip()
        end = param_idx if param_idx is not None else len(lines)
        info["negativePrompt"] = (
            "\n".join(lines[neg_idx:end])
            .replace("Negative prompt:", "", 1)
            .strip()
        )
    elif param_idx is not None:
        info["prompt"] = "\n".join(lines[:param_idx]).strip()
    else:
        info["prompt"] = raw.strip()

    if param_idx is not None:
        pline = lines[param_idx]
        if m := re.search(r"Steps:\s*(\d+)", pline):
            info["steps"] = int(m.group(1))
        if m := re.search(r"Sampler:\s*([^,]+)", pline):
            info["sampler"] = m.group(1).strip()
        if m := re.search(r"CFG scale:\s*([\d.]+)", pline):
            info["cfgScale"] = float(m.group(1))
        if m := re.search(r"Seed:\s*(\d+)", pline):
            info["seed"] = int(m.group(1))
        if m := re.search(r"Model:\s*([^,]+)", pline):
            info["modelName"] = m.group(1).strip()

    return info


def list_saved_outputs() -> list[dict]:
    if not OUTPUTS_DIR.exists():
        return []

    files = sorted(
        [
            p
            for p in OUTPUTS_DIR.rglob("*")
            if p.is_file() and p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"}
        ],
        key=lambda p: p.stat().st_mtime,
    )

    items = []
    for p in files[-100:]:
        rel = p.relative_to(OUTPUTS_DIR).as_posix()
        stat = p.stat()
        mtime = stat.st_mtime
        cached = OUTPUT_META_CACHE.get(rel)
        if cached and cached[0] == mtime:
            items.append(cached[1])
            continue

        dt = datetime.fromtimestamp(mtime)
        width, height = 736, 1304
        meta = {
            "prompt": "",
            "negativePrompt": "",
            "steps": 28,
            "sampler": "Euler a",
            "cfgScale": 7.0,
            "seed": 0,
            "modelName": "NL_Illustrious.safetensors",
        }
        try:
            with Image.open(p) as im:
                width, height = im.size
                raw_params = im.info.get("parameters", "")
                if raw_params:
                    meta = parse_a1111_parameters(raw_params)
        except Exception:
            pass

        entry = {
            "id": f"disk-{rel}",
            "filename": rel,
            "createdAt": dt.isoformat(),
            "dateLabel": dt.strftime("%Y-%m-%d"),
            "timestampLabel": dt.strftime("%Y/%m/%d %H:%M:%S"),
            "width": width,
            "height": height,
            **meta,
        }
        OUTPUT_META_CACHE[rel] = (mtime, entry)
        items.append(entry)
    return items


def list_loras() -> list[dict]:
    if not LORA_DIR.exists():
        return []

    loras = []
    weights = sorted(
        [p for p in LORA_DIR.rglob("*") if p.is_file() and p.suffix.lower() in WEIGHT_EXTS],
        key=lambda p: p.name.lower(),
    )
    for w in weights:
        stem = w.stem
        folder = w.parent
        preview_file = None

        # Prefer image with matching stem, otherwise any image in the same folder
        for ext in (".webp", ".png", ".jpg", ".jpeg"):
            cand = folder / f"{stem}{ext}"
            if cand.is_file():
                preview_file = cand
                break
        if preview_file is None:
            for p in sorted(folder.iterdir(), key=lambda x: x.name.lower()):
                if p.is_file() and p.suffix.lower() in IMAGE_EXTS:
                    preview_file = p
                    break

        rel_folder = folder.relative_to(LORA_DIR).as_posix()
        display_name = stem if rel_folder == "." else f"{rel_folder} / {stem}"
        preview_rel = (
            preview_file.relative_to(LORA_DIR).as_posix() if preview_file else None
        )

        loras.append(
            {
                "id": stem,
                "name": display_name,
                "filename": w.name,
                "folder": "" if rel_folder == "." else rel_folder,
                "previewRel": preview_rel,
            }
        )
    return loras


class OutputsHandler(BaseHTTPRequestHandler):
    def _send_cors_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "*")

    def do_OPTIONS(self):
        self.send_response(204)
        self._send_cors_headers()
        self.end_headers()

    def do_POST(self):
        if self.path == "/character-prompts" or self.path == "/character-prompts/":
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length).decode("utf-8") if length > 0 else "{}"
            try:
                payload = json.loads(raw)
                lora_id = str(payload.get("id", "")).strip()
                prompt_text = str(payload.get("prompt", "")).strip()
            except Exception:
                self.send_error(400, "Invalid JSON")
                return

            if not lora_id:
                self.send_error(400, "Missing id")
                return

            existing = {}
            if PROMPTS_FILE.is_file():
                try:
                    existing = json.loads(PROMPTS_FILE.read_text(encoding="utf-8"))
                except Exception:
                    existing = {}

            if prompt_text:
                existing[lora_id] = prompt_text
            else:
                existing.pop(lora_id, None)

            LORA_DIR.mkdir(parents=True, exist_ok=True)
            PROMPTS_FILE.write_text(
                json.dumps(existing, indent=2, ensure_ascii=False),
                encoding="utf-8",
            )
            body = json.dumps({"prompts": existing}).encode("utf-8")
            self.send_response(200)
            self._send_cors_headers()
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return

        self.send_error(404, "Not found")

    def do_GET(self):
        if self.path == "/character-prompts" or self.path == "/character-prompts/":
            prompts = {}
            if PROMPTS_FILE.is_file():
                try:
                    prompts = json.loads(PROMPTS_FILE.read_text(encoding="utf-8"))
                except Exception:
                    prompts = {}
            body = json.dumps({"prompts": prompts}).encode("utf-8")
            self.send_response(200)
            self._send_cors_headers()
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if self.path == "/outputs" or self.path == "/outputs/":
            body = json.dumps({"items": list_saved_outputs()}).encode("utf-8")
            self.send_response(200)
            self._send_cors_headers()
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return

        if self.path == "/loras" or self.path == "/loras/":
            body = json.dumps({"items": list_loras()}).encode("utf-8")
            self.send_response(200)
            self._send_cors_headers()
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return

        if self.path.startswith("/lora-files/"):
            rel = unquote(self.path[len("/lora-files/") :]).lstrip("/")
            target = (LORA_DIR / rel).resolve()
            if not str(target).startswith(str(LORA_DIR.resolve())) or not target.is_file():
                self.send_error(404, "File not found")
                return
            ext = target.suffix.lower()
            ctype = (
                "image/png"
                if ext == ".png"
                else "image/webp"
                if ext == ".webp"
                else "image/jpeg"
            )
            data = target.read_bytes()
            self.send_response(200)
            self._send_cors_headers()
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return

        if self.path.startswith("/thumb/"):
            rel = unquote(self.path[len("/thumb/") :]).lstrip("/")
            target = (OUTPUTS_DIR / rel).resolve()
            if not str(target).startswith(str(OUTPUTS_DIR.resolve())) or not target.is_file():
                self.send_error(404, "File not found")
                return

            mtime = target.stat().st_mtime
            cached = THUMB_CACHE.get(rel)
            if cached and cached[0] == mtime:
                data = cached[1]
            else:
                try:
                    with Image.open(target) as im:
                        im.thumbnail((540, 960))
                        if im.mode not in ("RGB", "RGBA"):
                            im = im.convert("RGB")
                        buf = io.BytesIO()
                        im.save(buf, format="WEBP", quality=82, method=4)
                        data = buf.getvalue()
                    if len(THUMB_CACHE) > 200:
                        THUMB_CACHE.clear()
                    THUMB_CACHE[rel] = (mtime, data)
                except Exception:
                    data = target.read_bytes()

            self.send_response(200)
            self._send_cors_headers()
            self.send_header("Content-Type", "image/webp")
            self.send_header("Cache-Control", "public, max-age=86400")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return

        if self.path.startswith("/files/"):
            rel = unquote(self.path[len("/files/") :]).lstrip("/")
            target = (OUTPUTS_DIR / rel).resolve()
            if not str(target).startswith(str(OUTPUTS_DIR.resolve())) or not target.is_file():
                self.send_error(404, "File not found")
                return

            ext = target.suffix.lower()
            ctype = (
                "image/png"
                if ext == ".png"
                else "image/webp"
                if ext == ".webp"
                else "image/jpeg"
            )
            data = target.read_bytes()
            self.send_response(200)
            self._send_cors_headers()
            self.send_header("Content-Type", ctype)
            self.send_header("Cache-Control", "public, max-age=86400")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return

        self.send_error(404, "Not found")

    def log_message(self, format, *args):
        return


if __name__ == "__main__":
    OUTPUTS_DIR.mkdir(parents=True, exist_ok=True)
    server = ThreadingHTTPServer(("0.0.0.0", PORT), OutputsHandler)
    print(f"Outputs server listening on http://0.0.0.0:{PORT} -> {OUTPUTS_DIR}")
    server.serve_forever()
