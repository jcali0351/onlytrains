"""Pages of their own for more World Trains Database records, in checked batches, and the search-only list.
    python tools/world_batch.py [--size 1500]          (offline: reads data/world only)

Which records get a page: every record with a photo already has a card in the search (the "search index"); a page of its
own is added in batches for the records with the most to say, after these checks (QA). A record must have
    - a free photo (the card's own: CC BY, CC BY-SA, CC0 or public domain on Wikimedia Commons)
    - an English Wikipedia article whose introduction is in data/world/deep (tools/world_deep.py), at least 400 characters,
      and that article must be about the record: the longest word of the record's name (or its number) and at least 60% of
      its words appear in the introduction (so an article about a parent class doesn't stand in for a variant)
    - at least 4 facts from Wikidata, and a known country
    - a real name: not just a number or code, no "Category:", "List of", "(disambiguation)", not longer than 90 characters
    - an address nobody else uses (the slug is checked against every existing and batched page)
Records that pass are ranked by how much they hold (facts, introduction length, a year, a gallery) and the best --size
become the next batch: data/world/batch/batch-NN.json, in the shape tools/cms_world.js and tools/cms_phase2.js read
(the same fields as famous.json, plus "gallery"). Then:
    data/world/names.json      the batched records' page is filled in (5th column), so the search links to it
    data/world/countries.json  the country lists link the new pages
    data/world/paged.json      {qid: page} for every record with a page: the World Trains Database marks the others
                               "search only" (a card with facts, photo and credit, no page of its own yet)
    data/world/batch/qa.json   the counts: candidates, passed, rejected by reason, batched; and every batch so far
Pages that tools/world_extras.py named longer than the CMS allows (it cuts entry addresses at 60 characters) are linked
at the address that exists. The batches become the "World records" collection (address "world"; tools/cms_phase2.js),
which, like every CMS collection, holds at most 2,000 entries: --size is capped to the room left.
Rerunning makes no new batch while the last one hasn't been published (pass --next to start the next one)."""
import json, re, sys, unicodedata
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
W = ROOT / "data/world"
SETS = ["stock", "locos", "services", "railways", "stations", "places"]
GROUPS = {"trains": ("stock", "locos", "services"), "railways": ("railways",), "stations": ("stations",)}
TYPE_SLUG = {"trains": "world-train", "railways": "world-railway", "stations": "world-station"}
FREE = re.compile(r"^(cc0|cc[ -]by(-sa)?[ -]\d|public domain|pd\b)", re.I)
STOP = {"the", "and", "of", "de", "la", "le", "der", "die", "das", "railway", "railways", "station", "class", "series", "train", "line", "rail"}

def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower().replace("&", " and ")
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")

