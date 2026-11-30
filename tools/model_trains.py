"""Stage 2, model trains: the makers and brands of model trains and the modelling scales.
  Makers and brands: every article in Wikipedia's "Model railroad manufacturers" category and its brand sub-categories
  (Bachmann, Hornby, Lionel), each matched to its Wikidata item (CC0) for founding and closing years, country,
  headquarters, parent company and website; the opening of its Wikipedia article (CC BY-SA 4.0, credited); the scales
  that opening names; and its logo from Wikimedia Commons where a freely licensed one exists.
  Scales: every Wikidata item that is a rail transport modelling scale (Q436435), with its ratio (P1752) and the opening
  of its Wikipedia article.
    python tools/model_trains.py   ->  data/model-trains.json, img/models/<slug>-logo.png, img/models/<slug>.webp"""
import html, io, json, re, time, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
UA = {"User-Agent": "OnlyTrainsBuilder/1.0 (public non-commercial rail site; https://github.com/jcali0351/onlytrains)"}
IMG = ROOT / "img/models"; IMG.mkdir(parents=True, exist_ok=True)
def get(url, data=None, raw=False, accept="application/json"):
    for i in range(6):
        try:
            req = urllib.request.Request(url, data=data, headers={**UA, "Accept": accept, **({"Content-Type": "application/x-www-form-urlencoded"} if data else {})})
            r = urllib.request.urlopen(req, timeout=120); return r.read() if raw else json.load(r)
        except Exception as e:
            print("  retry", str(e)[:80], flush=True); time.sleep(8 * (i + 1))
    return None
wp = lambda p: get("https://en.wikipedia.org/w/api.php?" + urllib.parse.urlencode({**p, "format": "json", "formatversion": 2}))
sparql = lambda q: get("https://query.wikidata.org/sparql", data=urllib.parse.urlencode({"query": q}).encode(), accept="application/sparql-results+json")["results"]["bindings"]
slug = lambda s: re.sub(r"[^a-z0-9]+", "-", s.lower().replace("&", " and ")).strip("-")[:70].strip("-")
clean = lambda v: re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", v or ""))).strip()
lab = lambda b, k: b[k]["value"] if k in b and not re.fullmatch(r"Q\d+", b[k]["value"]) else ""

def members(cat):
    out, cont = [], {}
    while True:
        d = wp({"action": "query", "list": "categorymembers", "cmtitle": cat, "cmlimit": 500, **cont})
        out += d["query"]["categorymembers"]
        if "continue" not in d: return out
        cont = d["continue"]
titles, seen_cats = [], set()
for m in members("Category:Model railroad manufacturers"):
    if m["ns"] == 0 and not m["title"].startswith("List of"): titles.append(m["title"])
    if m["ns"] == 14:
        for s in members(m["title"]):
            if s["ns"] == 0 and not s["title"].startswith("List of"): titles.append(s["title"])
titles = list(dict.fromkeys(titles))
print(len(titles), "makers and brands", flush=True)

def leads(ts):
    out = {}
    for i in range(0, len(ts), 20):
        d = wp({"action": "query", "prop": "extracts|pageprops|info", "exintro": 1, "explaintext": 1, "inprop": "url", "ppprop": "wikibase_item", "redirects": 1, "titles": "|".join(ts[i:i + 20])})
        back = {n["to"]: n["from"] for n in d["query"].get("redirects", []) + d["query"].get("normalized", [])}
        for p in d["query"]["pages"]:
            t = back.get(p["title"], p["title"]); t = back.get(t, t)
            out[t] = {"title": p["title"], "extract": (p.get("extract") or "").strip(), "url": p.get("fullurl", ""), "qid": (p.get("pageprops") or {}).get("wikibase_item", "")}
        time.sleep(0.5)
    return out
