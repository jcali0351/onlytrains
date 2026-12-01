"""More to read and a gallery for every World Trains Database record that has a Wikipedia article.
    python tools/world_deep.py      ->  data/world/deep/<set>/<CC>.json   {qid: {"x": intro, "u": article, "g": [[file, author, license], ...]}}

  x  the article's introduction (Wikipedia, CC BY-SA 4.0; the page credits and links the article), at most ~2,400 characters
  g  up to 10 photos used in the article: freely licensed JPEG/PNG photos on Wikimedia Commons at least 640 pixels wide,
     not maps, logos, diagrams, flags or icons; the record's own main photo is left out (the page already shows it).
Answers are cached in data/world/.cache/deep (so a rerun only asks for what is missing). Polite: one request at a time."""
import hashlib, json, re, sys, time, urllib.parse, urllib.request
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
W = ROOT / "data/world"
OUT = W / "deep"
CACHE = W / ".cache/deep"; CACHE.mkdir(parents=True, exist_ok=True)
UA = {"User-Agent": "OnlyTrainsBuilder/1.0 (https://onlytrains.tenshisystems.com; open railway database)"}
SETS = ["stock", "locos", "services", "railways", "stations", "places"]
FREE = re.compile(r"^(cc0|cc[ -]by|public domain|pd|attribution|no restrictions|copyrighted free use|gfdl|fal)", re.I)
NOT_FREE = re.compile(r"\bnc\b|\bnd\b|non-?commercial|fair use", re.I)
NOT_PHOTO = re.compile(r"map|karte|carte|plan\b|scheme|schema|diagram|logo|icon|flag|coat[ _]of[ _]arms|wappen|seal|emblem|locator|route|network|netz|"
                       r"timetable|fahrplan|signature|stamp|banknote|poster|ticket|sign\b|symbol|pictogram|commons-|wiki|edit-clear|question|ambox|"
                       r"\.svg|\.gif|\.tif", re.I)

def get(params, host):
    q = urllib.parse.urlencode(dict(params, format="json", formatversion=2))
    key = CACHE / (hashlib.md5((host + q).encode()).hexdigest() + ".json")
    if key.exists(): return json.loads(key.read_text(encoding="utf-8"))
    for i in range(6):
        try:
            d = json.load(urllib.request.urlopen(urllib.request.Request("https://" + host + "/w/api.php?" + q, headers=UA), timeout=90))
            key.write_text(json.dumps(d), encoding="utf-8"); time.sleep(0.15)
            return d
        except Exception as e:
            print("  retry", str(e)[:80], flush=True); time.sleep(8 * (i + 1))
    return {}

def clean(s): return re.sub(r"<[^>]+>", "", s or "").strip()

# every record with an article, by wiki
recs = {}   # qid -> (set, cc, host, title, main photo path)
for s in SETS:
    for f in (W / s).glob("*.json"):
        for qid, v in json.loads(f.read_text(encoding="utf-8")).items():
            m = re.match(r"https?://([a-z-]+\.wikipedia\.org)/wiki/(.+)$", v.get("w") or "")
            if m: recs[qid] = (s, f.stem, m.group(1), urllib.parse.unquote(m.group(2)).replace("_", " "), (v.get("img") or {}).get("p", ""))
print(len(recs), "records with an article", flush=True)
by_host = defaultdict(list)
for qid, r in recs.items(): by_host[r[2]].append(qid)

