"""Photos for every page: relevant, credited Wikimedia Commons photos from the World Trains Database, chosen per page.
    python tools/page_photos.py   ->  content/page-photos.json   (read by tools/cms_content.js)

Each page gets up to 12 photos picked by its subject (museums for Museums, Finnish, Norwegian and Swiss stations for
Departures, Japanese trains for the Shinkansen article ...), best-known first, never the same photo twice on a page.
Every photo keeps its title, author, license and the record it shows. Also writes content/logos.json: railway logos
(Commons files, free licenses) for the logo parade above the footer."""
import json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
W = ROOT / "data/world"
SETS = ["stock", "locos", "services", "railways", "stations", "places"]
meta = json.loads((W / "meta.json").read_text(encoding="utf-8"))
famous = json.loads((W / "famous.json").read_text(encoding="utf-8"))
fame = {x["qid"]: x.get("fame", 0) for g in famous.values() for x in g}
page = {x["qid"]: x["page"] for g in famous.values() for x in g}
rows, shard = [], {}
for s in SETS:
    for r in json.loads((W / f"{s}.json").read_text(encoding="utf-8")):
        rows.append((s, r))
    for f in (W / s).glob("*.json"):
        shard.update(json.loads(f.read_text(encoding="utf-8")))

def photo(s, r):
    d = shard.get(r[0], {}); im = d.get("img")
    if not im: return None
    return {"q": r[0], "p": im["p"], "t": r[1], "a": im.get("a", ""), "l": im.get("l", ""), "page": page.get(r[0], ""), "set": s,
            "type": meta["types"][s][r[3]], "cc": r[2].split("|")[0], "y": r[4]}

def pick(test, n=12, key=None):
    METRO = re.compile(r"metro|subway|underground|tram|light rail|u-bahn|s-bahn station|monorail|yamanote|marmaray|lineb", re.I)
    c = [(s, r) for s, r in rows if r[5] and test(s, r) and not r[1][:1].islower()
         and not (s != "places" and METRO.search(meta["types"][s][r[3]] + " " + r[1]))]
    c.sort(key=key or (lambda x: (-fame.get(x[1][0], 0), 0 if shard.get(x[1][0], {}).get("w") else 1, -len(shard.get(x[1][0], {}).get("f", {})))))
    out, seen = [], set()
    for s, r in c:
        ph = photo(s, r)
        if ph and ph["p"] not in seen:
            seen.add(ph["p"]); out.append(ph)
        if len(out) >= n: break
    return out

T = lambda s, r: meta["types"][s][r[3]].lower()
has = lambda *cc: (lambda s, r: any(c in r[2].split("|") for c in cc))
RULES = {
    "index": lambda s, r: s in ("stock", "locos", "services"),
    "world-trains": lambda s, r: True,
    "world-countries": lambda s, r: s in ("stations", "services"),
    "locomotives": lambda s, r: s == "locos" or (s == "stock" and "locomotive" in T(s, r)),
    "railroads": lambda s, r: "US" in r[2].split("|") and s in ("stock", "locos") and "locomotive" in T(s, r),
    "stations": lambda s, r: s == "stations" and "US" in r[2].split("|"),
    "museums": lambda s, r: s == "places" and "museum" in T(s, r),
    "heritage-railways": lambda s, r: s == "places" and "heritage" in T(s, r),
    "model-trains": lambda s, r: s == "locos" and r[4] and r[4] < 1960,
    "live-map": lambda s, r: s in ("stock", "services") and any(c in r[2].split("|") for c in ("US", "FI", "NO")) and "electric" in T(s, r) + " multiple",
    "railcams": lambda s, r: s == "stock" and any(c in r[2].split("|") for c in ("US", "JP", "GB", "NL")) and "freight" not in T(s, r),
    "rail-journeys": lambda s, r: s == "services",
    "departures": lambda s, r: s == "stations" and any(c in r[2].split("|") for c in ("FI", "NO", "CH")),
    "timeline": lambda s, r: s in ("locos", "stock") and r[4] and r[4] < 1900,
    "where-now": lambda s, r: s == "locos",
    "quiz": lambda s, r: s == "stock",
    "compare": lambda s, r: s == "stock" and ("high-speed" in T(s, r) or "electric multiple" in T(s, r)),
    "sounds": lambda s, r: s in ("locos", "stock") and "steam" in (T(s, r) + " " + r[1].lower()),
    "safety": lambda s, r: s == "stations",
    "crossings": lambda s, r: s == "stock" and "US" in r[2].split("|") and "diesel" in T(s, r),
    "train-radio": lambda s, r: s == "stock" and "US" in r[2].split("|") and "locomotive" in T(s, r),
    "light-planner": lambda s, r: s == "locos" and "steam" in (T(s, r) + " " + r[1].lower()),
    "spotting": lambda s, r: s == "stations" and any(c in r[2].split("|") for c in ("US", "GB", "DE")),
    "histories": lambda s, r: s == "railways" and r[4] and r[4] < 1900,
    "lines": lambda s, r: s == "services" and "US" in r[2].split("|"),
    "about": lambda s, r: s in ("places", "locos"),
    "blog": lambda s, r: s == "services",
    "this-week": lambda s, r: s == "locos",
    "rail-news": lambda s, r: s == "stock" and r[4] and r[4] >= 2015,
    "family-trees": lambda s, r: s == "railways" and "US" in r[2].split("|"),
    "by-state": lambda s, r: s == "places" and "US" in r[2].split("|"),
    "glossary": lambda s, r: s == "stock" and "US" in r[2].split("|"),
    "unit-lookup": lambda s, r: s == "locos" and "US" in r[2].split("|"),
    "embed": lambda s, r: s == "stations",
    "my-trains": lambda s, r: s in ("locos", "stock"),
    "contribute": lambda s, r: s == "places",
    "submit": lambda s, r: s == "places",
    "contact": lambda s, r: s == "stations",
    "switchyard": lambda s, r: s == "stock" and "shunting" in T(s, r) + " " + r[1].lower() + " switcher",
    "search": lambda s, r: True,
}
out = {slug: pick(test) for slug, test in RULES.items()}
for slug, v in out.items():
    if len(v) < 6: print("few photos:", slug, len(v))
(ROOT / "content/page-photos.json").write_text(json.dumps(out, ensure_ascii=False, indent=0), encoding="utf-8")
print(len(out), "pages,", sum(len(v) for v in out.values()), "photos")

# logos for the parade above the footer: the best-known railways worldwide with a logo on Commons
logos = []
for s, r in rows:
    if s != "railways": continue
    d = shard.get(r[0], {}); lg = d.get("logo") or (d.get("img") if re.search(r"logo|\.svg", (d.get("img") or {}).get("p", ""), re.I) else None)
    if lg and lg.get("p"): logos.append({"q": r[0], "t": r[1], "p": lg["p"], "a": lg.get("a", ""), "l": lg.get("l", ""), "cc": r[2].split("|")[0], "page": page.get(r[0], "") or d.get("page", ""), "fame": fame.get(r[0], 0)})
logos.sort(key=lambda x: -x["fame"])
(ROOT / "content/logos.json").write_text(json.dumps(logos[:120], ensure_ascii=False, indent=0), encoding="utf-8")
print(len(logos), "railway logos found; 120 kept")
