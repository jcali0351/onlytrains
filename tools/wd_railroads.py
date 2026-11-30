"""The railroads of the United States, past and present, from Wikidata (CC0): every railway company with the United
States as its country, its dates, headquarters, reporting marks, gauge, predecessors and successors, owner and
website, the lead of its English Wikipedia article (CC BY-SA 4.0, credited), and from Wikimedia Commons its logo and
one photograph of one of its trains. Every file's license is read from Commons and only free ones are kept (public
domain, CC0, CC BY, CC BY-SA); a train photo is accepted only when its file name or description names a train or a
locomotive, so maps, stations and bridges are never shown as "a train".
    python tools/wd_railroads.py   ->  data/railroads.json, img/railroads/<slug>-logo.png, img/railroads/<slug>-train.webp"""
import html, io, json, re, time, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
UA = {"User-Agent": "OnlyTrainsBuilder/1.0 (public non-commercial rail site; https://github.com/jcali0351/onlytrains)"}
IMG = ROOT / "img/railroads"; IMG.mkdir(parents=True, exist_ok=True)
OUT = ROOT / "data/railroads.json"

def get(url, data=None, raw=False, accept="application/json"):
    for i in range(6):
        try:
            req = urllib.request.Request(url, data=data, headers={**UA, "Accept": accept, **({"Content-Type": "application/x-www-form-urlencoded"} if data else {})})
            r = urllib.request.urlopen(req, timeout=120)
            return r.read() if raw else json.load(r)
        except Exception as e:
            print("  retry", str(e)[:80], flush=True); time.sleep(10 * (i + 1))
    return None
def sparql(q):
    return get("https://query.wikidata.org/sparql", data=urllib.parse.urlencode({"query": q}).encode(), accept="application/sparql-results+json")["results"]["bindings"]
qid = lambda v: v.rsplit("/", 1)[1]
def slug(s): return re.sub(r"[^a-z0-9]+", "-", s.lower().replace("&", " and ")).strip("-")[:70].strip("-")
def clean(v): return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", v or ""))).strip()

# ---------------------------------------------------------------- facts
rows = sparql("""SELECT ?r ?rLabel ?desc ?article ?inc ?end ?hqLabel ?mark ?gaugeLabel ?prevLabel ?nextLabel ?ownLabel ?web ?logo ?img ?cat WHERE {
  ?r wdt:P31/wdt:P279* wd:Q249556 ; wdt:P17 wd:Q30 .
  OPTIONAL { ?article schema:about ?r ; schema:isPartOf <https://en.wikipedia.org/> . }
  OPTIONAL { ?r schema:description ?desc FILTER(lang(?desc) = "en") }
  OPTIONAL { ?r wdt:P571 ?inc } OPTIONAL { ?r wdt:P576 ?end } OPTIONAL { ?r wdt:P159 ?hq } OPTIONAL { ?r wdt:P1471 ?mark }
  OPTIONAL { ?r wdt:P1064 ?gauge } OPTIONAL { ?r wdt:P1365 ?prev } OPTIONAL { ?r wdt:P1366 ?next } OPTIONAL { ?r wdt:P127 ?own }
  OPTIONAL { ?r wdt:P856 ?web } OPTIONAL { ?r wdt:P154 ?logo } OPTIONAL { ?r wdt:P18 ?img } OPTIONAL { ?r wdt:P373 ?cat }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }""")
R = {}
for b in rows:
    q = qid(b["r"]["value"]); name = b["rLabel"]["value"]
    if re.fullmatch(r"Q\d+", name): continue
    r = R.setdefault(q, {"qid": q, "name": name, "desc": "", "article": "", "founded": set(), "ended": set(), "hq": set(), "marks": set(), "gauge": set(),
                         "predecessors": set(), "successors": set(), "owner": set(), "website": "", "logo_files": set(), "images": set(), "category": ""})
    v = lambda k: b[k]["value"] if k in b else ""
    if v("desc"): r["desc"] = v("desc")
    if v("article"): r["article"] = v("article")
    if v("inc"): r["founded"].add(v("inc")[:4].lstrip("0") or "")
    if v("end"): r["ended"].add(v("end")[:4].lstrip("0") or "")
    for k, f in (("hqLabel", "hq"), ("mark", "marks"), ("gaugeLabel", "gauge"), ("prevLabel", "predecessors"), ("nextLabel", "successors"), ("ownLabel", "owner")):
        if v(k) and not re.fullmatch(r"Q\d+", v(k)): r[f].add(v(k))
    if v("web").startswith("http"): r["website"] = v("web")
    if v("logo"): r["logo_files"].add(urllib.parse.unquote(v("logo").rsplit("/", 1)[1]).replace("_", " "))
    if v("img"): r["images"].add(urllib.parse.unquote(v("img").rsplit("/", 1)[1]).replace("_", " "))
    if v("cat"): r["category"] = v("cat")
