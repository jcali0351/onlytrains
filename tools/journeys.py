"""Great rail journeys: a hand-picked list of scenic routes worldwide, filled in from Wikidata and Wikipedia.
    python tools/journeys.py   (after tools/world_more.py)  ->  data/world/journeys.json (scenic routes first, then the rest)

Each route is found on Wikidata by its English name; its ends come from its terminus stations (P1427/P1444 for trains,
P559 for lines) and, when Wikidata links the line's shape on Commons (P3896, Data:*.map), the real route is kept as a line.
Booking goes to the operator's own website; Only Trains sells nothing."""
import json, re, sys, time, urllib.parse
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import wd_world as W

SCENIC = [  # (English name on Wikidata, what makes it special)
    ("Glacier Express", "The 'slowest express in the world' crosses 291 bridges and the Oberalp Pass between Zermatt and St. Moritz."),
    ("Bernina Express", "Over the Bernina Pass and the Brusio spiral viaduct, from the Alps down to palm trees in Tirano."),
    ("GoldenPass Line", "Lake Geneva to Lake Lucerne through the Bernese Oberland."),
    ("Rocky Mountaineer", "Daylight-only luxury trains through the Canadian Rockies."),
    ("The Canadian", "Four days and nights across Canada, Toronto to Vancouver."),
    ("California Zephyr", "Chicago to the Bay Area over the Rockies and the Sierra Nevada."),
    ("Coast Starlight", "Seattle to Los Angeles along the Cascades and the Pacific."),
    ("Empire Builder", "Chicago to the Pacific Northwest along Glacier National Park."),
    ("Indian Pacific", "Sydney to Perth across the dead-straight Nullarbor Plain."),
    ("The Ghan", "Adelaide to Darwin through Australia's red centre."),
    ("TranzAlpine", "Across New Zealand's Southern Alps, Christchurch to Greymouth."),
    ("Trans-Siberian Railway", "Moscow to Vladivostok: 9,289 km, the longest railway line in the world."),
    ("Flåm Line", "One of the steepest standard-gauge railways anywhere, down to the Aurlandsfjord."),
    ("Bergen Line", "Oslo to Bergen over the Hardangervidda plateau, Northern Europe's highest main line."),
    ("West Highland Line", "Glasgow to Mallaig over the Glenfinnan Viaduct."),
    ("Settle–Carlisle line", "The Ribblehead Viaduct and the Yorkshire Dales."),
    ("Durango and Silverton Narrow Gauge Railroad", "Steam up the Animas River canyon in Colorado."),
    ("Cumbres and Toltec Scenic Railroad", "America's highest narrow-gauge steam railroad."),
    ("Darjeeling Himalayan Railway", "The 'Toy Train' climbs loops and zigzags to Darjeeling; a World Heritage Site."),
    ("Nilgiri Mountain Railway", "India's only rack railway, up to Ooty through tea country."),
    ("Kalka–Shimla railway", "864 bridges and 102 tunnels up to the old summer capital of British India."),
    ("Qinghai–Tibet railway", "The highest railway in the world, over the Tanggula Pass at 5,072 m."),
    ("Chihuahua al Pacífico", "El Chepe through Mexico's Copper Canyon."),
    ("Belmond Hiram Bingham", "The luxury train to Machu Picchu."),
    ("Belmond Andean Explorer", "Peru's high Andes, from Cusco to Lake Titicaca."),
    ("Blue Train", "South Africa's classic luxury train, Pretoria to Cape Town."),
    ("Eastern & Oriental Express", "Through the Malay Peninsula and Thailand."),
    ("Semmering railway", "The first mountain railway in Europe, a World Heritage Site in Austria."),
    ("Black Forest Railway", "Thirty-nine tunnels through Germany's Black Forest."),
    ("Linha do Douro", "Along the vineyards of Portugal's Douro valley."),
    ("The Jacobite (train)", "Steam over the Glenfinnan Viaduct between Fort William and Mallaig."),
    ("Snowdon Mountain Railway", "A rack railway to the top of Wales."),
    ("Manitou and Pike's Peak Railway", "The highest cog railway in North America."),
    ("White Pass and Yukon Route", "The Klondike gold rush route over White Pass."),
    ("Kurobe Gorge Railway", "A narrow-gauge line deep into one of Japan's steepest gorges."),
    ("Hakone Tozan Line", "Japan's mountain railway with switchbacks and hydrangeas."),
    ("Seven Stars in Kyushu", "Japan's first luxury cruise train."),
    ("Ferrocarril Central Andino", "Once the highest railway in the world, Lima into the Andes."),
    ("Albula Railway", "Spiral tunnels and the Landwasser Viaduct: part of a World Heritage railway landscape."),
]

def search(name):
    d = W.get("https://www.wikidata.org/w/api.php?" + urllib.parse.urlencode({"action": "wbsearchentities", "search": name, "language": "en", "limit": 5, "type": "item", "format": "json"}))
    for r in d.get("search", []):
        if re.search(r"rail|train|line|express|cog|funicular|tourist|luxury", (r.get("description") or "") + " " + r.get("label", ""), re.I):
            return r["id"]
    return None          # nothing railway-like by that name: better no route than the wrong one