def load(p): return json.loads((W / p).read_text(encoding="utf-8"))
def save(p, v): (W / p).write_text(json.dumps(v, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

def main(size=1500, start_next=False):
    meta, names = load("meta.json"), load("names.json")
    rows, shard = {}, {}
    for s in SETS:
        for r in load(f"{s}.json"): rows[r[0]] = (s, r)
        for f in (W / s).glob("*.json"):
            for q, d in json.loads(f.read_text(encoding="utf-8")).items(): shard[q] = d
    deep = {}
    for f in (W / "deep/q").glob("*.json"): deep.update(json.loads(f.read_text(encoding="utf-8")))
    (W / "batch").mkdir(exist_ok=True)
    qa_file = W / "batch/qa.json"
    qa_old = json.loads(qa_file.read_text(encoding="utf-8")) if qa_file.exists() else {"batches": []}
    batched = {}
    for b in sorted((W / "batch").glob("batch-*.json")):
        for g, xs in json.loads(b.read_text(encoding="utf-8")).items():
            for x in xs: batched[x["qid"]] = x["page"]
    # pages the CMS made with a shorter address than famous.json says (the CMS cuts entry addresses at 60 characters):
    # link to the address that exists
    fixed = 0
    for r in names:
        m = re.match(r"(world-(?:train|railway|station))-(.+)\.html$", r[4] or "")
        if m and len(m.group(2)) > 60 and r[2] not in batched:
            r[4] = m.group(1) + "-" + m.group(2)[:60].strip("-") + ".html"; fixed += 1
    page = {r[2]: r[4] for r in names if r[4]}
    page.update(batched)
    used = set(page.values())
    cname = {c: v[0] for c, v in meta["countries"].items()}
    why, ok = Counter(), defaultdict(list)
    for q, (s, r) in rows.items():
        g = next((k for k, v in GROUPS.items() if s in v), None)
        if not g or not r[5] or q in page: continue
        d, dp = shard.get(q, {}), deep.get(q, {})
        name, cc = r[1], [c for c in r[2].split("|") if c != "ZZ"]
        im = d.get("img") or d.get("logo") or {}
        intro = re.sub(r"\s+", " ", re.sub(r"^(?:[A-Z][a-z]+ ){1,2}(?=The )", "", dp.get("x", ""))).strip()
        toks = [t for t in re.findall(r"[\w]+", name.lower()) if (len(t) >= 3 and t not in STOP) or t.isdigit()]
        if not im or not FREE.match(im.get("l", "") or ""): why["photo license not clearly free"] += 1; continue
        if len(intro) < 400 or not dp.get("u"): why["no English Wikipedia introduction of 400+ characters"] += 1; continue
        low = intro.lower()
        key = max(toks, key=len) if toks else ""
        if not toks or key not in low or sum(t in low for t in toks) < max(1, round(len(toks) * 0.6)):
            why["introduction doesn't name the record"] += 1; continue
        if len(d.get("f", {})) < 4: why["fewer than 4 Wikidata facts"] += 1; continue
        if not cc: why["no country"] += 1; continue
        if (re.fullmatch(r"[\d\s\-./]+", name) or len(name) > 90 or re.search(r"Category:|List of|disambiguation|^Q\d+$", name, re.I)):
            why["name is only a number or code, or not a name"] += 1; continue
        # the CMS cuts entry addresses at 60 characters: the batch collection's address is "world", so an entry's address
        # is "train-<name>-<qid>" (page world-train-<name>-<qid>.html, the same pattern as the first pages) and must fit
        kind = TYPE_SLUG[g][len("world-"):]
        room = 60 - len(kind) - len(q) - 2
        pg = TYPE_SLUG[g] + "-" + "-".join(x for x in (slug(name)[:room].strip("-"), q.lower()) if x) + ".html"
        if pg in used: why["address already used"] += 1; continue
        score = len(d.get("f", {})) * 2 + min(len(intro), 2400) / 200 + (3 if r[4] else 0) + min(len(dp.get("g", [])), 6)
        ok[g].append((score, q, pg))
    passed = sum(len(v) for v in ok.values())
    last = qa_old["batches"][-1] if qa_old["batches"] else None
    new_batch = None
    if passed and (start_next or not last):
        n = len(qa_old["batches"]) + 1
        room_left = 2000 - sum(1 for _ in batched)
        size = max(0, min(size, room_left))
        allc = sorted(((sc, g, q, pg) for g, xs in ok.items() for sc, q, pg in xs), reverse=True)[:size]
        out = {g: [] for g in GROUPS}
        for sc, g, q, pg in allc:
            s, r = rows[q]; d, dp = shard[q], deep[q]
            paras = [re.sub(r"\s+", " ", p).strip() for p in re.split(r"\n+", re.sub(r"^(?:[A-Z][a-z]+ ){1,2}(?=The )", "", dp["x"])) if p.strip()]
            out[g].append({"qid": q, "slug": pg[len(TYPE_SLUG[g]) + 1:-5], "page": pg, "set": s, "name": r[1], "cc": r[2].split("|"),
                           "country": ", ".join(cname.get(c, c) for c in r[2].split("|") if c != "ZZ"), "type": meta["types"][s][r[3]], "year": r[4],
                           "desc": d.get("d", ""), "lead": "\n".join(paras), "facts": d.get("f", {}), "img": d.get("img") or d.get("logo"),
                           "w": dp.get("u") or d.get("w", ""), "web": d.get("web", ""), "ll": d.get("ll"), "gallery": dp.get("g", [])[:6], "score": round(sc, 1)})
            page[q] = pg
        (W / f"batch/batch-{n:02d}.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        new_batch = {"n": n, "file": f"data/world/batch/batch-{n:02d}.json", "pages": {g: len(v) for g, v in out.items()}, "total": sum(len(v) for v in out.values()),
                     "min_score": round(min((x[0] for x in allc), default=0), 1)}
        qa_old["batches"].append(new_batch)
    for r in names: r[4] = page.get(r[2], r[4])
    save("names.json", names)
    save("paged.json", {r[2]: r[4] for r in names if r[4]})
    countries = load("countries.json")                        # country pages and lists link the new pages too
    for c in countries.values():
        for lst in c["top"].values():
            for r in lst:
                if page.get(r[0]) and r[4] != page[r[0]]: r[4] = page[r[0]]
    save("countries.json", countries)
    fam = load("famous.json")
    for g, xs in fam.items():
        for x in xs:
            if page.get(x["qid"]) and x["page"] != page[x["qid"]]: x["page"] = page[x["qid"]]
    save("famous.json", fam)
    qa = {"long_addresses_fixed": fixed, "search_index": len(names), "with_page": sum(1 for r in names if r[4]), "search_only": sum(1 for r in names if not r[4]),
          "candidates_checked": passed + sum(why.values()), "passed_qa": passed, "rejected": dict(why.most_common()),
          "passed_by_group": {g: len(v) for g, v in ok.items()}, "batches": qa_old["batches"]}
    qa_file.write_text(json.dumps(qa, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps(qa, indent=1, ensure_ascii=False))

if __name__ == "__main__":
    a = sys.argv[1:]
    main(int(a[a.index("--size") + 1]) if "--size" in a else 1500, "--next" in a)
