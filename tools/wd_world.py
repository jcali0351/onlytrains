"""The World Trains Database: every railway thing Wikidata (CC0) knows about, in every country.
    python tools/wd_world.py            ->  data/world/meta.json, data/world/<set>.json, data/world/<set>/<CC>.json

Sets
  stock     rolling stock classes: locomotive, multiple unit, railcar, high-speed and coach classes
  locos     individual locomotives and trains (preserved engines, named units)
  services  named train services (the Orient Express, the Shinkansen Nozomi, the Indian Pacific...)
  railways  railway companies, past and present
  stations  railway stations with passenger figures (the busy ones)
  places    heritage railways and railway museums

Facts come only from Wikidata statements. Pictures are Wikimedia Commons files (all freely licensed); each one's author
and license are read from Commons and kept so the page can credit them, and pages show them from upload.wikimedia.org.
Descriptions are Wikidata's short descriptions (CC0); each record links to its Wikipedia article when there is one.
<set>.json is the list the explorer searches: [qid, name, countries "US|CA", type index, year, picture path or ""].
<set>/<CC>.json holds the details for the records whose first country is CC ("ZZ" = no country on Wikidata)."""
import hashlib, json, re, sys, time, urllib.parse, urllib.request
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data/world"
UA = {"User-Agent": "OnlyTrainsBuilder/1.0 (https://onlytrains.tenshisystems.com)"}
LANGS = ["en", "mul", "en-gb", "en-us", "de", "fr", "es", "it", "nl", "pt", "sv", "pl", "cs", "ru", "uk", "ja", "zh", "ko"]
CACHE = ROOT / "data/world/.cache"; CACHE.mkdir(parents=True, exist_ok=True)

def get(url, data=None, accept="application/json"):
    for i in range(7):
        try:
            h = {**UA, "Accept": accept, **({"Content-Type": "application/x-www-form-urlencoded"} if data else {})}
            return json.load(urllib.request.urlopen(urllib.request.Request(url, data=data, headers=h), timeout=120))
        except Exception as e:
            print("  retry", str(e)[:90], flush=True); time.sleep(10 * (i + 1))
    raise SystemExit("gave up on " + url[:120])
def sparql(q):
    key = CACHE / (hashlib.md5(q.encode()).hexdigest() + ".json")
    if key.exists(): return json.loads(key.read_text(encoding="utf-8"))
    rows = get("https://query.wikidata.org/sparql", data=urllib.parse.urlencode({"query": q}).encode(), accept="application/sparql-results+json")["results"]["bindings"]
    key.write_text(json.dumps(rows), encoding="utf-8"); time.sleep(0.8)
    return rows
qid = lambda v: v.rsplit("/", 1)[1]
isq = lambda v: v.startswith("http://www.wikidata.org/entity/Q")

SETS = {
    "stock": "?i wdt:P31/wdt:P279* wd:Q811704 .",
    "locos": "?i wdt:P31 ?t . ?t wdt:P279* wd:Q93301 .",
    "services": "?i wdt:P31/wdt:P279* wd:Q15141321 .",
    "railways": "?i wdt:P31/wdt:P279* wd:Q249556 .",
    "stations": "?i wdt:P31/wdt:P279* wd:Q55488 ; wdt:P1373 ?pax .",
    "places": "{ ?i wdt:P31/wdt:P279* wd:Q420962 } UNION { ?i wdt:P31/wdt:P279* wd:Q18704634 }",
}
PROPS = {  # wikidata property -> our key
    "P31": "is", "P279": "sub", "P17": "country", "P495": "origin", "P176": "builder", "P137": "operator", "P127": "owner",
    "P729": "service", "P730": "retired", "P571": "founded", "P576": "ended", "P1619": "opened", "P3999": "closed",
    "P1064": "gauge", "P2275": "wheels", "P1427": "from", "P1444": "to", "P131": "in", "P276": "at", "P159": "hq",
    "P1471": "marks", "P856": "web", "P18": "img", "P154": "logo", "P625": "coord", "P1365": "before", "P1366": "after",
    "P1103": "platforms", "P296": "code", "P1092": "built", "P2067": "mass", "P2043": "length",
}
QTY = {"P2052": "speed", "P2109": "power", "P1373": "pax", "P2043": "length", "P1092": "built", "P1103": "platforms"}

def ids_for(s):
    return sorted({qid(b["i"]["value"]) for b in sparql(f"SELECT DISTINCT ?i WHERE {{ {SETS[s]} }}")})

