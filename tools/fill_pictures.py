"""A photo for every CMS record that has none (content/missing-pictures.json, exported from the CMS by tools/cms_ui.js's
helper): the lead photo of the record's own English Wikipedia article, or if that is a logo or drawing, the article's
first real photo; failing that, a Commons photo whose title names the record. Only freely licensed JPEG/PNG photos at
least 640 pixels wide, credited with author and license. A match must agree with the record's name, so a record with no
good photo stays without one rather than getting the wrong picture.
    python tools/fill_pictures.py   ->  content/fill-pictures.json  {entry id: {"file", "a", "l", "page", "how"}}"""
import hashlib, json, re, sys, time, unicodedata, urllib.parse, urllib.request
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "data/world/.cache/fill"; CACHE.mkdir(parents=True, exist_ok=True)
UA = {"User-Agent": "OnlyTrainsBuilder/1.0 (https://onlytrains.tenshisystems.com; open railway database)"}
FREE = re.compile(r"^(cc0|cc[ -]by|public domain|pd|attribution|no restrictions|copyrighted free use|gfdl|fal)", re.I)
NOT_FREE = re.compile(r"\bnc\b|\bnd\b|non-?commercial|fair use", re.I)
NOT_PHOTO = re.compile(r"\.svg$|\.gif$|logo|herald|emblem|map|karte|diagram|icon|flag|seal|coat[ _]of|locator|route|plan\b|schematic|signature|"
                       r"timetable|ticket|stamp|poster|wiki|commons-|question|edit-clear|ambox", re.I)

def get(host, params):
    q = urllib.parse.urlencode(dict(params, format="json", formatversion=2))
    key = CACHE / (hashlib.md5((host + q).encode()).hexdigest() + ".json")
    if key.exists(): return json.loads(key.read_text(encoding="utf-8"))
    for i in range(6):
        try:
            d = json.load(urllib.request.urlopen(urllib.request.Request("https://" + host + "/w/api.php?" + q, headers=UA), timeout=60))
            key.write_text(json.dumps(d), encoding="utf-8"); time.sleep(0.25); return d
        except Exception as e:
            print("  retry", str(e)[:70], flush=True); time.sleep(8 * (i + 1))
    return {}
def norm(s): return re.sub(r"[^a-z0-9 ]+", " ", unicodedata.normalize("NFKD", s.lower()).encode("ascii", "ignore").decode()).split()
STOP = {"the", "and", "of", "railroad", "railway", "company", "rail", "inc", "corporation", "co", "line", "trail", "state", "park", "museum", "scale", "gauge"}
def key_words(s): return [w for w in norm(s) if w not in STOP] or norm(s)
def agrees(name, text):
    k, t = key_words(name), set(norm(text))
    return k and sum(1 for w in k if w in t) >= max(1, len(k) - (1 if len(k) >= 3 else 0))
HINT = {"Railroads": "railroad", "Rail-trails": "trail", "Locomotives": "locomotive", "Model train makers": "model trains", "Museums": "museum",
        "Model scales": "model railway scale", "Heritage railways": "railroad", "Stations": "station", "Histories": "railroad", "Spotting locations": ""}

def license_of(files):
    out = {}
    for i in range(0, len(files), 50):
        d = get("commons.wikimedia.org", {"action": "query", "prop": "imageinfo", "iiprop": "extmetadata|size|mime|url", "iiextmetadatafilter": "Artist|LicenseShortName",
                                          "titles": "|".join("File:" + f for f in files[i:i + 50])})
        norm_ = {r["to"]: r["from"] for r in d.get("query", {}).get("normalized", [])}
        for p in d.get("query", {}).get("pages", []):
            ii = (p.get("imageinfo") or [{}])[0]; m = ii.get("extmetadata") or {}
            lic = re.sub(r"<[^>]+>", "", (m.get("LicenseShortName") or {}).get("value", "")).strip()
            if p.get("missing") or ii.get("mime") not in ("image/jpeg", "image/png") or ii.get("width", 0) < 640 or not FREE.search(lic) or NOT_FREE.search(lic): continue
            art = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", (m.get("Artist") or {}).get("value", ""))).strip()[:90] or "Unknown"
            out[norm_.get(p["title"], p["title"]).split(":", 1)[1]] = {"a": art, "l": lic, "page": ii.get("descriptionurl", "")}
    return out

rows = json.loads((ROOT / "content/missing-pictures.json").read_text(encoding="utf-8"))
out_p = ROOT / "content/fill-pictures.json"
out = json.loads(out_p.read_text(encoding="utf-8")) if out_p.exists() else {}
for n, (kind, eid, title, state, place, typ, marks, qid) in enumerate(rows):
    if str(eid) in out: continue
    title = re.sub(r"&amp;", "&", title)
    q = " ".join(x for x in [title, state if kind in ("Railroads", "Rail-trails", "Museums", "Stations", "Heritage railways") else "", HINT.get(kind, "")] if x)
    found = None
    s = get("en.wikipedia.org", {"action": "query", "list": "search", "srsearch": q, "srlimit": 3})
    for hit in (s.get("query", {}).get("search") or []):
        if not agrees(title, hit["title"]): continue
        d = get("en.wikipedia.org", {"action": "query", "prop": "pageimages|images", "piprop": "name", "imlimit": 40, "titles": hit["title"], "redirects": 1})
        pg = (d.get("query", {}).get("pages") or [{}])[0]
        cands = ([pg["pageimage"]] if pg.get("pageimage") else []) + [i["title"].split(":", 1)[1].replace(" ", "_") for i in pg.get("images", [])]
        cands = [c.replace("_", " ") for c in cands if not NOT_PHOTO.search(c) and re.search(r"\.(jpe?g|png)$", c, re.I)]
        lic = license_of(list(dict.fromkeys(cands))[:12])
        for c in cands:
            if c in lic: found = dict(lic[c], file=c, how="wikipedia: " + hit["title"]); break
        if found: break
    if not found:
        s = get("commons.wikimedia.org", {"action": "query", "list": "search", "srnamespace": 6, "srlimit": 15, "srsearch": '"' + title + '" filetype:bitmap'})
        hits = [h["title"].split(":", 1)[1] for h in (s.get("query", {}).get("search") or []) if not NOT_PHOTO.search(h["title"]) and agrees(title, h["title"])]
        lic = license_of(hits[:10])
        for c in hits:
            if c in lic: found = dict(lic[c], file=c, how="commons search"); break
    out[str(eid)] = found or {}
    if n % 25 == 0:
        out_p.write_text(json.dumps(out, ensure_ascii=False, indent=0), encoding="utf-8")
        print(n, "/", len(rows), "found", sum(1 for v in out.values() if v), flush=True)
out_p.write_text(json.dumps(out, ensure_ascii=False, indent=0), encoding="utf-8")
print("done:", sum(1 for v in out.values() if v), "of", len(out), "records got a photo")
