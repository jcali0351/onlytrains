"""The train shop's data and its artwork module (cms/shop.js, tools/shop-worker/store.js). Ported from Only Bridges.

  python tools/build_store.py            (add --no-printful to keep data/site/store/products.json as it is)

Writes
  data/site/store/catalog.json      the trains the shop sells designs of: [key, name, form, year, wheels, top speed km/h,
                                    operator, country, page, builder, place, electric unit 1/0], most famous first: the famous world trains
                                    (data/world/famous.json, trains with their own page) and the U.S. locomotive records
                                    (data/wd/stock.json). `form` is the drawing: steam, tank, diesel, cab, electric,
                                    highspeed, unit (multiple units, metros) or tram
  data/site/store/products.json     what can be ordered: each product's Printful variants (from Printful's public catalogue,
                                    with their cost to us) and our retail prices in cents
  cms/shop-art.js                   the artwork generator for the browser (window.OTART), from tools/store/art.src.js
  tools/shop-worker/store-art.js    the same generator for the Worker (export ART), which serves the print files Printful
                                    prints from: every design is drawn from the train's data, so nobody can put their own
                                    picture or words on a product
  tools/shop-worker/store-data.js   the catalogue and products the Worker trusts (prices never come from the browser)
The lettering is the Hershey stroke font (public domain; hersheytext's SVG fonts, MIT): lines, no font files needed.
"""
import html, json, os, re, sys, unicodedata, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "site", "store")
FONTDIR = os.path.join(ROOT, "tools", "store", "fonts")
SITE = "https://onlytrains.tenshisystems.com/"
UA = {"User-Agent": "OnlyTrainsBuilder/1.0 (https://onlytrains.tenshisystems.com)"}