def facts(ids):
    rec = {q: defaultdict(list) for q in ids}
    for i in range(0, len(ids), 250):
        V = " ".join("wd:" + x for x in ids[i:i + 250])
        P = " ".join("wdt:" + p for p in PROPS)
        for b in sparql(f"SELECT ?i ?p ?v WHERE {{ VALUES ?i {{ {V} }} VALUES ?p {{ {P} }} ?i ?p ?v . }}"):
            k = PROPS[qid(b["p"]["value"])]; v = b["v"]["value"]
            if v not in rec[qid(b["i"]["value"])][k]: rec[qid(b["i"]["value"])][k].append(v)
        U = " UNION ".join(f'{{ ?i p:{p}/psn:{p}/wikibase:quantityAmount ?a BIND("{p}" AS ?p) }}' if p in ("P2052", "P2109", "P2043") else
                           f'{{ ?i wdt:{p} ?a BIND("{p}" AS ?p) }}' for p in QTY)
        for b in sparql(f"SELECT ?i ?p ?a WHERE {{ VALUES ?i {{ {V} }} {U} }}"):
            try: a = float(b["a"]["value"])
            except ValueError: continue
            r = rec[qid(b["i"]["value"])]; k = "q_" + QTY[b["p"]["value"]]
            r[k] = [max(r[k][0], a)] if r.get(k) else [a]
        print(f"  facts {min(i + 250, len(ids))}/{len(ids)}", flush=True)
    return rec

def labels(ids, want_desc=False):
    lab, desc = {}, {}
    ids = sorted(set(ids))
    for i in range(0, len(ids), 300):
        V = " ".join("wd:" + x for x in ids[i:i + 300]); L = ", ".join(f'"{l}"' for l in LANGS)
        for b in sparql(f"SELECT ?i ?l WHERE {{ VALUES ?i {{ {V} }} ?i rdfs:label ?l FILTER(LANG(?l) IN ({L})) }}"):
            q, l = qid(b["i"]["value"]), b["l"]
            rank = LANGS.index(l["xml:lang"])
            if q not in lab or rank < lab[q][0]: lab[q] = (rank, l["value"])
        if want_desc:
            for b in sparql(f'SELECT ?i ?d WHERE {{ VALUES ?i {{ {V} }} ?i schema:description ?d FILTER(LANG(?d) = "en") }}'):
                desc[qid(b["i"]["value"])] = b["d"]["value"]
        print(f"  labels {min(i + 300, len(ids))}/{len(ids)}", flush=True)
    return {q: v[1] for q, v in lab.items()}, desc

def wiki(ids):
    out = {}
    for i in range(0, len(ids), 300):
        V = " ".join("wd:" + x for x in ids[i:i + 300])
        for b in sparql(f"SELECT ?i ?a WHERE {{ VALUES ?i {{ {V} }} ?a schema:about ?i ; schema:isPartOf <https://en.wikipedia.org/> . }}"):
            out[qid(b["i"]["value"])] = b["a"]["value"]
    return out

def countries(ids):
    out = {}
    V = " ".join("wd:" + x for x in ids)
    for b in sparql(f'SELECT ?c ?iso ?l WHERE {{ VALUES ?c {{ {V} }} OPTIONAL {{ ?c wdt:P297 ?iso }} OPTIONAL {{ ?c rdfs:label ?l FILTER(LANG(?l) = "en") }} }}'):
        q = qid(b["c"]["value"]); iso = b.get("iso", {}).get("value", "")
        if q not in out or (iso and not out[q][0]): out[q] = (iso, b.get("l", {}).get("value", q))
    return out

def commons(files):
    """author and license of each Commons file"""
    out = {}; files = sorted(set(files))
    ck = CACHE / "commons.json"
    if ck.exists(): out = json.loads(ck.read_text(encoding="utf-8"))
    todo = [f for f in files if f not in out]
    clean = lambda v: re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", v or "")).replace("&amp;", "&").replace("&#039;", "'").replace("&quot;", '"').strip()
    for i in range(0, len(todo), 50):
        d = get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({"action": "query", "prop": "imageinfo", "iiprop": "extmetadata",
            "iiextmetadatafilter": "Artist|LicenseShortName", "titles": "|".join("File:" + f for f in todo[i:i + 50]), "format": "json", "formatversion": 2}))
        back = {n["to"]: n["from"] for n in d.get("query", {}).get("normalized", [])}
        for p in d.get("query", {}).get("pages", []):
            m = ((p.get("imageinfo") or [{}])[0].get("extmetadata")) or {}
            name = back.get(p["title"], p["title"])[5:]
            out[name] = [clean(m.get("Artist", {}).get("value"))[:100], clean(m.get("LicenseShortName", {}).get("value"))[:40]]
        if i % 1000 == 0:
            ck.write_text(json.dumps(out), encoding="utf-8"); print(f"  commons {i + 50}/{len(todo)}", flush=True)
        time.sleep(0.3)
    ck.write_text(json.dumps(out), encoding="utf-8")
    return out

