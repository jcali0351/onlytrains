"""Railway accidents of the world for the Safety page's map, from Wikidata (CC0).
    python tools/wd_accidents.py   ->  data/world/accidents.json

  [[name, lat, lon, date "YYYY-MM-DD" or "YYYY", deaths or null, injured or null, country code, cause, qid, en Wikipedia title], ...]
Instances of "railway accident" (Q1078765) and its subclasses (train wrecks, derailments, level crossing collisions,
train collisions, train fires...) that have a location: their own coordinates, or failing that the coordinates of the
place where they happened. Newest first. Run tools/wd_world.py first: its cache and helpers are shared."""
import json, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import wd_world as W

Q = """SELECT ?a ?aLabel ?coord ?pcoord ?date ?deaths ?inj ?code ?causeLabel ?art WHERE {
  ?a wdt:P31/wdt:P279* wd:Q1078765 .
  OPTIONAL { ?a wdt:P625 ?coord }
  OPTIONAL { ?a wdt:P276 ?place . ?place wdt:P625 ?pcoord }
  OPTIONAL { ?a wdt:P585 ?date }
  OPTIONAL { ?a wdt:P1120 ?deaths }
  OPTIONAL { ?a wdt:P1339 ?inj }
  OPTIONAL { ?a wdt:P17 ?c . ?c wdt:P297 ?code }
  OPTIONAL { ?a wdt:P828 ?cause }
  OPTIONAL { ?art schema:about ?a ; schema:isPartOf <https://en.wikipedia.org/> }
  FILTER(BOUND(?coord) || BOUND(?pcoord))
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en,mul,de,fr,es,it,ru,ja,zh". }
}"""
rows = W.sparql(Q)
out = {}
for r in rows:
    qid = r["a"]["value"].rsplit("/", 1)[1]
    name = r.get("aLabel", {}).get("value", "")
    if not name or re.match(r"^Q\d+$", name): continue
    c = (r.get("coord") or r.get("pcoord") or {}).get("value", "")
    m = re.match(r"Point\(([-\d.eE]+) ([-\d.eE]+)\)", c)
    if not m: continue
    d = r.get("date", {}).get("value", "")
    date = d[:10] if d and not d.startswith("-") else ""
    if date.endswith("-01-01") and "T00:00:00Z" in d: date = date[:4]      # year-only dates are stored as 1 January
    def num(k):
        v = r.get(k, {}).get("value", "")
        try: return int(float(v))
        except ValueError: return None
    prev = out.get(qid)
    rec = [name, round(float(m.group(2)), 4), round(float(m.group(1)), 4), date, num("deaths"), num("inj"),
           r.get("code", {}).get("value", ""), "" if r.get("causeLabel", {}).get("value", "").startswith("http") else r.get("causeLabel", {}).get("value", ""), qid,
           r.get("art", {}).get("value", "").rsplit("/wiki/", 1)[-1] if r.get("art") else ""]
    if prev:   # several values: keep the largest death toll and the first of everything else
        if rec[4] is not None and (prev[4] is None or rec[4] > prev[4]): prev[4] = rec[4]
        if rec[5] is not None and (prev[5] is None or rec[5] > prev[5]): prev[5] = rec[5]
        if not prev[7] and rec[7]: prev[7] = rec[7]
        continue
    out[qid] = rec
data = sorted(out.values(), key=lambda x: x[3] or "0000", reverse=True)
(W.OUT / "accidents.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(len(data), "accidents;", sum(1 for x in data if x[4]), "with a death toll;", sum(1 for x in data if x[3]), "dated")