# retail prices (cents) and the Printful variants: the same products and prices as the Only Bridges shop
SHIRT_COLORS = ["Black", "Navy", "Heather Midnight Navy", "Dark Grey Heather", "Forest", "Maroon", "Steel Blue", "Athletic Heather", "Natural", "White"]
SHIRT_SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL"]
SHIRT_PRICE = {"XS": 2900, "S": 2900, "M": 2900, "L": 2900, "XL": 2900, "2XL": 3100, "3XL": 3300, "4XL": 3500}
HOODIE_COLORS = ["Black", "Heather Navy", "Forest", "Maroon", "Athletic Heather", "White"]
HOODIE_PRICE = {"S": 4900, "M": 4900, "L": 4900, "XL": 4900, "2XL": 5100}
# the 2027 calendar: the customer's train on the cover, then twelve famous trains of every kind, one a month
CALENDAR = ["Q777026", "Q933916", "Q1070761", "Q597981", "Q928708", "Q129337", "Q591154", "Q838376", "Q957322", "Q7419492", "Q197658", "Q222769"]
PRODUCTS = [
    {"id": "tee", "name": "T-shirt", "pf": 71, "kind": "shirt", "blurb": "Bella + Canvas 3001: soft, lightweight 100% ring-spun cotton (heathers are blended), unisex fit, printed to order.", "file": "default"},
    {"id": "mug", "name": "Coffee mug", "pf": 19, "kind": "mug", "blurb": "White glossy ceramic, printed all the way around. Dishwasher and microwave safe.", "file": "default",
     "variants": [[1320, "11 oz", 1900], [4830, "15 oz", 2200]]},
    {"id": "mug-black", "name": "Black coffee mug", "pf": 300, "kind": "mug", "dark": True, "blurb": "Black glossy ceramic, printed all the way around. Dishwasher and microwave safe.", "file": "default",
     "variants": [[9323, "11 oz", 2200], [9324, "15 oz", 2500]]},
    {"id": "magnet", "name": "Fridge magnet", "pf": 656, "kind": "magnet", "blurb": "Die-cut vinyl magnet, cut to the shape of the design. Strong enough for a fridge, a car door or a filing cabinet.", "file": "default",
     "variants": [[16366, "3″ × 3″", 900], [16367, "4″ × 4″", 1100], [16465, "6″ × 6″", 1600]]},
    {"id": "poster", "name": "Poster", "pf": 1, "kind": "poster", "blurb": "Museum-quality enhanced matte paper, 189 g/m², printed with archival inks. Ships rolled in a tube.", "file": "default",
     "variants": [[1349, "12″ × 16″", 2900], [1, "18″ × 24″", 3900], [48500, "24″ × 32″", 5500]]},
    {"id": "framed", "name": "Framed poster", "pf": 2, "kind": "poster", "framed": True, "blurb": "The enhanced matte poster in a hardwood frame with shatterproof acrylic glass, ready to hang.", "file": "default",
     "variants": [[1350, "12″ × 16″ · Black frame", 6900], [10751, "12″ × 16″ · White frame", 6900], [15025, "12″ × 16″ · Red oak frame", 6900],
                  [3, "18″ × 24″ · Black frame", 9900], [10749, "18″ × 24″ · White frame", 9900], [15031, "18″ × 24″ · Red oak frame", 9900]]},
    {"id": "hoodie", "name": "Hoodie", "pf": 294, "kind": "hoodie", "art": "shirt", "blurb": "Bella + Canvas 3719: a soft, warm fleece pullover hoodie (cotton and polyester) with a front pouch pocket, unisex fit, printed to order.", "file": "default"},
    {"id": "ornament", "name": "Ornament", "pf": 881, "kind": "ornament", "art": "magnet", "styles": ["badge", "line"], "blurb": "A glossy ceramic circle ornament, printed on the front, with a gold ribbon for the tree. About 3 inches across.", "file": "default",
     "variants": [[22782, "Ceramic circle", 1600]]},
    {"id": "sticker", "name": "Sticker", "pf": 358, "kind": "sticker", "art": "magnet", "blurb": "A durable vinyl kiss-cut sticker, waterproof and scratch-resistant: laptops, water bottles, toolboxes.", "file": "default",
     "variants": [[10163, "3″ × 3″", 600], [10164, "4″ × 4″", 700], [10165, "5.5″ × 5.5″", 800]]},
    {"id": "canvas", "name": "Canvas print", "pf": 3, "kind": "canvas", "art": "poster", "blurb": "Gallery-wrapped canvas on a solid wood frame, about 1.25″ deep, ready to hang. Fade-resistant inks.", "file": "default",
     "variants": [[5, "12″ × 16″", 4900], [7, "18″ × 24″", 6900], [19316, "24″ × 32″", 9900]]},
    {"id": "puzzle", "name": "Jigsaw puzzle", "pf": 534, "kind": "puzzle", "art": "wide", "blurb": "A glossy cardboard jigsaw puzzle that comes in a white box: a rainy-day project for the whole family.", "file": "default",
     "variants": [[13431, "252 pieces", 3200], [13432, "520 pieces", 4200]]},
    {"id": "calendar", "name": "2027 calendar", "pf": 1656, "kind": "calendar", "art": "wide", "calendar": CALENDAR, "blurb": "Trains of the World 2027: your train on the cover, then twelve of the world's great trains, from Stephenson's Rocket to the Shinkansen, one a month. 10.8″ × 8.4″, semi-gloss, wire-bound to hang.", "file": "cover",
     "variants": [[52390, "10.8″ × 8.4″ wall calendar", 2500]]},
]

# famous steam classes whose wheel arrangement isn't written in the record
WHEELS = {"Q777026": "0-2-2", "Q933916": "4-8-8-4", "Q1070761": "4-6-2", "Q1081474": "4-2-0", "Q222769": "2-10-0", "Q7419492": "4-8-4"}
NICK = re.compile(r"big boy|3751|\b844\b|3985|\b611\b|\b765\b|4449|\b4501\b|\b1309\b|challenger|daylight|\b2926\b|\b4014\b|\b261\b|\b1522\b|\b2816\b|\b5629\b|\b3016\b", re.I)


def get(url):
    return json.load(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120))


