"""Build only the public reader and its encrypted album into _site."""
import base64
import hashlib
import io
import json
import os
from pathlib import Path
import re
import shutil

from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "_source"
OUT = ROOT / "_site"
ITERATIONS = 600_000


def read(name):
    return (SRC / name).read_text(encoding="utf8")


def build():
    password = os.getenv("SITE_PASSWORD")
    if not password and not os.getenv("CI"):
        password = (ROOT / ".site-password").read_text(encoding="utf-8-sig").strip()
    if not password or not password.strip():
        raise SystemExit("Missing SITE_PASSWORD")
    salt = os.urandom(16)
    cipher = AESGCM(hashlib.pbkdf2_hmac("sha256", password.strip().encode(), salt, ITERATIONS))

    def seal(data):
        nonce = os.urandom(12)
        return nonce + cipher.encrypt(nonce, data, None)

    days = json.loads(read("journal.json"))
    archive = read("archive.html")
    files = {p["file"] for d in days for n in d["notes"] for p in n["photos"]}
    files.update(re.findall(r'data-file="([^"]+)"', archive))
    if OUT.is_symlink() or OUT.resolve().parent != ROOT:
        raise SystemExit("Unsafe output path")
    OUT.mkdir(exist_ok=True)
    media = OUT / "media"
    if media.is_symlink() or media.resolve().parent != OUT.resolve():
        raise SystemExit("Unsafe media path")
    media.mkdir(exist_ok=True)
    assets = {}
    for name in sorted(files):
        if Path(name).name != name:
            raise ValueError(name)
        source = ROOT / "images" / name
        with Image.open(source) as original:
            image = ImageOps.exif_transpose(original).convert("RGB")
            item = {"width": image.width, "height": image.height}
            for size in ("full", "small"):
                if size == "small":
                    image.thumbnail((680, 740))
                    buf = io.BytesIO()
                    image.save(buf, "WEBP", quality=82)
                    content = buf.getvalue()
                else:
                    content = source.read_bytes()
                encrypted = seal(content)
                path = "media/" + hashlib.sha256(encrypted).hexdigest()[:32] + ".bin"
                (OUT / path).write_bytes(encrypted)
                item[size] = path
            assets[name] = item

    active = {Path(a[k]).name for a in assets.values() for k in ("full", "small")}
    for path in media.glob("*.bin"):
        if path.name not in active:
            path.unlink()
    for name in ("cover.webp", "favicon.svg", "manifest.json", "apple-touch-icon.png",
                 "icon-192.png", "icon-512.png"):
        shutil.copyfile(ROOT / name, OUT / name)

    template = read("index.html")
    pages = read("pages.html")
    addresses = json.loads(read("addresses.json"))
    payload = json.dumps(dict(days=days, archive=archive, assets=assets, pages=pages, addresses=addresses),
                         ensure_ascii=False).encode()
    revision = salt.hex()
    html = template.replace("/*STYLE*/", read("book.css"))
    html = html.replace("/*CODE*/", "\n".join(read(f) for f in
                        ("archive.js", "viewer.js", "book.js", "unlock.js")))
    html = (html.replace("__SALT__", revision).replace("__ROUNDS__", str(ITERATIONS))
            .replace("__BOOK__", base64.b64encode(seal(payload)).decode()))
    worker = (ROOT / "sw.js").read_text(encoding="utf8").replace("__VERSION__", revision)
    (OUT / "sw.js").write_bytes(worker.encode())
    total = sum(p.stat().st_size for p in OUT.rglob("*") if p.is_file() and p.name != "index.html")
    total += len(html.encode())
    html = html.replace("0000000000", str(total).zfill(10), 1)
    (OUT / "index.html").write_bytes(html.encode())
    print(f"{len(files)} protected pictures, {total / 1e6:.1f} MB")


if __name__ == "__main__":
    build()
