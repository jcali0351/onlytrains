"""On this day in railways: anniversaries from the World Trains Database, for the homepage card.
    python tools/wd_onthisday.py   (after tools/wd_world.py)  ->  data/world/onthisday/01.json ... 12.json

For every record in data/world/<set>.json, asks Wikidata (CC0) for dates known to the day (precision 11): founded or
introduced, opened, entered service, first run, closed, retired, dissolved. Each month's file maps "DD" to a list of
[qid, set, name, year, what happened, picture path]. Dates known only to the month or year are left out."""
import json, re, sys, time
from collections import defaultdict
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import wd_world as W

OUT = W.OUT / "onthisday"; OUT.mkdir(parents=True, exist_ok=True)
EVENTS = {  # property: (wording by set or default)
    "P729": {"_": "entered service"}, "P730": {"_": "was retired"}, "P1619": {"_": "opened"}, "P3999": {"_": "closed"},
    "P571": {"railways": "was founded", "services": "first ran", "stock": "was introduced", "locos": "was built", "_": "was founded"},
    "P576": {"railways": "was dissolved", "services": "made its last run", "_": "ended"}, "P606": {"_": "made its first run"},
}
rows = {}
for s in W.SETS:
    f = W.OUT / f"{s}.json"
    if f.exists():
        for r in json.loads(f.read_text(encoding="utf-8")): rows[r[0]] = (s, r)
print(len(rows), "records", flush=True)
ids = sorted(rows)
days = defaultdict(lambda: defaultdict(list))
n = 0
for i in range(0, len(ids), 200):
    V = " ".join("wd:" + x for x in ids[i:i + 200])
    U = " UNION ".join(f'{{ ?i p:{p}/psv:{p} ?v . ?v wikibase:timePrecision 11 ; wikibase:timeValue ?t . BIND("{p}" AS ?p) }}' for p in EVENTS)
    for b in W.sparql(f"SELECT ?i ?p ?t WHERE {{ VALUES ?i {{ {V} }} {U} }}"):
        q = W.qid(b["i"]["value"]); s, r = rows[q]; p = b["p"]["value"]
        m = re.match(r"^\+?(\d{4})-(\d\d)-(\d\d)", b["t"]["value"])
        if not m or int(m.group(1)) < 1700: continue
        what = EVENTS[p].get(s, EVENTS[p]["_"])
        e = [q, s, r[1], int(m.group(1)), what, r[5]]
        if e not in days[m.group(2)][m.group(3)]: days[m.group(2)][m.group(3)].append(e); n += 1
    print(f"  dates {min(i + 200, len(ids))}/{len(ids)}", flush=True)
for mm in (f"{k:02d}" for k in range(1, 13)):
    d = {dd: sorted(v, key=lambda e: (not e[5], e[3])) for dd, v in sorted(days[mm].items())}   # with a photo first, then oldest
    (OUT / f"{mm}.json").write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(n, "anniversaries")
