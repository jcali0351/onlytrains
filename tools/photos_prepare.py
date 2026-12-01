"""Img Bot's inline photos -> resized copies for the CMS (the originals are never committed).

    python tools/photos_prepare.py /workspace/onlytrains-images

Reads <package>/manifest.json (file, page, placement, alt, caption, author, title, license, license_url, source_url, date,
location, width, height, bytes) and writes, for every photo:
    content/photos/<page>/<NN-name>.jpg    at most 1600 px wide (or 1600 px tall for portrait photos), JPEG quality 82,
                                           progressive, no metadata. The CMS keeps this file as the JPEG fallback and makes
                                           its WebP copies (320, 800, 1600 px) when tools/cms_phase2.js uploads it; the
                                           platform adds AVIF copies where the server supports them.
    content/photos/manifest.json           the same entries with "file" pointing at the copy, its own width/height/bytes,
                                           "orig" (the original's size) and "key" (the id the installer uses to find the
                                           photo again in the Media Center and on the page, so a second run changes nothing).
Rerunning skips copies that already exist."""
import hashlib, json, re, sys
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "content/photos"
MAX = 1600

def main(pkg):
    pkg = Path(pkg)
    items = json.loads((pkg / "manifest.json").read_text(encoding="utf-8"))
    out = []
    for x in items:
        src = pkg / x["file"]
        page = x["page"].strip("/").removesuffix(".html")
        name = Path(x["file"]).stem
        dst = OUT / page / (name + ".jpg")
        dst.parent.mkdir(parents=True, exist_ok=True)
        if not dst.exists():
            with Image.open(src) as im:
                im.draft("RGB", (MAX * 2, MAX * 2))
                im = ImageOps.exif_transpose(im).convert("RGB")
                im.thumbnail((MAX, MAX), Image.LANCZOS)
                im.save(dst, "JPEG", quality=82, optimize=True, progressive=True)
        with Image.open(dst) as im:
            w, h = im.size
        key = "otimg-" + hashlib.sha1((page + "/" + name).encode()).hexdigest()[:10]
        e = {k: x.get(k, "") for k in ("page", "placement", "alt", "caption", "author", "title", "license", "license_url", "source_url", "date", "location")}
        e.update({"file": dst.relative_to(ROOT).as_posix(), "width": w, "height": h, "bytes": dst.stat().st_size,
                  "orig": {"width": x.get("width"), "height": x.get("height"), "bytes": x.get("bytes")}, "key": key,
                  "heading": (re.search(r"under the '(.+?)' heading", x.get("placement", "")) or [None, ""])[1]})
        out.append(e)
        print(f"{dst.relative_to(ROOT)}  {w}x{h}  {dst.stat().st_size // 1024} KB")
    (OUT / "manifest.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(len(out), "photos,", sum(e["bytes"] for e in out) // 1024 // 1024, "MB of copies")

if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "/workspace/onlytrains-images")
