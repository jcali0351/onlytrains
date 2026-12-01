"""A gallery for every glossary article: up to 8 relevant, freely licensed photos per term from Wikimedia Commons,
using each term's searches and subject check from tools/glossary_photos.py (the term's main photo comes first).
    python tools/glossary_gallery.py [term ids]   ->  content/glossary-gallery.json"""
import json, re, sys, time, urllib.parse, urllib.request
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import importlib.util
spec = importlib.util.spec_from_file_location("gp", Path(__file__).resolve().parent / "glossary_photos.py")
src = open(spec.origin, encoding="utf-8").read()
src = src[:src.index("import sys\nonly = set(sys.argv[1:])")]          # the definitions only, not the run
gp = {"__file__": spec.origin}; exec(compile(src, "glossary_photos", "exec"), gp)
ROOT = gp["ROOT"]; TERMS = gp["TERMS"]; FREE = gp["FREE"]; NOT_FREE = gp["NOT_FREE"]; NOT_PHOTO = gp["NOT_PHOTO"]; BAD = gp["BAD"]; clean = gp["clean"]; get = gp["get"]
main = json.loads((ROOT / "content/glossary-photos.json").read_text(encoding="utf-8"))
out_p = ROOT / "content/glossary-gallery.json"
out = json.loads(out_p.read_text(encoding="utf-8")) if out_p.exists() else {}
# more searches for terms whose first searches found too few photos: (queries, subject check)
EXTRA = {
 "g-airbrake": (["Westinghouse air brake", "brake cylinder freight car", "railway air brake valve", "air brake triple valve", "brake rigging freight wagon"], r"brake"),
 "g-helper": (["helper locomotive", "pusher engine", "banking engine", "Tehachapi helper", "distributed power locomotive mid train"], r"helper|pusher|banking|banker|distributed power|mid-train|DPU"),
 "g-mu": (["electric multiple unit train", "diesel multiple unit", "EMU commuter train", "DMU railcar"], r"multiple unit|EMU|DMU|railcar"),
 "g-fireman": (["locomotive fireman", "firing a steam locomotive", "steam locomotive firebox fire", "locomotive crew steam cab"], r"fireman|firing|firebox|stoker|crew|footplate"),
}
only = set(sys.argv[1:])
for term, (queries, must) in TERMS.items():
    if term in EXTRA and only: queries = queries + EXTRA[term][0]; must = must + "|" + EXTRA[term][1]
    if only and term not in only: continue
    if not only and len(out.get(term) or []) >= 6: continue
    need = re.compile(must, re.I); got, seen = [], set()
    if main.get(term): got.append(main[term]); seen.add(main[term]["file"])
    for q in queries + [queries[0] + " railway", queries[0] + " photo"]:
        if len(got) >= 8: break
        d = get({"action": "query", "generator": "search", "gsrsearch": q + " filetype:bitmap", "gsrnamespace": 6, "gsrlimit": 40, "prop": "imageinfo",
                 "iiprop": "extmetadata|size|mime|url", "iiextmetadatafilter": "Artist|LicenseShortName|ImageDescription", "format": "json", "formatversion": 2})
        for p in sorted(d.get("query", {}).get("pages", []), key=lambda p: p.get("index", 99)):
            if len(got) >= 8: break
            ii = (p.get("imageinfo") or [{}])[0]; m = ii.get("extmetadata") or {}
            if not isinstance(m, dict) or ii.get("mime") not in ("image/jpeg", "image/png") or ii.get("width", 0) < 800: continue
            title = p["title"][5:]; desc = clean(m.get("ImageDescription", {}).get("value"))[:400]
            lic = clean(m.get("LicenseShortName", {}).get("value")); art = clean(m.get("Artist", {}).get("value"))[:100]
            if any(title[:28] == t[:28] for t in seen) or BAD.search(title) or re.search(r"WTC|Boilermaker|Office Building", title) or title in seen or not FREE.search(lic) or NOT_FREE.search(lic) or NOT_PHOTO.search(title) or BAD.search(title) or not need.search(title + " " + desc): continue
            seen.add(title); got.append({"file": title, "a": art or "Unknown", "l": lic, "page": ii.get("descriptionurl", ""), "d": re.sub(r"\.(jpe?g|png)$", "", title, flags=re.I).replace("_", " ")[:120]})
        time.sleep(0.4)
    out[term] = got
    out_p.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(term, len(got), flush=True)
print("terms with 6+ photos:", sum(1 for v in out.values() if len(v) >= 6), "of", len(out))
