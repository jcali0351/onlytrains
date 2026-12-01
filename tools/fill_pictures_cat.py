"""Second pass for records still without a photo after tools/fill_pictures.py: the record's own Wikimedia Commons category
(Wikidata P373, or "Category:<record name>" when that category exists and agrees with the name). Every file in it was
filed under that railroad, trail or museum by Commons editors, so it shows the right subject. Same rules as the first
pass: freely licensed JPEG/PNG photos at least 640 pixels wide, no logos, maps or drawings, credited with author and license.
    python tools/fill_pictures_cat.py   ->  adds to content/fill-pictures.json  (how: "commons category: ...")"""
import hashlib, json, re, sys, urllib.parse
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
ROOT = Path(__file__).resolve().parent.parent

# reuse the first pass's helpers without running its main loop
src = (ROOT / "tools/fill_pictures.py").read_text(encoding="utf-8").split("rows = json.loads", 1)[0]
ns = {"__file__": str(ROOT / "tools/fill_pictures.py")}
exec(compile(src, "fill_pictures.py", "exec"), ns)
get, license_of, agrees, NOT_PHOTO = ns["get"], ns["license_of"], ns["agrees"], ns["NOT_PHOTO"]

rows = json.loads((ROOT / "content/missing-pictures.json").read_text(encoding="utf-8"))
out_p = ROOT / "content/fill-pictures.json"
out = json.loads(out_p.read_text(encoding="utf-8")) if out_p.exists() else {}
todo = [r for r in rows if not (out.get(str(r[1])) or {}).get("file")]
# railroads carry their Wikidata id in data/railroads.json
rr = json.loads((ROOT / "data/railroads.json").read_text(encoding="utf-8"))["railroads"]
by_name = {re.sub(r"&amp;", "&", x["name"]).lower(): x["qid"] for x in rr}
todo = [r[:7] + [r[7] or by_name.get(re.sub(r"&amp;", "&", r[2]).lower(), "")] for r in todo]
print("records without a photo:", len(todo), flush=True)

# Commons categories from Wikidata, 50 at a time
qids = [r[7] for r in todo if r[7]]
cat_of = {}
for i in range(0, len(qids), 50):
    d = get("www.wikidata.org", {"action": "wbgetentities", "props": "claims|sitelinks", "ids": "|".join(qids[i:i + 50])})
    for q, ent in (d.get("entities") or {}).items():
        c = ((ent.get("claims") or {}).get("P373") or [{}])[0].get("mainsnak", {}).get("datavalue", {}).get("value")
        if not c:
            sl = (ent.get("sitelinks") or {}).get("commonswiki", {}).get("title", "")
            c = sl.split(":", 1)[1] if sl.startswith("Category:") else None
        if c: cat_of[q] = c
print("categories from Wikidata:", len(cat_of), flush=True)

found_n = 0
for n, (kind, eid, title, state, place, typ, marks, qid) in enumerate(todo):
    title = re.sub(r"&amp;", "&", title)
    cat = cat_of.get(qid)
    if not cat:
        d = get("commons.wikimedia.org", {"action": "query", "titles": "Category:" + title, "prop": "categoryinfo"})
        pg = (d.get("query", {}).get("pages") or [{}])[0]
        if not pg.get("missing") and (pg.get("categoryinfo") or {}).get("files", 0) > 0: cat = title
    if not cat or not agrees(title, cat): continue
    d = get("commons.wikimedia.org", {"action": "query", "list": "categorymembers", "cmtitle": "Category:" + cat, "cmtype": "file", "cmlimit": 40})
    files = [m["title"].split(":", 1)[1] for m in (d.get("query", {}).get("categorymembers") or [])]
    files = [f for f in files if re.search(r"\.(jpe?g|png)$", f, re.I) and not NOT_PHOTO.search(f)]
    lic = license_of(files[:20])
    for f in files:
        if f in lic:
            u = f.replace(" ", "_"); h = hashlib.md5(u.encode()).hexdigest(); q = urllib.parse.quote(u)
            orig = "https://upload.wikimedia.org/wikipedia/commons/" + h[0] + "/" + h[:2] + "/" + q
            out[str(eid)] = dict(lic[f], file=f, how="commons category: " + cat, orig=orig,
                                 url="https://upload.wikimedia.org/wikipedia/commons/thumb/" + h[0] + "/" + h[:2] + "/" + q + "/1280px-" + q)
            found_n += 1; break
    if n % 25 == 0:
        out_p.write_text(json.dumps(out, ensure_ascii=False, indent=0), encoding="utf-8")
        print(n, "/", len(todo), "found", found_n, flush=True)
out_p.write_text(json.dumps(out, ensure_ascii=False, indent=0), encoding="utf-8")
print("done: found", found_n, "more photos", flush=True)
