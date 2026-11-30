"""A second pass for railroads without a train photo: search Wikimedia Commons for "<railroad name> locomotive" and
accept a file only when its title names that railroad (or its reporting mark followed by a number, like "UP 844") AND a
train word, and its license is free. Updates data/railroads.json and img/railroads/<slug>-train.webp.
    python tools/more_railroad_photos.py"""
import io, json, re, time, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image
import importlib.util

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("wr", ROOT / "tools/wd_railroads.py")
UA = {"User-Agent": "OnlyTrainsBuilder/1.0 (public non-commercial rail site; https://github.com/jcali0351/onlytrains)"}
def get(url, raw=False):
    for i in range(5):
        try:
            r = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60); return r.read() if raw else json.load(r)
        except Exception as e:
            print("  retry", str(e)[:60], flush=True); time.sleep(8 * (i + 1))
    return None
clean = lambda v: re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", v or "")).strip()
FREE = re.compile(r"^(cc0|public domain|pd\b|pd-|cc by(-sa)? [1-4]\.\d|cc by(-sa)? 2\.5|attribution$)", re.I)
NOT_FREE = re.compile(r"\b(nc|nd)\b|non-?commercial|no ?deriv|fair use", re.I)
TRAIN = re.compile(r"\b(locomotive|loco|train|engine|steam|diesel|emd|alco|baldwin|gp\d|sd\d|f7|f3|e8|es44|ac4400|switcher|railcar|caboose|no\.\s?\d|#\s?\d)", re.I)
NOT_TRAIN = re.compile(r"map|route|timetable|station|depot|bridge|tunnel|building|office|logo|herald|certificate|bond|ticket|diagram|drawing|sign\b|stamp|house|platform|roundhouse|museum building", re.I)
NOT_TRAIN2 = re.compile(r"\b(n|ho|o|g|z|tt) scale\b|model|geograph|yard|shop|works|aviation|navy|machinist", re.I)
def names_it(f, r, marks):
    """The file names this railroad: its full name (2+ words, saying railroad/railway/lines) or a mark plus a number."""
    if NOT_TRAIN2.search(f): return False
    t, full = f.lower().replace("_", " "), r["name"].lower()
    if len(full.split()) >= 2 and re.search(r"rail ?road|railway|lines", full) and full in t: return True
    return any(re.search(r"\b" + re.escape(m) + r"[ _-]?\d", f) for m in marks if len(m) >= 2)
base = lambda n: re.sub(r"\s+", " ", re.sub(r"\b(Railroad|Railway|Rail Road|Company|Corporation|Lines|System|Co\.|Inc\.?|LLC)\b\.?|\(.*?\)", "", n)).strip(" ,.")

p = ROOT / "data/railroads.json"; D = json.loads(p.read_text(encoding="utf-8"))
todo = [r for r in D["railroads"] if not r.get("train")]
print(len(todo), "railroads without a train photo", flush=True)
added = 0
for n, r in enumerate(todo, 1):
    b = base(r["name"]); marks = [m.strip() for m in (r.get("marks") or "").split(",") if m.strip()]
    if len(b) < 6 and not marks: continue
    d = get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({"action": "query", "list": "search", "srsearch": f'"{b}" locomotive filetype:bitmap', "srnamespace": 6, "srlimit": 15, "format": "json"}))
    hits = [h["title"][5:] for h in (d or {}).get("query", {}).get("search", [])]
    want = [f for f in hits if TRAIN.search(f) and not NOT_TRAIN.search(f) and names_it(f, r, marks)]
    if want:
        info = get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({"action": "query", "prop": "imageinfo", "iiprop": "extmetadata|url|size|mime", "iiurlwidth": 1200,
            "iiextmetadatafilter": "Artist|LicenseShortName|LicenseUrl", "titles": "|".join("File:" + f for f in want[:8]), "format": "json", "formatversion": 2}))
        for pg in sorted((info or {}).get("query", {}).get("pages", []), key=lambda x: -((x.get("imageinfo") or [{}])[0].get("width", 0))):
            ii = (pg.get("imageinfo") or [{}])[0]; m = ii.get("extmetadata") or {}
            if not isinstance(m, dict): continue
            lic = clean(m.get("LicenseShortName", {}).get("value")); art = clean(m.get("Artist", {}).get("value"))[:160]
            if not FREE.search(lic) or NOT_FREE.search(lic) or not art or ii.get("width", 0) < 800 or ii.get("mime") not in ("image/jpeg", "image/png"): continue
            data = get(ii.get("thumburl") or ii.get("url"), raw=True)
            if not data: continue
            im = Image.open(io.BytesIO(data)).convert("RGB"); im.thumbnail((1200, 1200))
            out = ROOT / f"img/railroads/{r['slug']}-train.webp"; im.save(out, "WEBP", quality=78, method=6)
            r["train"] = {"file": f"img/railroads/{r['slug']}-train.webp", "page": ii.get("descriptionurl", ""), "artist": art, "license": lic, "license_url": m.get("LicenseUrl", {}).get("value", ""), "desc": ""}
            added += 1; print("+", r["name"], "<-", pg["title"][5:][:80], flush=True); break
    time.sleep(0.6)
    if n % 100 == 0: p.write_text(json.dumps(D, ensure_ascii=False, indent=1), encoding="utf-8"); print(n, "checked,", added, "added", flush=True)
p.write_text(json.dumps(D, ensure_ascii=False, indent=1), encoding="utf-8")
print("added", added, "train photos; now", sum(1 for x in D["railroads"] if x.get("train")))
