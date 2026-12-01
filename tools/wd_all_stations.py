"""Every railway station in the world that Wikidata (CC0) places on the map, for the Stations page's world map and list.
    python tools/wd_all_stations.py   ->  data/world/allstations/<CC>.json  and  data/world/allstations/index.json

  <CC>.json    [[name, lat, lon, qid, opened, en Wikipedia title or ""], ...]   one file per country
  index.json   {"built": date, "total": n, "countries": {CC: [name, count, [lat, lon] median point]}}
Passenger railway stations, halts and stops of heavy rail: instances of "railway station" (Q55488) or one of its
subclasses, fetched once, less metro stations, tram stops, goods-only points and stations that are closed, disused or
never opened (an end date, a "former" type or a closure date leaves them out). Run tools/wd_world.py first: its cache
and helpers are shared. Each country is one query, so a slow country only costs a retry."""
import json, re, sys, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import wd_world as W

OUT = W.OUT / "allstations"; OUT.mkdir(parents=True, exist_ok=True)
SKIP = re.compile(r"metro|tram|former|disused|ghost|never opened|defunct|goods|loading point|track machine|throat|regulating|"
                  r"categor|class \d|\d(st|nd|rd|th) class|top class|premium|special class|Type \d|^Q\d+$|in [A-Z]|on the", re.I)
types = W.sparql('SELECT ?t ?tLabel WHERE { ?t wdt:P279* wd:Q55488 . SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }')
keep = sorted({r["t"]["value"].rsplit("/", 1)[1] for r in types if not SKIP.search(r["tLabel"]["value"])} | {"Q55488"})
VALUES = " ".join("wd:" + q for q in keep)
print(len(keep), "station types", flush=True)

countries = W.sparql('SELECT ?c ?code ?cLabel WHERE { ?c wdt:P31 wd:Q6256 ; wdt:P297 ?code . SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }')
seen, index, total = set(), {}, 0
for row in sorted(countries, key=lambda r: r["code"]["value"]):
    cc, cq, name = row["code"]["value"], row["c"]["value"].rsplit("/", 1)[1], row["cLabel"]["value"]
    if cc in seen: continue
    seen.add(cc)
    q = f"""SELECT ?s ?sLabel ?coord (MIN(?open) AS ?o) (SAMPLE(?art) AS ?a) WHERE {{
      VALUES ?t {{ {VALUES} }}
      ?s wdt:P31 ?t ; wdt:P17 wd:{cq} ; wdt:P625 ?coord .
      FILTER NOT EXISTS {{ ?s wdt:P576 ?end }}
      FILTER NOT EXISTS {{ ?s wdt:P3999 ?closed }}
      FILTER NOT EXISTS {{ ?s wdt:P31 wd:Q928830 }}
      OPTIONAL {{ ?s wdt:P1619 ?open }}
      OPTIONAL {{ ?art schema:about ?s ; schema:isPartOf <https://en.wikipedia.org/> }}
      SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en,mul,de,fr,es,it,pt,nl,pl,ru,ja,zh,ko,sv,cs,uk,tr,ar,hi". }}
    }} GROUP BY ?s ?sLabel ?coord"""
    try: rows = W.sparql(q)
    except SystemExit: print(cc, "gave up", flush=True); continue
    out = {}
    for r in rows:
        m = re.match(r"Point\(([-\d.eE]+) ([-\d.eE]+)\)", r["coord"]["value"])
        lab = r.get("sLabel", {}).get("value", "")
        if not m or not lab or re.match(r"^Q\d+$", lab): continue
        qid = r["s"]["value"].rsplit("/", 1)[1]
        o = r.get("o", {}).get("value", "")[:4]
        art = r.get("a", {}).get("value", "")
        out[qid] = [lab, round(float(m.group(2)), 5), round(float(m.group(1)), 5), qid, int(o) if o.isdigit() else 0, art.rsplit("/wiki/", 1)[1] if "/wiki/" in art else ""]
    if not out: continue
    rows = sorted(out.values(), key=lambda x: x[0])
    (OUT / f"{cc}.json").write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    index[cc] = [name, len(rows), [round(sorted(x[1] for x in rows)[len(rows) // 2], 3), round(sorted(x[2] for x in rows)[len(rows) // 2], 3)]]
    total += len(rows)
    print(cc, name, len(rows), flush=True)
(OUT / "index.json").write_text(json.dumps({"built": time.strftime("%Y-%m-%d"), "total": total, "countries": index}, ensure_ascii=False, indent=0), encoding="utf-8")
print("stations:", total, "countries:", len(index))
