"""Three more views of the World Trains Database (after tools/wd_world.py and tools/world_extras.py):
    python tools/world_more.py
  data/world/journeys.json   famous named trains with both end stations placed on the map, their photo and opening lines,
                             and the operator's own website for tickets (Only Trains sells nothing)
  data/world/where-now.json  individual locomotives and trains with the place they are kept today (a museum, a heritage
                             line) and its coordinates: [qid, name, country, lat, lon, place, year, picture path, own page]
  data/world/timeline.json   railway history decade by decade: the best-known records' first year (introduced, opened,
                             founded), at most 8 a decade: [year, name, what, set, qid, picture path, own page]
Facts from Wikidata (CC0); texts are the Wikipedia extracts already in famous.json (CC BY-SA 4.0, credited on the page)."""
import json, re, sys
from collections import defaultdict
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import wd_world as W

SETS = ["stock", "locos", "services", "railways", "stations", "places"]
rows, shard = {}, {}
for s in SETS:
    for r in json.loads((W.OUT / f"{s}.json").read_text(encoding="utf-8")): rows[r[0]] = (s, r)
    for f in (W.OUT / s).glob("*.json"):
        shard.update(json.loads(f.read_text(encoding="utf-8")))
famous = json.loads((W.OUT / "famous.json").read_text(encoding="utf-8"))
fame = {x["qid"]: x for g in famous.values() for x in g}
meta = json.loads((W.OUT / "meta.json").read_text(encoding="utf-8"))
cname = {c: v[0] for c, v in meta["countries"].items()}
names = {r[2]: r[4] for r in json.loads((W.OUT / "names.json").read_text(encoding="utf-8"))}   # qid -> own page
pt = lambda v: (lambda m: [round(float(m.group(2)), 4), round(float(m.group(1)), 4)] if m else None)(re.match(r"Point\(([-\d.]+) ([-\d.]+)\)", v or ""))

# 1. journeys: named trains with two located ends
svc = [x for x in famous.get("trains", []) if x["set"] == "services"]
svc += [{"qid": q, "name": r[1], "cc": r[2].split("|"), "fame": 0, "lead": "", "img": shard.get(q, {}).get("img"), "w": shard.get(q, {}).get("w", ""), "web": shard.get(q, {}).get("web", "")}
        for q, (s, r) in rows.items() if s == "services" and q not in fame and shard.get(q, {}).get("w")]
ids = [x["qid"] for x in svc]
ends = defaultdict(dict)
for i in range(0, len(ids), 150):
    V = " ".join("wd:" + x for x in ids[i:i + 150])
    for b in W.sparql(f"""SELECT ?i ?p ?s ?sl ?c WHERE {{ VALUES ?i {{ {V} }} VALUES ?p {{ wdt:P1427 wdt:P1444 }} ?i ?p ?s . ?s wdt:P625 ?c .
                       OPTIONAL {{ ?s rdfs:label ?sl FILTER(LANG(?sl) = "en") }} }}"""):
        k = "from" if b["p"]["value"].endswith("P1427") else "to"
        ends[W.qid(b["i"]["value"])].setdefault(k, (b.get("sl", {}).get("value", ""), pt(b["c"]["value"])))
ops = defaultdict(list)
for i in range(0, len(ids), 150):
    V = " ".join("wd:" + x for x in ids[i:i + 150])
    for b in W.sparql(f"SELECT ?i ?ol ?w WHERE {{ VALUES ?i {{ {V} }} ?i wdt:P137 ?o . ?o wdt:P856 ?w . OPTIONAL {{ ?o rdfs:label ?ol FILTER(LANG(?ol) = \"en\") }} }}"):
        ops[W.qid(b["i"]["value"])].append([b.get("ol", {}).get("value", ""), b["w"]["value"]])
journeys = []
for x in svc:
    e = ends.get(x["qid"], {})
    if not (e.get("from") and e.get("to") and e["from"][1] and e["to"][1]) or e["from"][1] == e["to"][1]: continue
    d = shard.get(x["qid"], {})
    book = next((w for _, w in ops.get(x["qid"], []) if w.startswith("https://")), "") or (x.get("web") or d.get("web", ""))
    journeys.append({"qid": x["qid"], "name": x["name"], "cc": x["cc"], "country": ", ".join(cname.get(c, c) for c in x["cc"] if c != "ZZ"),
                     "from": e["from"][0], "to": e["to"][0], "a": e["from"][1], "b": e["to"][1], "lead": (x.get("lead") or d.get("d", ""))[:700],
                     "img": x.get("img") or d.get("img"), "w": x.get("w") or d.get("w", ""), "book": book, "operator": (ops.get(x["qid"]) or [["", ""]])[0][0],
                     "page": names.get(x["qid"], ""), "fame": x.get("fame", 0), "opened": (d.get("f") or {}).get("Opened")})
journeys.sort(key=lambda j: (-j["fame"], j["name"]))
journeys = journeys[:150]
(W.OUT / "journeys.json").write_text(json.dumps(journeys, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print("journeys:", len(journeys), flush=True)

# 2. where is it now: individual locomotives with a located home
locos = [q for q, (s, r) in rows.items() if s == "locos"]
home = {}
for i in range(0, len(locos), 200):
    V = " ".join("wd:" + x for x in locos[i:i + 200])
    for b in W.sparql(f"""SELECT ?i ?pl ?pll ?c WHERE {{ VALUES ?i {{ {V} }} {{ ?i wdt:P276 ?pl . ?pl wdt:P625 ?c . OPTIONAL {{ ?pl rdfs:label ?pll FILTER(LANG(?pll) = "en") }} }}
                       UNION {{ ?i wdt:P625 ?c }} }}"""):
        q = W.qid(b["i"]["value"]); ll = pt(b["c"]["value"])
        if ll and (q not in home or b.get("pl")): home[q] = [ll, b.get("pll", {}).get("value", "")]
where = []
for q, (ll, place) in home.items():
    s, r = rows[q]
    where.append([q, r[1], r[2].split("|")[0], ll[0], ll[1], place, r[4], r[5], names.get(q, "")])
(W.OUT / "where-now.json").write_text(json.dumps(where, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print("where now:", len(where), flush=True)

# 3. the timeline: the best-known records' first year, at most 8 a decade
WHAT = {"stock": "introduced", "locos": "built", "services": "first ran", "railways": "founded", "stations": "opened", "places": "opened"}
cands = []
for g in famous.values():
    for x in g:
        if x.get("year") and 1800 <= x["year"] <= 2026: cands.append(x)
by = defaultdict(list)
for x in cands: by[x["year"] // 10 * 10].append(x)
timeline = []
for dec in sorted(by):
    for x in sorted(by[dec], key=lambda x: -x.get("fame", 0))[:8]:
        timeline.append([x["year"], x["name"], WHAT.get(x["set"], ""), x["set"], x["qid"], (x.get("img") or {}).get("p", ""), x.get("page", "")])
timeline.sort(key=lambda t: (t[0], t[1]))
(W.OUT / "timeline.json").write_text(json.dumps(timeline, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print("timeline:", len(timeline), "events in", len(by), "decades")
