"""Deep pages for the flagship records: longer, sourced text for a few of the best-known world records.
    python tools/flagships.py            (public Wikidata and Wikipedia APIs, no key)  ->  content/flagships.json

Nothing here is written by hand, so nothing is invented. For each record:
  - facts: Wikidata statements (CC0), each linked to its statement on Wikidata, with the statement's own references
    (a reference URL, or the work it is "stated in") shown next to it; statements with no reference say so
  - text: the English Wikipedia article's introduction and its main sections (CC BY-SA 4.0), quoted as written, pinned to
    the revision that was read (a permanent link), with the attribution the license asks for
  - photos: the record's Commons gallery from data/world/deep, credited
tools/cms_phase2.js puts this on the records' existing pages (the About, Facts and Sources fields)."""
import json, re, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = {"User-Agent": "OnlyTrainsBuilder/1.0 (https://onlytrains.tenshisystems.com)"}
FLAGSHIPS = ["Q129337", "Q661561", "Q597981", "Q1002185", "Q191985", "Q777026", "Q933916", "Q156013"]
PROPS = [("P31", "What it is"), ("P17", "Country"), ("P176", "Built by"), ("P287", "Designed by"), ("P137", "Operated by"), ("P127", "Owned by"),
         ("P571", "Introduced"), ("P729", "Entered service"), ("P730", "Withdrawn"), ("P1092", "Number built"), ("P2052", "Top speed"),
         ("P2043", "Length"), ("P2067", "Mass"), ("P2109", "Power"), ("P1064", "Track gauge"), ("P559", "Terminus"), ("P609", "Route ends"),
         ("P2919", "Designation"), ("P1435", "Heritage status"), ("P276", "Where it is now")]
UNITS = {"Q11573": "m", "Q174728": "cm", "Q174789": "mm", "Q828224": "km", "Q180154": "km/h", "Q211256": "mph", "Q191118": "t", "Q11570": "kg",
         "Q6859": "kW", "Q25269": "kW", "Q3249": "ft", "Q218593": "in", "Q2101": "hp", "Q35852": "ha"}
SKIP = re.compile(r"^(see also|references|notes|external links|further reading|bibliography|sources|gallery|footnotes|citations|in popular culture|literature|media|preserved examples|accidents and incidents)$", re.I)

def get(url):
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r: return json.loads(r.read())
        except Exception:
            time.sleep(2 + i * 3)
    raise RuntimeError(url)

def wd(ids, props="claims|labels|sitelinks"):
    return get("https://www.wikidata.org/w/api.php?" + urllib.parse.urlencode({"action": "wbgetentities", "ids": "|".join(ids), "props": props, "languages": "en", "format": "json"}))["entities"]

def date(v):
    t, p = v["time"], v.get("precision", 11)
    y = int(t[1:5]) * (-1 if t[0] == "-" else 1)
    return str(y) if p <= 9 else f"{t[1:5]}-{t[6:8]}" if p == 10 else f"{t[1:5]}-{t[6:8]}-{t[9:11]}"

def value(dv, label):
    t, v = dv["type"], dv["value"]
    if t == "wikibase-entityid": return label.get(v["id"], v["id"])
    if t == "time": return date(v)
    if t == "quantity":
        n = float(v["amount"]); u = UNITS.get(v.get("unit", "").rsplit("/", 1)[-1], "")
        if v.get("unit", "1") not in ("1", "") and not u: return None
        s = f"{n:,.0f}" if n == int(n) else f"{n:,.3f}".rstrip("0").rstrip(".")
        return (s + " " + u).strip()
    if t in ("string", "monolingualtext"): return v if isinstance(v, str) else v.get("text")
    return None

