"""Download the Commons pictures listed in data/wd/photos.json (1280 px thumbnails), save them as WebP without
metadata in img/wd/<slug>.webp, and write each one's slug back into photos.json. Serial and polite; safe to re-run.
Usage: python tools/wd_photos.py"""
import io, json, os, re, sys, time, urllib.request, urllib.error
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = "OnlyTrainsBuilder/1.0 (https://onlytrains.tenshisystems.com; open railway database)"
META = os.path.join(ROOT, "data", "wd", "photos.json")
OUT = os.path.join(ROOT, "img", "wd")
os.makedirs(OUT, exist_ok=True)
meta = json.load(open(META, encoding="utf-8"))

def slug(name):
    base = re.sub(r"\.[a-z0-9]+$", "", name, flags=re.I).lower()
    s = re.sub(r"[^a-z0-9]+", "-", base).strip("-")[:70].strip("-")
    return s or "photo"

used, done, failed = set(), 0, []
for name, m in meta.items():
    s = m.get("slug") or slug(name)
    while s in used and not m.get("slug"):
        s += "-x"
    used.add(s)
    m["slug"] = s
    dest = os.path.join(OUT, s + ".webp")
    if os.path.exists(dest):
        done += 1
        continue
    for attempt in range(4):
        try:
            req = urllib.request.Request(m["thumb"], headers={"User-Agent": UA})
            raw = urllib.request.urlopen(req, timeout=60).read()
            Image.MAX_IMAGE_PIXELS = None
            im = ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert("RGB")
            im.thumbnail((1280, 1280), Image.LANCZOS)
            im.save(dest, "WEBP", quality=74, method=5)       # no exif= argument: metadata is dropped
            m["width"], m["height"] = im.size
            done += 1
            break
        except urllib.error.HTTPError as e:
            if e.code == 429:
                time.sleep(20 * (attempt + 1)); continue
            failed.append((name, str(e))); break
        except Exception as e:                                    # noqa: BLE001
            if attempt == 3: failed.append((name, str(e)))
            time.sleep(3)
    time.sleep(0.4)
    if done % 50 == 0:
        print(f"{done}/{len(meta)}", flush=True)
        json.dump(meta, open(META, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
for name, err in failed:
    meta[name]["failed"] = err
json.dump(meta, open(META, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
print("done", done, "failed", len(failed))