L = leads(titles)
qids = [v["qid"] for v in L.values() if v["qid"]]
facts = {}
for i in range(0, len(qids), 100):
    for b in sparql("""SELECT ?i ?inc ?end ?countryLabel ?hqLabel ?parentLabel ?web ?logo ?img ?desc WHERE { VALUES ?i { %s }
        OPTIONAL { ?i wdt:P571 ?inc } OPTIONAL { ?i wdt:P576 ?end } OPTIONAL { ?i wdt:P17 ?country } OPTIONAL { ?i wdt:P159 ?hq } OPTIONAL { ?i wdt:P749 ?parent }
        OPTIONAL { ?i wdt:P856 ?web } OPTIONAL { ?i wdt:P154 ?logo } OPTIONAL { ?i wdt:P18 ?img } OPTIONAL { ?i schema:description ?desc FILTER(lang(?desc)='en') }
        SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }""" % " ".join("wd:" + q for q in qids[i:i + 100])):
        f = facts.setdefault(b["i"]["value"].rsplit("/", 1)[1], {"founded": set(), "ended": set(), "country": set(), "hq": set(), "parent": set(), "web": "", "logo": "", "img": "", "desc": ""})
        if "inc" in b: f["founded"].add(b["inc"]["value"][:4].lstrip("0"))
        if "end" in b: f["ended"].add(b["end"]["value"][:4].lstrip("0"))
        for k, kk in (("countryLabel", "country"), ("hqLabel", "hq"), ("parentLabel", "parent")):
            if lab(b, k): f[kk].add(lab(b, k))
        if "web" in b and b["web"]["value"].startswith("http"): f["web"] = b["web"]["value"]
        if "logo" in b: f["logo"] = urllib.parse.unquote(b["logo"]["value"].rsplit("/", 1)[1]).replace("_", " ")
        if "img" in b: f["img"] = urllib.parse.unquote(b["img"]["value"].rsplit("/", 1)[1]).replace("_", " ")
        if "desc" in b: f["desc"] = b["desc"]["value"]

FREE = re.compile(r"^(cc0|public domain|pd\b|pd-|cc by(-sa)? [1-4]\.\d|cc by(-sa)? 2\.5|attribution$)", re.I)
NOT_FREE = re.compile(r"\b(nc|nd)\b|non-?commercial|no ?deriv|fair use", re.I)
def commons(fname, out_path, size, fmt):
    if not fname: return None
    d = get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({"action": "query", "prop": "imageinfo", "iiprop": "extmetadata|url", "iiurlwidth": size,
        "iiextmetadatafilter": "Artist|LicenseShortName|LicenseUrl", "titles": "File:" + fname, "format": "json", "formatversion": 2}))
    p = ((d or {}).get("query", {}).get("pages") or [{}])[0]
    if not p.get("imageinfo"): return None
    ii = p["imageinfo"][0]; m = ii.get("extmetadata") or {}
    if not isinstance(m, dict): m = {}
    lic = clean(m.get("LicenseShortName", {}).get("value"))
    if not FREE.search(lic) or NOT_FREE.search(lic): return None
    data = get(ii.get("thumburl") or ii["url"], raw=True)
    if not data: return None
    im = Image.open(io.BytesIO(data)); im = im.convert("RGBA" if fmt == "PNG" else "RGB"); im.thumbnail((size, size))
    im.save(out_path, fmt, **({"optimize": True} if fmt == "PNG" else {"quality": 80, "method": 6}))
    return {"file": str(out_path.relative_to(ROOT)).replace("\\", "/"), "page": ii.get("descriptionurl", ""), "artist": clean(m.get("Artist", {}).get("value"))[:160],
            "license": lic, "license_url": m.get("LicenseUrl", {}).get("value", "")}

