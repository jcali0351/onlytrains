"""Historic photographs from the Library of Congress for Only Trains records that have no picture: the Historic American
Buildings Survey and Historic American Engineering Record (HABS/HAER, collection "hh"; U.S. government work, no known
restrictions on publication). Input: data/loc-missing.txt (type|entry id|title, exported from the CMS). A survey is
accepted only when its title BEGINS with the record's full name (same words in the same order, "&" read as "and",
"rail road" as "railroad"), so a railroad gets a picture of its own bridge, depot or shop, never another company's.
Names of one or two ordinary words are skipped as too vague. Each match's photo goes to img/loc/<entry id>.jpg and its
details to data/loc-records.json, which tools/cms_loc_pictures.js uploads.   python tools/loc_records.py"""
import io, json, re, sys, time, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
UA = {"User-Agent": "OnlyTrainsBuilder/1.0 (public non-commercial rail site; https://github.com/jcali0351/onlytrains)"}
GENERIC = {"the", "of", "and", "railroad", "railway", "company", "trail", "state", "park", "museum", "rail", "line", "station",
           "center", "association", "society", "lines", "street", "electric", "terminal", "central", "northern", "southern",
           "eastern", "western", "valley", "river", "lake", "county", "north", "south", "east", "west", "new"}
SKIP_WORDS = {"trail", "greenway", "bikeway", "trailway", "path", "wheelway", "riverwalk"}   # trail names: drop these words


def norm(s):
    s = s.lower().replace("&", " and ").replace("’", "'").replace("'s ", "s ")
    s = re.sub(r"\brail road\b", "railroad", s)
    s = re.sub(r"\(.*?\)", " ", s)
    w = re.findall(r"[a-z0-9]+", s)
    if w and w[0] == "the": w = w[1:]
    return w


def get(url, raw=False):
    for i in range(12):
        try:
            r = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60)
            return r.read() if raw else json.load(r)
        except Exception as e:
            wait = 600 if "429" in str(e) else 8 * (i + 1)          # loc.gov blocks for minutes after too many requests
            print("  retry", e, "waiting", wait, flush=True); time.sleep(wait)
    return None


rows = [l.split("|", 2) for l in (ROOT / "data/loc-missing.txt").read_text(encoding="utf-8").splitlines() if l.strip()]
out_path = ROOT / "data/loc-records.json"
out = json.loads(out_path.read_text(encoding="utf-8")) if out_path.exists() else {}
done_path = ROOT / "data/loc-records-searched.json"
done = set(json.loads(done_path.read_text(encoding="utf-8"))) if done_path.exists() else set()
(ROOT / "img/loc").mkdir(parents=True, exist_ok=True)
by_name = {}
for typ, eid, title in rows:
    by_name.setdefault(" ".join(norm(title)), []).append((typ, eid, title))

for n, (name, recs) in enumerate(by_name.items(), 1):
    if name in done or all(r[1] in out for r in recs): continue
    typ = recs[0][0]
    want = name.split()
    if typ in ("5", "4"): want = [w for w in want if w not in SKIP_WORDS and w not in ("museum", "state")]
    want = [w for w in want if not re.fullmatch(r"\d{3,5}", w)] if typ == "1" else want
    if len([w for w in want if w not in GENERIC]) < (1 if typ == "21" and len(want) >= 3 else 2):
        done.add(name); continue                                   # too vague to tell apart from other places
    d = get("https://www.loc.gov/pictures/search/?" + urllib.parse.urlencode({"q": " ".join(want), "co": "hh", "fo": "json", "c": 50}))
    time.sleep(8)
    if d is None: continue                                         # refused: leave it for the next run
    hit = None
    for r in (d or {}).get("results", []):
        item = (r.get("links") or {}).get("item", "")
        if not re.search(r"/collection/hh/item/[a-z]{2}\d+/$", item): continue      # the survey itself
        t = norm(r.get("title", ""))
        if typ == "21":
            if t[:len(want)] != want: continue                                      # a railroad: the title begins with its full name
        else:                                                                       # a place: its name within the survey's name
            head = " " + " ".join(norm(",".join(r.get("title", "").split(",")[:3]))) + " "
            if " " + " ".join(want) + " " not in head: continue
        if typ == "1" and not re.search(r"locomotive|engine", r.get("title", "").lower()): continue
        img = (r.get("image") or {}).get("full", "")
        if not img: continue
        hit = {"item": item.replace("http://", "https://"), "title": r.get("title", "").strip(), "img": img,
               "date": r.get("created_published_date", ""), "call": r.get("call_number", "")}
        break
    if hit:
        data = get(hit["img"], raw=True)
        if data:
            try:
                im = Image.open(io.BytesIO(data)).convert("RGB")
            except Exception as e:
                print("  bad image", e); data = None
        if data:
            if im.width > 1280: im = im.resize((1280, round(im.height * 1280 / im.width)), Image.LANCZOS)
            for typ_, eid, title in recs:
                im.save(ROOT / f"img/loc/{eid}.jpg", "JPEG", quality=84, optimize=True, progressive=True)
                out[eid] = dict(hit, type=typ_, record=title, file=f"img/loc/{eid}.jpg", w=im.size[0], h=im.size[1])
            print(n, "/", len(by_name), recs[0][2], "->", hit["title"][:90], flush=True)
    done.add(name)
    if n % 10 == 0:
        out_path.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
        done_path.write_text(json.dumps(sorted(done)), encoding="utf-8")
out_path.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
done_path.write_text(json.dumps(sorted(done)), encoding="utf-8")
print(len(out), "records with a historic photograph", flush=True)