def main():
    deep = {}
    for f in (ROOT / "data/world/deep/q").glob("*.json"): deep.update(json.loads(f.read_text(encoding="utf-8")))
    famous = {x["qid"]: x for g in json.loads((ROOT / "data/world/famous.json").read_text(encoding="utf-8")).values() for x in g}
    ents = wd(FLAGSHIPS)
    need = set()
    for e in ents.values():
        for p, _ in PROPS:
            for c in e.get("claims", {}).get(p, []):
                dv = c["mainsnak"].get("datavalue")
                if dv and dv["type"] == "wikibase-entityid": need.add(dv["value"]["id"])
            for c in e.get("claims", {}).get(p, []):
                for r in c.get("references", []):
                    for s in r["snaks"].get("P248", []) + r["snaks"].get("P143", []):
                        if s.get("datavalue"): need.add(s["datavalue"]["value"]["id"])
    label = {}
    need = sorted(need)
    for i in range(0, len(need), 50):
        for q, e in wd(need[i:i + 50], "labels").items(): label[q] = e.get("labels", {}).get("en", {}).get("value", q)
    out = []
    for q in FLAGSHIPS:
        e, x = ents[q], famous[q]
        facts = []
        for p, lab in PROPS:
            cl = [c for c in e.get("claims", {}).get(p, []) if c.get("rank") != "deprecated" and c["mainsnak"].get("datavalue")]
            if any(c.get("rank") == "preferred" for c in cl): cl = [c for c in cl if c.get("rank") == "preferred"]
            vals, refs = [], []
            for c in cl[:4]:
                v = value(c["mainsnak"]["datavalue"], label)
                if not v or v in vals or re.fullmatch(r"Q\d+", v): continue      # no English label: leave it out
                vals.append(v)
                for r in c.get("references", []):
                    sn = r["snaks"]
                    url = next((s["datavalue"]["value"] for s in sn.get("P854", []) if s.get("datavalue")), "")
                    work = next((label.get(s["datavalue"]["value"]["id"], "") for s in sn.get("P248", []) if s.get("datavalue")), "")
                    imp = next((label.get(s["datavalue"]["value"]["id"], "") for s in sn.get("P143", []) if s.get("datavalue")), "")
                    ref = {"url": url, "work": work} if (url or work) else {"imported": imp} if imp else None
                    if ref and ref not in refs: refs.append(ref)
            if vals:
                facts.append({"label": lab, "value": ", ".join(vals), "prop": p, "statement": f"https://www.wikidata.org/wiki/{q}#{p}", "refs": refs[:3]})
        title = e.get("sitelinks", {}).get("enwiki", {}).get("title")
        art = get("https://en.wikipedia.org/w/api.php?" + urllib.parse.urlencode({"action": "query", "prop": "extracts|revisions", "explaintext": 1, "exsectionformat": "wiki",
                  "rvprop": "ids|timestamp", "titles": title, "format": "json", "formatversion": 2}))["query"]["pages"][0]
        text, rev = art.get("extract", ""), art["revisions"][0]
        secs, cur = [{"heading": "", "paras": []}], None
        level2 = None
        for line in text.split("\n"):
            m = re.match(r"^(=+)\s*(.*?)\s*=+$", line.strip())
            if m:
                if len(m.group(1)) == 2:
                    level2 = m.group(2); secs.append({"heading": level2, "paras": []})
                continue
            line = re.sub(r"\s+", " ", line).strip()
            if len(line) >= 80: secs[-1]["paras"].append(line)
        lead = secs[0]["paras"]
        body = [{"heading": s["heading"], "paras": s["paras"][:3]} for s in secs[1:] if s["paras"] and not SKIP.match(s["heading"])][:6]
        total = 0; kept = []
        for s in body:
            if total > 9000: break
            kept.append(s); total += sum(len(p) for p in s["paras"])
        out.append({"qid": q, "name": x["name"], "page": x["page"], "set": x["set"],
                    "article": {"title": title, "url": "https://en.wikipedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_")),
                                "permalink": f"https://en.wikipedia.org/w/index.php?title={urllib.parse.quote(title.replace(' ', '_'))}&oldid={rev['revid']}",
                                "oldid": rev["revid"], "revision_time": rev["timestamp"], "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/"},
                    "lead": lead, "sections": kept, "facts": facts,
                    "wikidata": f"https://www.wikidata.org/wiki/{q}",
                    "gallery": (deep.get(q, {}).get("g") or [])[:8], "img": x.get("img"),
                    "retrieved": time.strftime("%Y-%m-%d")})
        print(q, x["name"], "| facts", len(facts), "referenced", sum(1 for f in facts if any("url" in r or "work" in r for r in f["refs"])), "| sections", len(kept), "| rev", rev["revid"], flush=True)
        time.sleep(0.5)
    (ROOT / "content/flagships.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")

if __name__ == "__main__":
    main()
