"""The Rolling Stock Photo Database: photos of freight cars, passenger cars and cabooses from around the world, from
Wikimedia Commons (every photo freely licensed and credited), sorted by kind of car.
    python tools/rolling_stock.py      ->  data/rollingstock/index.json, data/rollingstock/<kind>.json

For each kind, the files in its Commons categories and their subcategories (to depth 3, never models, stamps, drawings
or toys) with, for each photo:
  f  file name on Commons           t  title (the file name, tidied)     d  the photographer's description (short)
  y  year taken (EXIF or the file's date)   a  author   l  license      c  country (from the categories)
  o  railway or owner (from categories such as "Cabooses of the Union Pacific Railroad")
  n  reporting mark and number when the title or description gives one (e.g. "UP 25820", "BNSF 534120")
  g  [lat, lon] where it was taken, when the camera recorded it        k  other kinds it also belongs to
Answers are cached in data/world/.cache/stock (a rerun only asks for what is missing)."""
import hashlib, json, re, time, urllib.parse, urllib.request
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data/rollingstock"; OUT.mkdir(parents=True, exist_ok=True)
CACHE = ROOT / "data/world/.cache/stock"; CACHE.mkdir(parents=True, exist_ok=True)
UA = {"User-Agent": "OnlyTrainsBuilder/1.0 (https://onlytrains.tenshisystems.com; open railway database)"}
CAP = 1500         # photos gathered per kind before choosing
KEEP = 400         # photos kept per kind: the best described, at most two from any one series, spread across owners
PER = 30           # files taken from any one category, so every railway's and country's category gets a turn
FREE = re.compile(r"^(cc0|cc[ -]by|public domain|pd|attribution|no restrictions|copyrighted free use|gfdl|fal)", re.I)
NOT_FREE = re.compile(r"\bnc\b|\bnd\b|non-?commercial|fair use", re.I)
SKIP_CAT = re.compile(r"model|stamp|drawing|diagram|toy|lego|thomas the tank|troublesome|holocaust|in art\b|painting|postcard|plan\b|"
                      r"scale|miniature|garden railway|navigational|templates|logos|liveries|wrecks|accidents|derail|by view|by perspective", re.I)
SKIP_FILE = re.compile(r"\.(svg|gif|tif|tiff|pdf|djvu|webm|ogv)$|model|diagram|drawing|plan|map\b|logo|stamp|toy|lego|scale", re.I)