def ascii_name(s):
    s = str(s or "").replace("Ø", "O").replace("ø", "o").replace("Æ", "AE").replace("æ", "ae").replace("ß", "ss").replace("Ł", "L").replace("ł", "l").replace("Đ", "D").replace("đ", "d").replace("ı", "i")
    s = s.replace("“", '"').replace("”", '"').replace("‘", "'").replace("’", "'").replace("–", "-").replace("—", "-")
    s = unicodedata.normalize("NFKD", s)
    return re.sub(r"\s+", " ", "".join(c for c in s if ord(c) < 128 and not unicodedata.combining(c))).strip()


def slugify(s):
    s = str(s).lower().replace("&", " and ")
    s = re.sub(r"['’]", "", s)
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")[:60].rstrip("-")
    return s


def form_of(t):
    """The drawing a train gets, from its type, description and name (lower case); None for things that aren't vehicles."""
    if re.search(r"maglev", t): return "highspeed"
    if re.search(r"tram|streetcar|light rail|trolley|cable car|tatra [kt]\d|citadis|combino|\bpcc\b|flexity|variobahn|\b71-\d", t): return "tram"
    if re.search(r"shinkansen|high-speed|high speed|\btgv|\bice\b|intercity-express|velaro|eurostar|\bave\b|frecciarossa|\betr\b|pendolino|acela|class 37[34]|class 395|sapsan|\bktx|\bcrh|fuxing|hexie|zefiro|avelia|talgo 350|thalys|x 2000|\bx2000|\bagv\b|automotrice|bullet train|hsr\b", t): return "highspeed"
    if re.search(r"steam|tender locomotive|tank locomotive|kriegslok|mallet|garratt|\bshay\b|heisler|climax|\b\d-\d{1,2}-\d", t):
        return "tank" if re.search(r"tank locomotive|saddle tank|\bshay\b|heisler|climax|geared|\b\d-\d{1,2}-\d{1,2}t\b", t) else "steam"
    if re.search(r"multiple unit|multiple-unit|railcar|railbus|\bdmu\b|\bemu\b|diesel train|trainset|\bstock\b|\bseries\b|class 1[5-9]\d\b|class [2-4]\d\d\b", t) and not re.search(r"locomotive|lokomotive", t): return "unit"
    if re.search(r"electro-diesel|electric-diesel|dual-mode locomotive", t) or (re.search(r"locomotive|lokomotive", t) and "electric" in t and "diesel" not in t): return "electric"
    if re.search(r"\b[fe]p?\d*-units?\b|\bcab unit|\bemd f[pt]?\d\b|\bemd e\d\b|alco pa\b|c-liner|streamlined diesel", t): return "cab"
    if re.search(r"diesel|road switcher|switcher|shunter|\bgp\d|\bsd\d|\bf40|genesis|charger|locomotive", t): return "diesel"
    if re.search(r"multiple unit|\bemu\b|\bdmu\b|railcar|railbus|subway|metro|underground|commuter|rapid transit|rolling stock|passenger|coach|bilevel|flirt|talent|desiro|coradia|electrostar|turbostar|monorail|train", t): return "unit"
    return None


def wheels_of(t):
    for m in re.finditer(r"(?<![\d-])(\d{1,2}(?:-\d{1,2}){2,3})(t?)\b", t, re.I):
        parts = [int(x) for x in m.group(1).split("-")]
        if parts[0] <= 6 and parts[-1] <= 6 and all(p <= 12 for p in parts) and any(p >= 2 for p in parts[1:-1]):
            return m.group(1) + ("T" if m.group(2) else "")
    return ""


def speed_of(s):
    m = re.search(r"(\d{2,3})\s*km/h", s or "")
    return int(m.group(1)) if m else 0