print(len(R), "railroads", flush=True)

# ---------------------------------------------------------------- Wikipedia leads (CC BY-SA 4.0)
titles = {urllib.parse.unquote(r["article"].rsplit("/wiki/", 1)[1]).replace("_", " "): q for q, r in R.items() if r["article"]}
names = list(titles); lead = {}
for i in range(0, len(names), 20):
    d = get("https://en.wikipedia.org/w/api.php?" + urllib.parse.urlencode({"action": "query", "prop": "extracts", "exintro": 1, "explaintext": 1, "exsentences": 3,
                                                                            "redirects": 1, "titles": "|".join(names[i:i + 20]), "format": "json", "formatversion": 2}))
    if not d: continue
    back = {n["to"]: n["from"] for n in d["query"].get("redirects", []) + d["query"].get("normalized", [])}
    for p in d["query"]["pages"]:
        t = back.get(p["title"], p["title"]); t = back.get(t, t)
        if t in titles and p.get("extract"): lead[titles[t]] = p["extract"].strip()
    time.sleep(0.5)
print(len(lead), "Wikipedia leads", flush=True)

# ---------------------------------------------------------------- Commons: logos and a train photo
FREE = re.compile(r"^(cc0|public domain|pd\b|pd-|cc by(-sa)? [1-4]\.\d|cc by(-sa)? 2\.5|attribution$)", re.I)
NOT_FREE = re.compile(r"\b(nc|nd)\b|non-?commercial|no ?deriv|fair use", re.I)
LOGO = re.compile(r"logo|herald|emblem|insignia|seal\b", re.I)
TRAIN = re.compile(r"\b(locomotive|loco|train|engine|steam|diesel|emd|alco|baldwin|gp\d|sd\d|f7|f3|e8|dash|es44|ac4400|consist|freight|passenger|railcar|motorcar|doodlebug|caboose|no\.\s?\d|#\s?\d)", re.I)
NOT_TRAIN = re.compile(r"map|route|timetable|station|depot|bridge|tunnel|building|office|logo|herald|stock certificate|bond|ticket|pass\b|diagram|drawing|sign\b|stamp|share", re.I)
def commons_info(files):
    out = {}
    files = list(files)
    for i in range(0, len(files), 40):
        d = get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({"action": "query", "prop": "imageinfo", "iiprop": "extmetadata|url|size|mime", "iiurlwidth": 1200,
            "iiextmetadatafilter": "Artist|LicenseShortName|LicenseUrl|ImageDescription", "titles": "|".join("File:" + f for f in files[i:i + 40]), "format": "json", "formatversion": 2, "redirects": 1}))
        for p in (d or {}).get("query", {}).get("pages", []):
            if not p.get("imageinfo"): continue
            ii = p["imageinfo"][0]; m = ii.get("extmetadata") or {}
            if not isinstance(m, dict): m = {}
            out[p["title"][5:]] = {"artist": clean(m.get("Artist", {}).get("value"))[:160], "license": clean(m.get("LicenseShortName", {}).get("value")),
                                   "license_url": m.get("LicenseUrl", {}).get("value", ""), "desc": clean(m.get("ImageDescription", {}).get("value"))[:300],
                                   "w": ii.get("width", 0), "h": ii.get("height", 0), "mime": ii.get("mime", ""), "thumb": ii.get("thumburl") or ii.get("url"), "page": ii.get("descriptionurl", "")}
        time.sleep(0.5)
    return out