KINDS = [  # id, name, Commons categories
 ("cabooses", "Cabooses", ["Cabooses", "Preserved cabooses", "Bay window cabooses", "Cupola cabooses", "Transfer cabooses"]),
 ("brake-vans", "Brake vans and guard's vans", ["Brake vans", "Railway brake vans of Great Britain", "Railway brake vans of Australia", "Railway brake vans of France"]),
 ("boxcars", "Boxcars and covered wagons", ["Boxcars", "Covered railway wagons", "Railway wagons with opening roof"]),
 ("refrigerator-cars", "Refrigerator cars", ["Refrigerator railway wagons"]),
 ("covered-hoppers", "Covered hoppers and silo wagons", ["Covered hopper railway cars of the United States", "Silo railway wagons", "Cement railway wagons by country"]),
 ("hoppers", "Open hoppers and coal cars", ["Hopper railway wagons", "Coal railway wagons", "Coal hopper cars in the United States"]),
 ("gondolas", "Gondolas and open wagons", ["Gondola cars", "Open railway wagons"]),
 ("tank-cars", "Tank cars", ["Tank railway wagons", "Tank railway wagons of the United States"]),
 ("flatcars", "Flatcars", ["Flat railway wagons", "Bulkhead flatcars", "Flatcars of the United States", "Low loader railway wagons", "Timber railway wagons", "Pipes railway wagons"]),
 ("centerbeams", "Centerbeam flatcars", ["Centerbeam flatcars"]),
 ("coil-cars", "Coil steel cars", ["Coil railway wagons", "Coil steel cars of the United States"]),
 ("well-cars", "Well cars and container flats", ["Well cars", "Container railway wagons", "Container railway cars of the United States"]),
 ("autoracks", "Autoracks and car carriers", ["Motor car transporter wagons", "Autoracks of the United States"]),
 ("stock-cars", "Stock cars and cattle wagons", ["Stock cars", "Cattle railway wagons", "Stock cars of the United States"]),
 ("schnabel", "Schnabel cars and heavy-load wagons", ["Schnabel cars", "Special wagons"]),
 ("ore-and-dump", "Ore cars, dump cars and mining cars", ["Dump cars", "Mining railway vehicles", "Ladle cars", "Torpedo wagons"]),
 ("logging-cars", "Logging cars", ["Logging rail vehicles", "Logging railway cars of the United States"]),
 ("coaches", "Passenger coaches", ["Railway coaches by country", "Compartment coaches", "Corridor coaches", "Open railway coaches", "UIC standard coaches", "Wooden railway coaches", "Clerestory carriages"]),
 ("bilevel", "Double-deck and bilevel coaches", ["Double-decker railway coaches", "Gallery carriages"]),
 ("sleeping-cars", "Sleeping cars", ["Sleeping cars"]),
 ("dining-cars", "Dining cars", ["Dining cars"]),
 ("observation-cars", "Observation cars", ["Observation cars"]),
 ("dome-cars", "Dome cars", ["Dome cars"]),
 ("baggage-cars", "Baggage cars and combines", ["Baggage cars", "Combine cars"]),
 ("mail-cars", "Mail and railway post office cars", ["Postal rail vans", "Railway post offices", "Postal railway wagons"]),
 ("cab-cars", "Cab cars and driving trailers", ["Driving railway coaches"]),
 ("narrow-gauge-cars", "Narrow gauge cars", ["Narrow gauge coaches", "Narrow gauge freight cars"]),
 ("work-equipment", "Maintenance-of-way cars", ["Maintenance of way equipment"]),
 ("snowplows", "Rotary and wedge snowplows", ["Rotary snowplows"]),
 ("special-cars", "Special-purpose cars", ["Generator cars", "Medical rail cars", "Transformer cars", "Prison railway wagons", "Steam generator cars", "Fish cars", "Beer wagons"]),
]

def api(p):
    q = urllib.parse.urlencode(dict(p, format="json", formatversion=2))
    key = CACHE / (hashlib.md5(q.encode()).hexdigest() + ".json")
    if key.exists(): return json.loads(key.read_text(encoding="utf-8"))
    for i in range(6):
        try:
            d = json.load(urllib.request.urlopen(urllib.request.Request("https://commons.wikimedia.org/w/api.php?" + q, headers=UA), timeout=90))
            key.write_text(json.dumps(d), encoding="utf-8"); time.sleep(0.2)
            return d
        except Exception as e:
            print("  retry", str(e)[:80], flush=True); time.sleep(8 * (i + 1))
    return {}
def clean(s): return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", s or "")).strip()

COUNTRIES = [v[0] for v in json.loads((ROOT / "data/world/meta.json").read_text(encoding="utf-8"))["countries"].values()] + ["United Kingdom", "England", "Scotland", "Wales", "United States", "Czech Republic", "South Korea"]
COUNTRIES = sorted(set(COUNTRIES), key=len, reverse=True)
def country_of(cats):
    for c in cats:
        for n in COUNTRIES:
            if re.search(r"\b(of|in) (the )?" + re.escape(n) + r"\b", c):
                if n == "Georgia" and not re.search(r"Georgia \(country\)", c): continue      # usually the US state
                return {"England": "United Kingdom", "Scotland": "United Kingdom", "Wales": "United Kingdom", "Great Britain": "United Kingdom"}.get(n, n)
    if any(re.search(r"United States|\bUS\b|Railroad\b", c) for c in cats): return "United States"
    return ""
NOT_OWNER = set(COUNTRIES) | {"Great Britain", "England", "Scotland", "Wales", "Europe", "North America", "Asia", "Africa", "China", "Queensland",
             "New South Wales", "Victoria", "Tasmania", "Western Australia", "South Australia", "Bavaria", "Ontario", "Quebec", "British Columbia",
             "Alberta", "California", "Japan", "Taiwan"}