def fonts():
    """{sans, serif}: each {glyph: [advance, "x y x y;x y …"]} in font units (cap height 662, baseline 0, y up)."""
    out = {}
    for key, f in [("sans", "HersheySans1.svg"), ("serif", "HersheySerifMed.svg")]:
        s = open(os.path.join(FONTDIR, f), encoding="utf-8").read()
        g = {}
        for m in re.finditer(r"<glyph\s+([^>]*?)/>", s, re.S):
            a = dict(re.findall(r'([\w-]+)="([^"]*)"', m.group(1)))
            if "unicode" not in a: continue
            ch = html.unescape(a["unicode"])
            if len(ch) != 1: continue
            strokes = []
            for part in re.split(r"\s*M\s*", a.get("d", "")):
                nums = re.findall(r"-?[\d.]+", part)
                if len(nums) >= 4: strokes.append(" ".join(str(round(float(n))) for n in nums))
            g[ch] = [round(float(a.get("horiz-adv-x", 500))), ";".join(strokes)]
        out[key] = g
    return out


def live_pages():
    try:
        xml = urllib.request.urlopen(urllib.request.Request(SITE + "sitemap.xml", headers=UA), timeout=120).read().decode("utf-8")
        return set(re.findall(r"<loc>" + re.escape(SITE) + r"([^<]*)</loc>", xml))
    except Exception as e:
        print("sitemap:", e, file=sys.stderr); return None


def catalog():
    pages = live_pages()
    rows = []
    fam = json.load(open(os.path.join(ROOT, "data", "world", "famous.json"), encoding="utf-8"))["trains"]
    for x in fam:
        if x.get("set") not in ("stock", "locos"): continue
        name = ascii_name(x["name"])
        if len(name) < 3 or not re.search(r"[A-Za-z]{2}", name) or name == name.lower() or len(name) > 48: continue
        facts = x.get("facts") or {}
        t = " ".join([x.get("type") or "", facts.get("Type") or "", x.get("desc") or "", name]).lower()
        form = form_of(t)
        if not form: continue
        wh = WHEELS.get(x["qid"]) or (wheels_of(" ".join([x.get("desc") or "", x.get("lead") or ""])) if form in ("steam", "tank") else "")
        op = ascii_name(str(facts.get("Operated by") or "").split(",")[0])
        bd = ascii_name(str(facts.get("Built by") or "").split(",")[0])
        country = ascii_name(x.get("country") or "") if len(x.get("cc") or []) == 1 else ""
        page = x.get("page") or ""
        if pages is not None and page not in pages: page = ""
        rows.append((x.get("fame") or 0, [x["qid"], name, form, int(x.get("year") or 0), wh, speed_of(facts.get("Top speed")), op[:40], country[:40], page, bd[:48], "", 1 if form == "unit" and "electric" in t else 0]))
    us = json.load(open(os.path.join(ROOT, "data", "wd", "stock.json"), encoding="utf-8"))
    for x in us:
        name = ascii_name(x["label"])
        op = ascii_name(x.get("operator") or "")
        if re.match(r"caltrain locomotive", x.get("desc") or "", re.I):   # Caltrain's locomotives are named after the towns on the line
            name, op = 'Caltrain "' + name + '"', op or "Caltrain"
        if len(name) < 3 or len(name) > 60: continue
        t = " ".join([x.get("class") or "", x.get("kind") or "", x.get("desc") or "", name]).lower()
        form = form_of(t) or "diesel"
        wh = WHEELS.get(x["qid"]) or (wheels_of(x.get("desc") or "") if form in ("steam", "tank") else "")
        page = "locomotives-" + slugify(x["label"]) + ".html"
        if pages is not None and page not in pages:   # the CMS title may carry a nickname the label lacks ("... 4014 Big Boy")
            near = sorted(p for p in pages if p.startswith(page[:-5] + "-") and p.count("-") <= page.count("-") + 3)
            page = near[0] if len(near) == 1 else ""
        place = ascii_name(x.get("state") or x.get("place") or "")
        country = "Canada" if re.search(r"ontario|quebec|alberta|british columbia|manitoba|saskatchewan|nova scotia|new brunswick|yukon", place, re.I) else "United States"
        score = 16 if NICK.search(name) else (9 if form == "steam" and x.get("image") else 7)
        rows.append((score, [x["qid"], name, form, int(x.get("year") or 0), wh, 0, op[:40], country, page, ascii_name(x.get("builder") or "")[:48], place[:40], 0]))
    rows.sort(key=lambda r: -r[0])
    out, seen = [], set()
    for _, r in rows:
        if r[0] in seen: continue
        seen.add(r[0]); out.append(r)
    return out


