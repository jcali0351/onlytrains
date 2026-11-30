"""After tools/wd_world.py: the parts of the World Trains Database that the rest of the site uses.
    python tools/world_extras.py
  data/world/places-map.json  stations, heritage railways and museums with coordinates, for the live map's Places layer:
                              [kind, name, lat, lon, link, country]
  data/world/names.json       every record's name for the site search: [name, set index, qid, first country]
  data/world/famous.json      the best-known records (most Wikipedia language editions), with the first lines of their
                              English Wikipedia article (CC BY-SA 4.0, credited), for pages of their own (tools/cms_world.js):
                              {"trains": [...], "railways": [...], "stations": [...]}, at most 2,000 each
  data/world/countries.json   per country: name, counts per set, and its best-known records per set, for country pages
"""
import json, re, sys, time, unicodedata, urllib.parse
from collections import defaultdict
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import wd_world as W

def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower().replace("&", " and ")
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")

SETS = ["stock", "locos", "services", "railways", "stations", "places"]
meta = json.loads((W.OUT / "meta.json").read_text(encoding="utf-8"))
rows, shard = {}, {}
for s in SETS:
    for r in json.loads((W.OUT / f"{s}.json").read_text(encoding="utf-8")): rows[r[0]] = (s, r)
    for f in (W.OUT / s).glob("*.json"):
        for q, d in json.loads(f.read_text(encoding="utf-8")).items(): shard[q] = d
print(len(rows), "records", flush=True)
# the site shows only records with a photo (a picture, or a logo for railways): everything below uses those
pic = lambda q: bool(rows[q][1][5])
meta["pics"] = {s: sum(1 for q, (ss, r) in rows.items() if ss == s and r[5]) for s in SETS}
(W.OUT / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print("with a photo:", meta["pics"], flush=True)
link = lambda s, name: "world-trains.html#set=" + s + "&q=" + urllib.parse.quote(name)



# 3. how well known each record is: the number of Wikipedia language editions with an article on it
ids = sorted(rows); fame = {}
for i in range(0, len(ids), 400):
    V = " ".join("wd:" + x for x in ids[i:i + 400])
    for b in W.sparql(f"SELECT ?i ?n WHERE {{ VALUES ?i {{ {V} }} ?i wikibase:sitelinks ?n . }}"):
        fame[W.qid(b["i"]["value"])] = int(b["n"]["value"])
    print(f"  fame {min(i + 400, len(ids))}/{len(ids)}", flush=True)

GROUPS = {"trains": ("stock", "locos", "services"), "railways": ("railways",), "stations": ("stations",)}
LIMIT = {"trains": 2000, "railways": 1500, "stations": 1500}
us_rr = {q for q, d in shard.items() if d.get("page")}      # US railroads already have their own pages
famous = {}
for g, sets in GROUPS.items():
    cand = [q for q, (s, r) in rows.items() if s in sets and shard.get(q, {}).get("w") and q not in us_rr and fame.get(q, 0) >= 2]
    cand.sort(key=lambda q: (-fame.get(q, 0), (0 if rows[q][1][5] else 1), rows[q][1][1]))
    famous[g] = cand[:LIMIT[g]]
    print(g, len(cand), "candidates,", len(famous[g]), "chosen", flush=True)

# 4. the first lines of each chosen record's English Wikipedia article
want = {urllib.parse.unquote(shard[q]["w"].rsplit("/wiki/", 1)[1]).replace("_", " "): q for g in famous for q in famous[g]}
lead, cache = {}, W.CACHE / "leads.json"
if cache.exists(): lead = json.loads(cache.read_text(encoding="utf-8"))
todo = [t for t in want if want[t] not in lead]
for i in range(0, len(todo), 20):
    d = W.get("https://en.wikipedia.org/w/api.php?" + urllib.parse.urlencode({"action": "query", "prop": "extracts", "exintro": 1, "explaintext": 1, "exsentences": 4,
        "redirects": 1, "titles": "|".join(todo[i:i + 20]), "format": "json", "formatversion": 2}))
    back = {n["to"]: n["from"] for n in d["query"].get("redirects", []) + d["query"].get("normalized", [])}
    for p in d["query"]["pages"]:
        t = back.get(p["title"], p["title"]); t = back.get(t, t)
        if t in want and p.get("extract"): lead[want[t]] = re.sub(r"\s*\([^()]*(?:\([^()]*\)[^()]*)*\)", "", p["extract"].strip()).replace("  ", " ")
    if i % 400 == 0:
        cache.write_text(json.dumps(lead, ensure_ascii=False), encoding="utf-8"); print(f"  leads {i + 20}/{len(todo)}", flush=True)
    time.sleep(0.3)
cache.write_text(json.dumps(lead, ensure_ascii=False), encoding="utf-8")

TYPE_SLUG = {"trains": "world-train", "railways": "world-railway", "stations": "world-station"}
page = {}
for g, qs in famous.items():
    for q in qs: page[q] = TYPE_SLUG[g] + "-" + "-".join(x for x in (slug(rows[q][1][1])[:60].strip("-"), q.lower()) if x) + ".html"

# 1. the map's places
pm = []
for q, (s, r) in rows.items():
    d = shard.get(q, {})
    if s in ("stations", "places") and d.get("ll") and pic(q):
        kind = "Station" if s == "stations" else (d["f"].get("Type") or "Heritage railway")
        pm.append([kind, r[1], d["ll"][0], d["ll"][1], (page.get(q) or link(s, r[1])), r[2].split("|")[0]])
(W.OUT / "places-map.json").write_text(json.dumps(pm, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print("map places:", len(pm), flush=True)

# 2. names for the search: [name, set index, qid, first country, own page or ""]
(W.OUT / "names.json").write_text(json.dumps([[r[1], SETS.index(s), q, r[2].split("|")[0], page.get(q, "")] for q, (s, r) in rows.items() if r[5]], ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

cname = {c: v[0] for c, v in meta["countries"].items()}
out = {}
for g, qs in famous.items():
    out[g] = []
    for q in qs:
        s, r = rows[q]; d = shard[q]
        out[g].append({"qid": q, "slug": page[q][len(TYPE_SLUG[g]) + 1:-5], "page": page[q], "set": s, "name": r[1], "cc": r[2].split("|"), "country": ", ".join(cname.get(c, c) for c in r[2].split("|") if c != "ZZ"),
                       "type": meta["types"][s][r[3]], "year": r[4], "desc": d.get("d", ""), "lead": lead.get(q, ""), "facts": d.get("f", {}),
                       "img": d.get("img") or d.get("logo"), "w": d.get("w", ""), "web": d.get("web", ""), "ll": d.get("ll"), "fame": fame.get(q, 0)})
(W.OUT / "famous.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

# 5. countries: counts and their best-known records in each set
by = defaultdict(lambda: defaultdict(list))
for q, (s, r) in rows.items():
    if not r[5]: continue
    for c in r[2].split("|"): by[c][s].append(q)
countries = {}
for c, sets in by.items():
    if c == "ZZ": continue
    countries[c] = {"name": cname.get(c, c), "counts": {s: len(v) for s, v in sets.items()},
                    "top": {s: [[q, rows[q][1][1], rows[q][1][4], rows[q][1][5], page.get(q, "")] for q in sorted(v, key=lambda q: -fame.get(q, 0))[:24]] for s, v in sets.items()}}
meta["pic_countries"] = sorted(countries)                 # countries with at least one photographed record
(W.OUT / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
(W.OUT / "countries.json").write_text(json.dumps(countries, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print("done:", {g: len(v) for g, v in out.items()}, len(countries), "countries")