def owner_of(cats):
    for c in cats:
        m = re.search(r"\b(?:cars|cabooses|wagons|vans|coaches|stock|hoppers|boxcars|flatcars|gondolas|cars) of (?:the )?(.+)$", c, re.I)
        if m:
            o = m.group(1).strip()
            o = re.sub(r"^the ", "", o)
            if o in NOT_OWNER or re.match(r"^\d|^WW\d", o) or len(o) >= 60: continue
            if any(o.startswith(n + " ") or o.startswith(n + "(") for n in NOT_OWNER): continue      # "France VB 2N", "United Kingdom (bogie)": a place and a type
            if re.search(r"\bused as\b|\b(by|in|at) [a-z]", o): continue
            return o
    return ""
MARK = re.compile(r"\b([A-Z]{2,4}X?)[ _-]?#?(\d{3,7})\b")
def number_of(*texts):
    for t in texts:
        m = MARK.search(t or "")
        if m and m.group(1) not in ("CC", "BY", "SA", "IMG", "DSC", "DSCN", "JPG", "PICT", "IMGP", "GFDL", "NHL", "USA", "GDR", "DDR", "EXIF"): return m.group(1) + " " + m.group(2)
    return ""

def files_in(cat, depth, seen_cats, out, limit):
    if len(out) >= limit or cat in seen_cats or SKIP_CAT.search(cat): return
    seen_cats.add(cat)
    cont = {}; mine = 0
    while len(out) < limit and mine < PER:
        d = api(dict({"action": "query", "generator": "categorymembers", "gcmtitle": "Category:" + cat, "gcmtype": "file", "gcmlimit": 50,
                      "prop": "imageinfo|categories", "iiprop": "extmetadata|size|mime", "clshow": "!hidden", "cllimit": "max",
                      "iiextmetadatafilter": "Artist|LicenseShortName|ImageDescription|DateTimeOriginal|DateTime|GPSLatitude|GPSLongitude"}, **cont))
        for p in (d.get("query") or {}).get("pages", []):
            if p["title"] in out: continue
            ii = (p.get("imageinfo") or [{}])[0]; m = ii.get("extmetadata") or {}
            if ii.get("mime") not in ("image/jpeg", "image/png") or ii.get("width", 0) < 800 or SKIP_FILE.search(p["title"]): continue
            lic = clean((m.get("LicenseShortName") or {}).get("value"))
            if not FREE.search(lic) or NOT_FREE.search(lic): continue
            cats = [c["title"][9:] for c in p.get("categories", [])]
            if any(SKIP_CAT.search(c) for c in cats): continue
            out[p["title"]] = (ii, m, cats + [cat]); mine += 1
            if mine >= PER: break
        if "continue" not in d: break
        cont = d["continue"]
    if depth <= 0: return
    d = api({"action": "query", "list": "categorymembers", "cmtitle": "Category:" + cat, "cmtype": "subcat", "cmlimit": 500})
    for s in (d.get("query") or {}).get("categorymembers", []):
        files_in(s["title"][9:], depth - 1, seen_cats, out, limit)

SINGULAR = {"cabooses": "caboose", "brake-vans": "brake van", "boxcars": "boxcar", "refrigerator-cars": "refrigerator car", "covered-hoppers": "covered hopper",
            "hoppers": "hopper car", "gondolas": "gondola", "tank-cars": "tank car", "flatcars": "flatcar", "centerbeams": "centerbeam flatcar",
            "coil-cars": "coil car", "well-cars": "well car", "autoracks": "autorack", "stock-cars": "stock car", "schnabel": "heavy-load car",
            "ore-and-dump": "ore car", "logging-cars": "logging car", "coaches": "passenger coach", "bilevel": "bilevel coach", "sleeping-cars": "sleeping car",
            "dining-cars": "dining car", "observation-cars": "observation car", "dome-cars": "dome car", "baggage-cars": "baggage car", "mail-cars": "mail car",
            "cab-cars": "cab car", "narrow-gauge-cars": "narrow gauge car", "work-equipment": "maintenance-of-way car", "snowplows": "snowplow", "special-cars": "special car"}
