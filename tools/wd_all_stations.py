"""Every railway station in the world that Wikidata (CC0) places on the map, for the Stations page's world map and list.
    python tools/wd_all_stations.py   ->  data/world/allstations/<CC>.json  and  data/world/allstations/index.json

  <CC>.json    [[name, lat, lon, qid, opened, en Wikipedia title or ""], ...]   one file per country
  index.json   {"built": date, "total": n, "countries": {CC: [name, count, [lat, lon] center]}}
Railway stations, halts and stops of heavy rail (instances of "railway station", Q55488, and its subclasses), not metro
stations, tram or light rail stops, funicular or bus stations. Stations that have closed (an end date or "former" type)
are left out. Run tools/wd_world.py first (its cache and helpers are shared)."""
import json, sys, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import wd_world as W

OUT = W.OUT / "allstations"; OUT.mkdir(parents=True, exist_ok=True)
NOT = "wd:Q928830 wd:Q2175765 wd:Q22808404 wd:Q1793804 wd:Q494829 wd:Q19563580 wd:Q55485 wd:Q55678 wd:Q1311958 wd:Q63099748"
# metro station, tram stop, light rail station, station building (as heritage), bus station, rail freight terminal? (kept
# out to stay with passenger stations), dead-end station kept (it is Q55485? no: Q55485 is "dead-end railway station", kept below)
NOT = "wd:Q928830 wd:Q2175765 wd:Q22808404 wd:Q494829 wd:Q19563580 wd:Q63099748 wd:Q1311958"

countries = W.sparql("""SELECT ?c ?code ?cLabel WHERE { ?c wdt:P31 wd:Q6256 ; wdt:P297 ?code .
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }""")
seen, index, total = set(), {}, 0
for row in sorted(countries, key=lambda r: r["code"]["value"]):
    cc, cq, name = row["code"]["value"], row["c"]["value"].rsplit("/", 1)[1], row["cLabel"]["value"]
    if cc in seen: continue
    seen.add(cc)
    q = f"""SELECT ?s ?sLabel ?coord (MIN(?open) AS ?o) (SAMPLE(?art) AS ?a) WHERE {{
      ?s wdt:P17 wd:{cq} ; wdt:P625 ?coord ; wdt:P31 ?t . ?t wdt:P279* wd:Q55488 .
      FILTER NOT EXISTS {{ ?s wdt:P31 ?bad . VALUES ?bad {{ {NOT} }} }}
      FILTER NOT EXISTS {{ ?s wdt:P576 ?end }}
      FILTER NOT EXISTS {{ ?s wdt:P3999 ?closed }}
      OPTIONAL {{ ?s wdt:P1619 ?open }}
      OPTIONAL {{ ?art schema:about ?s ; schema:isPartOf <https://en.wikipedia.org/> }}
      SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en,mul,de,fr,es,it,pt,nl,pl,ru,ja,zh,ko,sv,cs,uk,tr,ar,hi". }}
    }} GROUP BY ?s ?sLabel ?coord"""
    try: rows = W.sparql(q)
    except SystemExit: print(cc, "gave up", flush=True); continue
    out = {}
    for r in rows:
        qid = r["s"]["value"].rsplit("/", 1)[1]
        p = W.pt(r["coord"]["value"]) if hasattr(W, "pt") else None
        import re
        m = re.match(r"Point\(([-\d.eE]+) ([-\d.eE]+)\)", r["coord"]["value"])
        if not m: continue
        lon, lat = round(float(m.group(1)), 5), round(float(m.group(2)), 5)
        lab = r.get("sLabel", {}).get("value", "")
        if not lab or re.match(r"^Q\d+$", lab): continue
        o = r.get("o", {}).get("value", "")[:4]
        art = r.get("a", {}).get("value", "")
        art = art.rsplit("/wiki/", 1)[1] if "/wiki/" in art else ""
        out[qid] = [lab, lat, lon, qid, int(o) if o.isdigit() else 0, art]
    if not out: continue
    rows = sorted(out.values(), key=lambda x: x[0])
    (OUT / f"{cc}.json").write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    lat = sorted(x[1] for x in rows)[len(rows) // 2]; lon = sorted(x[2] for x in rows)[len(rows) // 2]
    index[cc] = [name, len(rows), [round(lat, 3), round(lon, 3)]]
    total += len(rows)
    print(cc, name, len(rows), flush=True)
(OUT / "index.json").write_text(json.dumps({"built": time.strftime("%Y-%m-%d"), "total": total, "countries": index}, ensure_ascii=False, indent=0), encoding="utf-8")
print("stations:", total, "countries:", len(index))