SCALES = ["Z", "N", "TT", "HO", "H0", "OO", "S", "O", "G", "T", "1", "Large"]
def scales_in(text):
    found = []
    for s in SCALES:
        pat = {"1": r"\b(Gauge 1|1 gauge|No\. 1 gauge)\b", "Large": r"\blarge scale\b", "O": r"\bO (scale|gauge)\b"}.get(s, r"\b" + re.escape(s) + r"[- ]?(scale|gauge)s?\b")
        if re.search(pat, text, re.I if s in ("1", "Large") else 0): found.append({"H0": "HO"}.get(s, s))
    return list(dict.fromkeys(found))

makers = []
for t in titles:
    l = L.get(t, {}); f = facts.get(l.get("qid", ""), {})
    s = slug(l.get("title", t))
    first = re.split(r"(?<=[.!?])\s+(?=[A-Z])", l.get("extract", ""))[:3]
    rec = {"name": l.get("title", t), "slug": s, "qid": l.get("qid", ""), "article": l.get("url", ""), "lead": " ".join(first),
           "desc": f.get("desc", ""), "founded": min(f.get("founded") or [""]), "ended": max(f.get("ended") or [""]),
           "country": ", ".join(sorted(f.get("country", []))), "hq": ", ".join(sorted(f.get("hq", []))[:2]), "parent": ", ".join(sorted(f.get("parent", []))[:2]),
           "website": f.get("web", ""), "scales": scales_in(l.get("extract", ""))}
    rec["logo"] = commons(f.get("logo"), IMG / f"{s}-logo.png", 600, "PNG") if f.get("logo") else None
    rec["picture"] = commons(f.get("img"), IMG / f"{s}.webp", 1200, "WEBP") if f.get("img") else None
    makers.append(rec); time.sleep(0.3)
print(len(makers), "makers;", sum(1 for m in makers if m["logo"]), "logos;", sum(1 for m in makers if m["picture"]), "pictures", flush=True)

rows = sparql("""SELECT ?s ?sLabel ?ratio ?article ?img WHERE { ?s wdt:P31/wdt:P279* wd:Q436435 .
  OPTIONAL { ?s wdt:P1752 ?ratio } OPTIONAL { ?article schema:about ?s ; schema:isPartOf <https://en.wikipedia.org/> . } OPTIONAL { ?s wdt:P18 ?img }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }""")
S = {}
for b in rows:
    q = b["s"]["value"].rsplit("/", 1)[1]; name = b["sLabel"]["value"]
    if re.fullmatch(r"Q\d+", name) or q == "Q436435": continue
    x = S.setdefault(q, {"name": name, "qid": q, "ratios": set(), "article": "", "img": ""})
    if "ratio" in b: x["ratios"].add(b["ratio"]["value"])
    if "article" in b: x["article"] = b["article"]["value"]
    if "img" in b: x["img"] = urllib.parse.unquote(b["img"]["value"].rsplit("/", 1)[1]).replace("_", " ")
arts = {urllib.parse.unquote(x["article"].rsplit("/wiki/", 1)[1]).replace("_", " "): q for q, x in S.items() if x["article"]}
SL = leads(list(arts))
def ratio(v):
    try: n = float(v); return "1:" + (str(int(round(1 / n))) if n < 1 else str(n))
    except ValueError: return v
scales = []
for q, x in S.items():
    t = next((k for k, v in arts.items() if v == q), ""); l = SL.get(t, {})
    s = slug(x["name"])
    scales.append({"name": x["name"], "slug": s, "qid": q, "ratio": ", ".join(sorted(ratio(r) for r in x["ratios"])), "article": l.get("url", x["article"]),
                   "lead": " ".join(re.split(r"(?<=[.!?])\s+(?=[A-Z])", l.get("extract", ""))[:3]),
                   "picture": commons(x["img"], IMG / f"scale-{s}.webp", 1200, "WEBP") if x["img"] else None})
print(len(scales), "scales")
(ROOT / "data/model-trains.json").write_text(json.dumps({"makers": makers, "scales": sorted(scales, key=lambda s: s["name"]), "fetched": time.strftime("%Y-%m-%d")}, ensure_ascii=False, indent=1), encoding="utf-8")