def free(m): return FREE.search(m["license"] or "") and not NOT_FREE.search(m["license"] or "")
def cat_files(cat, depth=1):
    files, cats = [], []
    d = get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({"action": "query", "list": "categorymembers", "cmtitle": "Category:" + cat, "cmlimit": 200, "format": "json"}))
    for m in (d or {}).get("query", {}).get("categorymembers", []):
        if m["ns"] == 6: files.append(m["title"][5:])
        elif m["ns"] == 14: cats.append(m["title"][9:])
    if depth:
        for c in cats:
            if re.search(r"locomotive|logo|herald|train|rolling stock|diesel|steam", c, re.I): files += cat_files(c, 0)[:80]
    return files

prev = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {}
done = {r["qid"]: r for r in prev.get("railroads", [])}
out = []
for n, (q, r) in enumerate(sorted(R.items(), key=lambda x: x[1]["name"]), 1):
    s = slug(r["name"])
    rec = {"qid": q, "slug": s, "name": r["name"], "desc": r["desc"], "article": r["article"], "lead": lead.get(q, ""),
           "founded": min(r["founded"]) if r["founded"] else "", "ended": max(r["ended"]) if r["ended"] else "",
           "hq": ", ".join(sorted(r["hq"])[:2]), "marks": ", ".join(sorted(r["marks"])), "gauge": ", ".join(sorted(r["gauge"])[:2]),
           "predecessors": sorted(r["predecessors"])[:12], "successors": sorted(r["successors"])[:6], "owner": ", ".join(sorted(r["owner"])[:3]), "website": r["website"]}
    if q in done and "logo" in done[q] and "train" in done[q]:
        rec["logo"], rec["train"] = done[q]["logo"], done[q]["train"]; out.append(rec); continue
    cand = cat_files(r["category"]) if r["category"] else []
    logos = list(r["logo_files"]) + [f for f in cand if LOGO.search(f)][:15]
    trains = [f for f in r["images"] if TRAIN.search(f) and not NOT_TRAIN.search(f)] + [f for f in cand if TRAIN.search(f) and not NOT_TRAIN.search(f)][:40]
    info = commons_info(set(logos + trains + list(r["images"])))
    rec["logo"] = rec["train"] = None
    for f in logos:
        m = info.get(f)
        if m and free(m):
            data = get(m["thumb"], raw=True)
            if data:
                im = Image.open(io.BytesIO(data)).convert("RGBA"); im.thumbnail((600, 600)); im.save(IMG / f"{s}-logo.png", optimize=True)
                rec["logo"] = {"file": f"img/railroads/{s}-logo.png", "page": m["page"], "artist": m["artist"], "license": m["license"], "license_url": m["license_url"]}
                break
    # a train photo: the item's own picture if it shows a train (by its description), else the biggest named train photo
    pool = [f for f in r["images"] if f in info and (TRAIN.search(f) or TRAIN.search(info[f]["desc"])) and not NOT_TRAIN.search(f)]
    pool += sorted((f for f in trains if f in info and f not in pool), key=lambda f: -info[f]["w"])
    for f in pool:
        m = info.get(f)
        if not m or not free(m) or m["mime"] not in ("image/jpeg", "image/png", "image/webp") or m["w"] < 800 or not m["artist"]: continue
        data = get(m["thumb"], raw=True)
        if not data: continue
        im = Image.open(io.BytesIO(data)).convert("RGB"); im.thumbnail((1200, 1200)); im.save(IMG / f"{s}-train.webp", "WEBP", quality=78, method=6)
        rec["train"] = {"file": f"img/railroads/{s}-train.webp", "page": m["page"], "artist": m["artist"], "license": m["license"], "license_url": m["license_url"], "desc": m["desc"]}
        break
    out.append(rec)
    if n % 50 == 0:
        OUT.write_text(json.dumps({"railroads": out}, ensure_ascii=False, indent=1), encoding="utf-8")
        print(n, "of", len(R), "-", sum(1 for x in out if x.get("logo")), "logos,", sum(1 for x in out if x.get("train")), "train photos", flush=True)
OUT.write_text(json.dumps({"railroads": out, "fetched": time.strftime("%Y-%m-%d")}, ensure_ascii=False, indent=1), encoding="utf-8")
print(len(out), "railroads;", sum(1 for x in out if x.get("logo")), "logos;", sum(1 for x in out if x.get("train")), "train photos")