intro, used = {}, defaultdict(list)          # qid -> text; qid -> files in its article
for host, qids in by_host.items():
    title_of = {recs[q][3]: q for q in qids}
    titles = list(title_of)
    for i in range(0, len(titles), 20):
        chunk = titles[i:i + 20]
        d = get({"action": "query", "prop": "extracts", "exintro": 1, "explaintext": 1, "exlimit": 20, "redirects": 1, "titles": "|".join(chunk)}, host)
        q = d.get("query", {}); back = {t: t for t in chunk}
        for r in q.get("normalized", []) + q.get("redirects", []):
            for t, src in list(back.items()):
                if src == r["from"] or t == r["from"]: back[r["to"]] = back.pop(t) if t in back else src
        for p in q.get("pages", []):
            src = back.get(p.get("title"), p.get("title")); qid = title_of.get(src)
            if qid and p.get("extract"):
                x = re.sub(r"\n{2,}", "\n", p["extract"]).strip()
                if len(x) > 2400: x = x[:2400].rsplit(". ", 1)[0] + "."
                intro[qid] = x
        if i % 2000 == 0: print(host, "intros", i, "/", len(titles), flush=True)
    for i in range(0, len(titles), 50):
        chunk = titles[i:i + 50]; cont = {}
        while True:
            d = get(dict({"action": "query", "prop": "images", "imlimit": "max", "redirects": 1, "titles": "|".join(chunk)}, **cont), host)
            q = d.get("query", {}); back = {t: t for t in chunk}
            for r in q.get("normalized", []) + q.get("redirects", []):
                for t, src in list(back.items()):
                    if src == r["from"] or t == r["from"]: back[r["to"]] = back.pop(t) if t in back else src
            for p in q.get("pages", []):
                qid = title_of.get(back.get(p.get("title"), p.get("title")))
                if not qid: continue
                for im in p.get("images", []):
                    fn = im["title"].split(":", 1)[1]
                    if not NOT_PHOTO.search(fn) and re.search(r"\.(jpe?g|png)$", fn, re.I) and fn not in used[qid]: used[qid].append(fn)
            if "continue" not in d: break
            cont = d["continue"]
        if i % 5000 == 0: print(host, "images", i, "/", len(titles), flush=True)

# licenses and sizes, from Commons (files local to a Wikipedia are skipped: they may not be free)
files = sorted({f for fs in used.values() for f in fs})
print(len(files), "files to check", flush=True)
info = {}
for i in range(0, len(files), 50):
    d = get({"action": "query", "prop": "imageinfo", "iiprop": "extmetadata|size|mime", "iiextmetadatafilter": "Artist|LicenseShortName", "titles": "|".join("File:" + f for f in files[i:i + 50])}, "commons.wikimedia.org")
    norm = {r["to"]: r["from"] for r in d.get("query", {}).get("normalized", [])}
    for p in d.get("query", {}).get("pages", []):
        if p.get("missing") or "imageinfo" not in p: continue
        ii = p["imageinfo"][0]; m = ii.get("extmetadata") or {}
        lic = clean((m.get("LicenseShortName") or {}).get("value")); art = clean((m.get("Artist") or {}).get("value"))[:80]
        if ii.get("mime") not in ("image/jpeg", "image/png") or ii.get("width", 0) < 640 or not FREE.search(lic) or NOT_FREE.search(lic): continue
        if ii.get("mime") == "image/png" and ii.get("width", 0) < 1000: continue          # small PNGs are mostly drawings
        name = norm.get(p["title"], p["title"]).split(":", 1)[1]
        info[name] = [name, art or "Unknown", lic]
    if i % 10000 == 0: print("licenses", i, "/", len(files), flush=True)

shards = defaultdict(dict)
for qid, (s, cc, host, title, main) in recs.items():
    mainf = urllib.parse.unquote(main.split("/")[-1]).replace("_", " ") if main else ""
    g = [info[f] for f in used.get(qid, []) if f in info and f.replace("_", " ") != mainf][:10]
    x = intro.get(qid, "")
    if not x and not g: continue
    shards[(s, cc)][qid] = {"x": x, "u": "https://" + host + "/wiki/" + urllib.parse.quote(title.replace(" ", "_")), "g": g}
for (s, cc), d in shards.items():
    (OUT / s).mkdir(parents=True, exist_ok=True)
    (OUT / s / (cc + ".json")).write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print("records:", sum(len(d) for d in shards.values()), "with text:", sum(1 for d in shards.values() for v in d.values() if v["x"]),
      "with a gallery:", sum(1 for d in shards.values() for v in d.values() if len(v["g"]) >= 3), "photos:", sum(len(v["g"]) for d in shards.values() for v in d.values()))