pt = lambda v: (lambda m: [round(float(m.group(2)), 4), round(float(m.group(1)), 4)] if m else None)(re.match(r"Point\(([-\d.]+) ([-\d.]+)\)", v or ""))
out = []
for name, why in SCENIC:
    q = search(name); time.sleep(0.3)
    if not q: print("  not found:", name); continue
    rows = W.sparql(f"""SELECT ?p ?s ?sl ?c ?own ?shape ?img ?web ?art ?ol ?ow ?desc WHERE {{
      OPTIONAL {{ VALUES ?p {{ wdt:P1427 wdt:P1444 wdt:P559 }} wd:{q} ?p ?s . ?s wdt:P625 ?c . OPTIONAL {{ ?s rdfs:label ?sl FILTER(LANG(?sl) = "en") }} }}
      OPTIONAL {{ wd:{q} wdt:P625 ?own }} OPTIONAL {{ wd:{q} wdt:P3896 ?shape }} OPTIONAL {{ wd:{q} wdt:P18 ?img }} OPTIONAL {{ wd:{q} wdt:P856 ?web }}
      OPTIONAL {{ wd:{q} schema:description ?desc FILTER(LANG(?desc) = "en") }}
      OPTIONAL {{ ?art schema:about wd:{q} ; schema:isPartOf <https://en.wikipedia.org/> }}
      OPTIONAL {{ wd:{q} wdt:P137 ?o . ?o wdt:P856 ?ow . OPTIONAL {{ ?o rdfs:label ?ol FILTER(LANG(?ol) = "en") }} }} }}""")
    ends, shape, img, web, art, op, opw, desc, own = [], "", "", "", "", "", "", "", None
    for b in rows:
        v = lambda k: b.get(k, {}).get("value", "")
        if v("c") and (v("sl"), pt(v("c"))) not in ends: ends.append((v("sl"), pt(v("c"))))
        own = own or pt(v("own"))
        shape = shape or v("shape"); img = img or v("img"); web = web or v("web"); art = art or v("art"); desc = desc or v("desc")
        if v("ow").startswith("https://") and not opw: op, opw = v("ol"), v("ow")
    line = None
    if shape:
        title = urllib.parse.unquote(shape.rsplit("/", 1)[-1]).replace("Data:", "")
        d = W.get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({"action": "query", "prop": "revisions", "rvprop": "content", "rvslots": "main", "titles": "Data:" + title, "format": "json", "formatversion": 2}))
        try:
            geo = json.loads(d["query"]["pages"][0]["revisions"][0]["slots"]["main"]["content"])["data"]
            coords = []
            for f in geo.get("features", [geo]):
                g = f.get("geometry", f)
                parts = g["coordinates"] if g.get("type") == "MultiLineString" else [g["coordinates"]] if g.get("type") == "LineString" else []
                for part in parts: coords.append([[round(c[0], 3), round(c[1], 3)] for c in part[::max(1, len(part) // 300)]])
            line = coords or None
        except Exception as e:
            print("  shape failed", name, str(e)[:60])
    if len(ends) < 2 and not line and own: ends = [("", own)]          # no ends recorded: one pin where it is
    if not ends and not line:
        print("  no route on Wikidata:", name, q); continue
    lead = ""
    if art:
        t = urllib.parse.unquote(art.rsplit("/wiki/", 1)[1])
        d = W.get("https://en.wikipedia.org/w/api.php?" + urllib.parse.urlencode({"action": "query", "prop": "extracts", "exintro": 1, "explaintext": 1, "exsentences": 3, "redirects": 1, "titles": t, "format": "json", "formatversion": 2}))
        lead = re.sub(r"\s*\([^()]*\)", "", ((d.get("query", {}).get("pages") or [{}])[0].get("extract") or "").strip())
    file = W.file_of(img) if img else ""
    cm = W.commons([file]).get(file, ["", ""]) if file else ["", ""]
    out.append({"qid": q, "name": name, "why": why, "from": ends[0][0] if ends else "", "to": ends[-1][0] if len(ends) > 1 else "",
                "a": ends[0][1] if ends else None, "b": ends[-1][1] if len(ends) > 1 else None, "line": line, "lead": lead[:700] or desc,
                "img": {"p": W.thumbpath(file), "a": cm[0], "l": cm[1]} if file else None, "w": art, "book": opw or web, "operator": op, "scenic": True})
    print("+", name, q, "ends:", len(ends), "shape:", bool(line), flush=True)
    time.sleep(0.5)

p = W.OUT / "journeys.json"
rest = [dict(j, scenic=False) for j in (json.loads(p.read_text(encoding="utf-8")) if p.exists() else []) if j["qid"] not in {x["qid"] for x in out} and not j.get("scenic")]
p.write_text(json.dumps(out + rest, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(len(out), "scenic journeys,", len(rest), "more named trains")
