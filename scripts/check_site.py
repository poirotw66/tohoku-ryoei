"""Check the actual Pages artifact, including every photo, before deployment."""
import base64
import hashlib
import io
import json
import os
import re

from lock_site import AESGCM, Image, OUT, ROOT, read


def check():
    html = (OUT / "index.html").read_text(encoding="utf8")
    password = os.getenv("SITE_PASSWORD") or (ROOT / ".site-password").read_text(encoding="utf-8-sig")
    salt = re.search(r'const release = "([0-9a-f]+)"', html)[1]
    rounds = int(re.search(r'const rounds = (\d+)', html)[1])
    cipher = AESGCM(hashlib.pbkdf2_hmac("sha256", password.strip().encode(),
                                        bytes.fromhex(salt), rounds))
    blob = base64.b64decode(re.search(r'const locked = "([^"]+)"', html)[1])
    data = json.loads(cipher.decrypt(blob[:12], blob[12:], None))
    assert data["days"] == json.loads(read("journal.json"))
    assert data["archive"] == read("archive.html")
    assert data["pages"] == read("pages.html")
    assert data["addresses"] == json.loads(read("addresses.json"))
    assert len(data["days"]) == 7
    for day in data["days"]:
        photos = [p for n in day["notes"] for p in n["photos"]]
        assert 0 <= day["cover"] < len(photos)
        assert all(p["file"] in data["assets"] and p["caption"] for p in photos)
        assert all(n["body"] not in html for n in day["notes"])

    allowed = {"manifest.json", "favicon.svg", "index.html", "sw.js", "cover.webp",
               "icon-192.png", "icon-512.png", "apple-touch-icon.png"}
    for name, asset in data["assets"].items():
        for size in ["full", "small"]:
            path = asset[size]
            assert re.fullmatch(r"media/[0-9a-f]{32}\.bin", path)
            allowed.add(path)
            payload = (OUT / path).read_bytes()
            plain = cipher.decrypt(payload[:12], payload[12:], None)
            if size == "full":
                assert plain == (ROOT / "images" / name).read_bytes()
            else:
                with Image.open(io.BytesIO(plain)) as img:
                    assert img.format == "WEBP" and img.width <= 680 and img.height <= 740
                    img.verify()

    actual = {f.relative_to(OUT).as_posix() for f in OUT.rglob("*") if f.is_file()}
    assert actual == allowed, actual ^ allowed
    assert salt in (OUT / "sw.js").read_text(encoding="utf8")
    assert sum((OUT / f).stat().st_size for f in actual) == int(
        re.search(r'const totalBytes = Number\("(\d+)"\)', html)[1])
    print(f"Verified {len(actual)} published files and {len(data['assets'])} encrypted image pairs.")


if __name__ == "__main__":
    check()