def file_of(url): return urllib.parse.unquote(url.rsplit("/", 1)[1]).replace("_", " ")
def thumbpath(f):
    """'a/ab/File_name.jpg' so the page can ask Commons for any width"""
    n = f.replace(" ", "_"); h = hashlib.md5(n.encode()).hexdigest()
    return f"{h[0]}/{h[:2]}/{n}"
def year(vals):
    ys = [int(v[:5].lstrip("+")[:4]) for v in (vals or []) if re.match(r"^[+-]?\d{4}", v)]
    return min(ys) if ys else None
FREE = re.compile(r"^(cc0|public domain|pd\b|pd-|cc[ -]by(-sa)?([ -][0-9.]+)?|attribution|fal|free art|gfdl|no restrictions)", re.I)
NOT_FREE = re.compile(r"\b(nc|nd)\b|non-?commercial|no ?deriv|fair use", re.I)

def main(only=None):
    sets = {s: ids_for(s) for s in SETS if not only or s in only}
    for s, v in sets.items(): print(s, len(v), "records", flush=True)
    seen, rec = set(), {}
    for s in sets:  # a thing in two sets stays in the first (stock before locos, services before railways)
        sets[s] = [q for q in sets[s] if q not in seen]; seen.update(sets[s])
        print("facts for", s, flush=True); rec.update(facts(sets[s]))
    allids = [q for s in sets for q in sets[s]]
    lab, desc = labels(allids, want_desc=True)
    refs = {qid(v) for r in rec.values() for k, vs in r.items() if not k.startswith("q_") for v in vs if isq(v)}
    rlab, _ = labels(refs - set(lab))
    lab.update(rlab)
    # the country of each linked operator, owner, place and builder: many records have no country of their own on
    # Wikidata, only an operator or a location that has one
    near = sorted({qid(v) for r in rec.values() for k in ("operator", "owner", "in", "at", "hq", "builder") for v in r.get(k, []) if isq(v)})
    refc = defaultdict(list)
    for i in range(0, len(near), 300):
        V = " ".join("wd:" + x for x in near[i:i + 300])
        for b in sparql(f"SELECT ?r ?c WHERE {{ VALUES ?r {{ {V} }} ?r wdt:P17 ?c . }}"):
            refc[qid(b["r"]["value"])].append(b["c"]["value"])
    print("  countries of linked items:", len(refc), flush=True)
    cs = countries(sorted({qid(v) for r in rec.values() for k in ("country", "origin") for v in r.get(k, []) if isq(v)} |
                          {qid(v) for vs in refc.values() for v in vs}))
    wk = wiki(allids)
    files = [file_of(v) for r in rec.values() for v in r.get("img", [])[:1] + r.get("logo", [])[:1]]
    cm = commons(files)
    usrr = {}
    p = ROOT / "data/railroads.json"
    if p.exists():
        for r in json.loads(p.read_text(encoding="utf-8"))["railroads"]: usrr[r.get("qid")] = r.get("slug")

    L = lambda vs: [lab[qid(v)] for v in (vs or []) if isq(v) and qid(v) in lab]
    def pic(vs):
        for v in vs:
            f = file_of(v)
            if not re.search(r"\.(jpe?g|png|webp|gif|svg)$", f, re.I): continue
            a, lic = cm.get(f, ["", ""])
            if lic and (not FREE.search(lic) or NOT_FREE.search(lic)): continue
            return {"p": thumbpath(f), "a": a, "l": lic}
        return None
    meta = {"built": time.strftime("%Y-%m-%d"), "sets": {}, "countries": {}, "types": {}}
    counts = defaultdict(lambda: defaultdict(int))
    for s, ids in sets.items():
        types, rows, shards = [], [], defaultdict(dict)
        for q in ids:
            r = rec[q]; name = lab.get(q)
            if not name or re.fullmatch(r"Q\d+", name): continue
            # its own country; else where its operators and owners are; else where it is; else where it was made
            cc = []
            def take(vs):
                out = []
                for v in vs:
                    if isq(v) and qid(v) in cs:
                        c = cs[qid(v)][0]
                        if c and c not in out: out.append(c)
                return out
            via = lambda keys: [c for k in keys for v in r.get(k, []) if isq(v) for c in refc.get(qid(v), [])]
            cc = take(r.get("country", [])) or take(via(("operator", "owner")))[:3] or take(via(("in", "at", "hq")))[:2] or take(r.get("origin", [])) or take(via(("builder",)))[:1]
            cc = cc or ["ZZ"]
            t = (L(r.get("sub")) if s == "stock" else []) or L(r.get("is")) or [""]
            t = t[0][:1].upper() + t[0][1:]
            if s == "places": t = "Railway museum" if any("museum" in x.lower() for x in L(r.get("is"))) else "Heritage railway"
            if t not in types: types.append(t)
            y = year(r.get("service", []) + r.get("founded", []) + r.get("opened", []))
            img = pic(r.get("img", [])); logo = pic(r.get("logo", []))
            rows.append([q, name, "|".join(cc), types.index(t), y, (img or logo or {}).get("p", "")])
            for c in cc: counts[c][s] += 1
            f = {}
            def put(k, v):
                if v not in (None, "", []): f[k] = v
            put("Type", t); put("Built by", ", ".join(L(r.get("builder"))[:4])); put("Operated by", ", ".join(L(r.get("operator"))[:5]))
            put("Owner", ", ".join(L(r.get("owner"))[:3]))
            put("In service from", year(r.get("service"))); put("Retired", year(r.get("retired")))
            put("Founded", year(r.get("founded")) if s in ("railways", "places") else None); put("Ended", year(r.get("ended")))
            put("Opened", year(r.get("opened"))); put("Closed", year(r.get("closed")))
            put("Built (first)", year(r.get("founded")) if s == "locos" else None)
            put("Runs from", ", ".join(L(r.get("from"))[:2])); put("Runs to", ", ".join(L(r.get("to"))[:2]))
            put("Track gauge", ", ".join(L(r.get("gauge"))[:3])); put("Wheel arrangement", ", ".join(L(r.get("wheels"))[:2]))
            put("Location", ", ".join(L(r.get("in") or r.get("at"))[:2])); put("Headquarters", ", ".join(L(r.get("hq"))[:2]))
            put("Reporting marks", ", ".join(v for v in r.get("marks", []) if not isq(v))[:40])
            put("Station code", ", ".join(v for v in r.get("code", []) if not isq(v))[:30])
            put("Predecessors", ", ".join(L(r.get("before"))[:6])); put("Successors", ", ".join(L(r.get("after"))[:6]))
            if r.get("q_speed"): put("Top speed", f'{round(r["q_speed"][0] * 3.6):,} km/h ({round(r["q_speed"][0] * 2.23694):,} mph)')
            if r.get("q_power"): put("Power", f'{round(r["q_power"][0] / 1000):,} kW ({round(r["q_power"][0] / 745.7):,} hp)')
            if r.get("q_built"): put("Number built", f'{int(r["q_built"][0]):,}')
            if r.get("q_pax"): put("Passengers a year", f'{int(r["q_pax"][0]):,} (highest figure on Wikidata)')
            if r.get("q_platforms"): put("Platforms", int(r["q_platforms"][0]))
            if r.get("q_length") and s == "places": put("Length", f'{r["q_length"][0] / 1000:,.1f} km ({r["q_length"][0] / 1609.344:,.1f} mi)')
            d = {"f": f}
            if desc.get(q): d["d"] = desc[q]
            if img: d["img"] = img
            if logo and logo != img: d["logo"] = logo
            if wk.get(q): d["w"] = wk[q]
            web = next((v for v in r.get("web", []) if v.startswith("https://")), "")
            if web: d["web"] = web
            m = re.match(r"Point\(([-\d.]+) ([-\d.]+)\)", (r.get("coord") or [""])[0])
            if m: d["ll"] = [round(float(m.group(2)), 4), round(float(m.group(1)), 4)]
            if usrr.get(q): d["page"] = "railroads-" + usrr[q] + ".html"
            shards[cc[0]][q] = d
        rows.sort(key=lambda x: x[1].lower())
        (OUT / s).mkdir(parents=True, exist_ok=True)
        for old in (OUT / s).glob("*.json"): old.unlink()
        for c, v in shards.items(): (OUT / s / f"{c}.json").write_text(json.dumps(v, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        (OUT / f"{s}.json").write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        meta["sets"][s] = len(rows); meta["types"][s] = types
        print(s, len(rows), "written,", sum(1 for x in rows if x[5]), "with a picture", flush=True)
    names = {iso: n for iso, n in cs.values() if iso}
    meta["countries"] = {c: [names.get(c, "Unknown country" if c == "ZZ" else c), dict(v)] for c, v in sorted(counts.items())}
    (OUT / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("done:", meta["sets"], len(meta["countries"]), "countries")

if __name__ == "__main__":
    main(sys.argv[1:] or None)