index, where = [], defaultdict(list)
for kid, name, cats in KINDS:
    out, seen_cats = {}, set()
    for c in cats: files_in(c, 3, seen_cats, out, CAP)
    rows = []
    for title, (ii, m, cats) in out.items():
        f = title.split(":", 1)[1]
        desc = clean((m.get("ImageDescription") or {}).get("value"))
        date = clean((m.get("DateTimeOriginal") or m.get("DateTime") or {}).get("value"))
        y = (re.search(r"\b(18[3-9]\d|19\d\d|20[0-2]\d)\b", date) or re.search(r"\b(18[3-9]\d|19\d\d|20[0-2]\d)\b", f) or [None, ""])[1]
        lat, lon = clean((m.get("GPSLatitude") or {}).get("value")), clean((m.get("GPSLongitude") or {}).get("value"))
        t = re.sub(r"\.(jpe?g|png)$", "", f, flags=re.I).replace("_", " ")
        t = re.sub(r"\s*\(\d{6,}\)\s*$|\s*-\s*geograph\.org\.uk\s*-\s*\d+$|\s*-\s*Flickr\s*-\s*.*$|\s*\bIMG[_ -]?\d+\b|\s*\bDSC[NF]?[_ -]?\d+\b|\s*\bP\d{6,}\b|^\d{2,5}[\s_-]+", "", t, flags=re.I).strip(" -_,.\"'")
        t = re.sub(r"\s{2,}", " ", t)
        o0 = owner_of(cats)
        if len(re.findall(r"[A-Za-z]{3,}", t)) < 2:       # a camera number, not a title: say what it shows
            t = " ".join(x for x in [o0 or country_of(cats), SINGULAR.get(kid, name)] if x)
        r = {"f": f, "t": t[:110], "a": clean((m.get("Artist") or {}).get("value"))[:80] or "Unknown", "l": clean((m.get("LicenseShortName") or {}).get("value"))}
        if desc and desc.lower() != t.lower(): r["d"] = desc[:260]
        if y: r["y"] = int(y)
        c = country_of(cats);  o = owner_of(cats); n = number_of(t, desc)
        if c: r["c"] = c
        if o: r["o"] = o
        if n: r["n"] = n
        try:
            if lat and lon: r["g"] = [round(float(lat), 4), round(float(lon), 4)]
        except ValueError: pass
        rows.append(r)
    # the best described first; at most two photos from any one series (same author and same title words); then spread
    # across owners and countries so no single railway or photographer fills the page
    score = lambda r: bool(r.get("o")) + bool(r.get("y")) + bool(r.get("d")) + bool(r.get("c")) + bool(r.get("n")) + bool(r.get("g"))
    rows.sort(key=lambda r: (-score(r), r["t"]))
    series, kept = defaultdict(int), []
    for r in rows:
        k = r["a"][:20] + "|" + re.sub(r"[^a-z]+", "", r["t"].lower())[:18]
        if series[k] >= 2: continue
        series[k] += 1; kept.append(r)
    groups = defaultdict(list)
    for r in kept: groups[r.get("o") or r.get("c") or ""].append(r)
    order, rows = sorted(groups, key=lambda g: (-len(groups[g]), g)), []
    while len(rows) < KEEP and any(groups.values()):
        for g in order:
            if groups[g] and len(rows) < KEEP: rows.append(groups[g].pop(0))
    for r in rows: where[r["f"]].append(kid)
    (OUT / (kid + ".json")).write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    countries = sorted({r["c"] for r in rows if r.get("c")})
    index.append({"id": kid, "name": name, "count": len(rows), "countries": countries, "owners": len({r["o"] for r in rows if r.get("o")}),
                  "cover": rows[0]["f"] if rows else ""})
    print(kid, len(rows), "photos,", len(countries), "countries", flush=True)
# a photo in several kinds lists the others
for kid, name, cats in KINDS:
    p = OUT / (kid + ".json"); rows = json.loads(p.read_text(encoding="utf-8"))
    for r in rows:
        k = [x for x in where[r["f"]] if x != kid]
        if k: r["k"] = k
    p.write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
(OUT / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=1), encoding="utf-8")
print("total photos:", sum(k["count"] for k in index))