def products():
    out = []
    for p in PRODUCTS:
        d = get("https://api.printful.com/products/%d" % p["pf"])["result"]
        cost = {v["id"]: float(v["price"]) for v in d["variants"]}
        q = {k: p[k] for k in p if k != "variants"}
        if p["id"] in ("tee", "hoodie"):
            names, prices = (SHIRT_COLORS, SHIRT_PRICE) if p["id"] == "tee" else (HOODIE_COLORS, HOODIE_PRICE)
            colors = []
            for c in names:
                vs = [v for v in d["variants"] if v["color"] == c and v["size"] in prices and v.get("in_stock", True)]
                if not vs: continue
                vs.sort(key=lambda v: SHIRT_SIZES.index(v["size"]))
                colors.append({"name": c, "hex": vs[0]["color_code"], "sizes": [[v["id"], v["size"], prices[v["size"]], float(v["price"])] for v in vs]})
            q["colors"] = colors
        else:
            q["variants"] = [[vid, label, price, cost.get(vid, 0)] for vid, label, price in p["variants"]]
            missing = [vid for vid, _, _ in p["variants"] if vid not in cost]
            if missing: raise SystemExit("missing Printful variants for %s %s" % (p["id"], missing))
        out.append(q)
    for q in out:   # never sell below cost: at least $5 over Printful's price before shipping ($3 for items costing under $3)
        rows = [s for c in q.get("colors", []) for s in c["sizes"]] + q.get("variants", [])
        for r in rows:
            if r[2] < r[3] * 100 + (300 if r[3] < 3 else 500): raise SystemExit("price too low: %s %s" % (q["id"], r))
    return out


def modules(font):
    src = open(os.path.join(ROOT, "tools", "store", "art.src.js"), encoding="utf-8").read()
    fj = json.dumps(font, separators=(",", ":"))
    head = "/* Only Trains shop artwork, built by tools/build_store.py from tools/store/art.src.js: edit that file, not this one. */\n"
    open(os.path.join(ROOT, "cms", "shop-art.js"), "w", encoding="utf-8", newline="\n").write(head + "(function () {\n" + src + "\nwindow.OTART = makeArt(" + fj + ");\n})();\n")
    os.makedirs(os.path.join(ROOT, "tools", "shop-worker"), exist_ok=True)
    open(os.path.join(ROOT, "tools", "shop-worker", "store-art.js"), "w", encoding="utf-8", newline="\n").write(head + src + "\nexport const ART = makeArt(" + fj + ");\n")


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    font = fonts()
    print("font glyphs:", {k: len(v) for k, v in font.items()})
    cat = catalog()
    keys = {c[0] for c in cat}
    for q in CALENDAR:
        if q not in keys: raise SystemExit("calendar train missing from the catalogue: " + q)
    json.dump(cat, open(os.path.join(OUT, "catalog.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    from collections import Counter
    print("catalog:", len(cat), Counter(c[2] for c in cat).most_common(), "with pages:", sum(1 for c in cat if c[8]))
    if "--no-printful" not in sys.argv:
        pr = products()
        json.dump(pr, open(os.path.join(OUT, "products.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
        print("products:", [(p["id"], len(p.get("variants") or p.get("colors"))) for p in pr])
    modules(font)
    open(os.path.join(ROOT, "tools", "shop-worker", "store-data.js"), "w", encoding="utf-8", newline="\n").write(
        "/* Built by tools/build_store.py. */\nexport const CATALOG = " + json.dumps(cat, ensure_ascii=False, separators=(",", ":")) +
        ";\nexport const PRODUCTS = " + open(os.path.join(OUT, "products.json"), encoding="utf-8").read() + ";\n")
    print("modules written")
