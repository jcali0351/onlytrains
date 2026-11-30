"""Railcams: live railway cameras around the world that are streaming on YouTube right now.
    python tools/railcams.py   ->  data/railcams.json   (tools/cms_world.js puts it in the template as railcams.json)

Reads Virtual Railfan's live streams and YouTube's "live now" search results for railway cameras in a list of
countries, keeps only streams that are live at this moment and look like fixed railway cameras (not replays, games,
train-sim or cab-ride videos), and records the video, its title and the channel. The page embeds each stream with
YouTube's own privacy-enhanced player (youtube-nocookie.com), so the cameras' owners keep their views, ads and
terms. Live streams end and new ones start: rerun this now and then (24/7 cameras usually keep their video for months)."""
import json, re, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
H = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)", "Accept-Language": "en-US,en;q=0.8"}
LIVE_FILTER = "EgJAAQ%3D%3D"   # YouTube search filter: Live
QUERIES = [  # (search words, country code, country)
    ("live train camera Japan", "JP", "Japan"), ("鉄道 ライブカメラ", "JP", "Japan"), ("新幹線 ライブカメラ", "JP", "Japan"),
    ("railcam live Netherlands trein", "NL", "Netherlands"), ("live zug kamera Deutschland bahn", "DE", "Germany"),
    ("live train cam Switzerland SBB", "CH", "Switzerland"), ("live railway camera UK station", "GB", "United Kingdom"),
    ("live train camera Norway jernbane", "NO", "Norway"), ("live train camera Sweden tåg", "SE", "Sweden"),
    ("live train camera Australia", "AU", "Australia"), ("live train camera Canada CN CPKC", "CA", "Canada"),
    ("live train camera India railway", "IN", "India"), ("live train camera Austria ÖBB", "AT", "Austria"),
    ("live train camera Czech vlak", "CZ", "Czechia"), ("live train camera Poland pociąg", "PL", "Poland"),
    ("live train camera Italy treni", "IT", "Italy"), ("live train camera France SNCF", "FR", "France"),
    ("live train cam USA railroad", "US", "United States"),
]
NOT_CAM = re.compile(r"運行位置|運行実況|first person|model train|harbour|airport|ski|port du|terremot|train sim|simulator|tsw|roblox|minecraft|game|cab ride|driver'?s view|front view|cab view|replay|highlights|compilation|asmr|lofi|lo-fi|music|radio only|scanner only|model railway|model railroad|ho scale|n scale|lego", re.I)
IS_CAM = re.compile(r"live|ライブ|カメラ|cam|kamera|webcam", re.I)
RAIL = re.compile(r"train|rail|station|bahn|zug|trein|spoor|tåg|vlak|nádraží|pociąg|treni|tren|tram|subway|metro\b|amtrak|bnsf|uprr|cpkc|csx|\bns\b|depot|junction|yard|sub\b|鉄道|駅|新幹線|線|電車|列車|貨物", re.I)
US_STATES = "Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming"
US_CODES = "AL|AK|AZ|AR|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY"
PLACES = [  # (pattern in the title or channel, code, country): the first that matches wins
    (r"Canada|British Columbia|Ontario|Alberta|Saskatchewan|Manitoba|Quebec|Québec|Nova Scotia|New Brunswick", "CA", "Canada"),
    (r"\bUSA\b|\bU\.S\.|" + US_STATES + r"|, (" + US_CODES + r"|CA)\b|#steelhighway|Steel Highway|Tehachapi|Cajon", "US", "United States"),
    (r"[぀-ヿ]|Japan|Tokyo|Osaka|Nagoya|Shinkansen|Sapporo|Yokohama", "JP", "Japan"),
    (r"\bUK\b|England|Scotland|Wales|Yorkshire|Network Rail|Railcam UK|Somerset|Devon|Isle of Wight|Crewe|York\b|Newcastle|Banbury|Barking|Ribblesdale|Severn Valley|Dawlish|London", "GB", "United Kingdom"),
    (r"Ireland|Dublin", "IE", "Ireland"), (r"Netherlands|Nederland|ProRail|Amsterdam|Zandvoort|Amersfoort|Twello|Nijmegen|Spoorzicht", "NL", "Netherlands"),
    (r"Germany|Deutschland|Hannover|Mittelrhein|Rhine|Köln|Hamburg|München", "DE", "Germany"), (r"Switzerland|Schweiz|Suisse|SBB|Gotthard", "CH", "Switzerland"),
    (r"Austria|Österreich|ÖBB|Semmering|Wien", "AT", "Austria"), (r"Czech|Praha|Prague|nádraží|Čerčany|Ústí", "CZ", "Czechia"),
    (r"Poland|Polska|pociąg|PKP", "PL", "Poland"), (r"Italy|Italia|Italian|Savona|Liguria|Milano|Roma", "IT", "Italy"),
    (r"Spain|España|Girona|Catalunya|Madrid|Barcelona|Renfe", "ES", "Spain"), (r"France|SNCF|Paris|Lyon", "FR", "France"),
    (r"Finland|Suomi|Tampere|Helsinki", "FI", "Finland"), (r"Norway|Norge|Narvik|Oslo|jernbane", "NO", "Norway"), (r"Sweden|Sverige|Stockholm|tåg", "SE", "Sweden"),
    (r"Australia|Melbourne|Sydney|Victoria|Queensland|South Yarra|Sunshine Railcam", "AU", "Australia"), (r"India|Mumbai|Delhi|Indian Railways", "IN", "India"),
]
def place(title, channel):
    for pat, cc, name in PLACES:
        if re.search(pat, title + " | " + channel, re.I if "\u3040" not in pat else 0): return cc, name
    return None

def page(url):
    for i in range(4):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=H), timeout=40).read().decode("utf-8", "replace")
        except Exception as e:
            print("  retry", str(e)[:80]); time.sleep(5 * (i + 1))
    return ""

def initial(h):
    m = re.search(r"var ytInitialData = (\{.*?\});</script>", h, re.S)
    return json.loads(m.group(1)) if m else {}

def walk(o, fn):
    if isinstance(o, dict):
        fn(o)
        for v in o.values(): walk(v, fn)
    elif isinstance(o, list):
        for v in o: walk(v, fn)

def text(t):
    return (t or {}).get("simpleText") or "".join(r.get("text", "") for r in (t or {}).get("runs", [])) or (t or {}).get("content", "")

cams, seen = [], set()
def add(vid, title, channel, chid, cc=None, country=None):
    if not vid or vid in seen or NOT_CAM.search(title) or not IS_CAM.search(title) or not RAIL.search(title + " " + channel): return
    where = place(title, channel)
    if not where: return                                       # a camera we can't place isn't shown
    cc, country = where
    seen.add(vid); cams.append({"v": vid, "t": re.sub(r"\s+", " ", title).strip()[:140], "ch": channel[:80], "chid": chid, "cc": cc, "country": country})

# Virtual Railfan: every stream on its streams tab that is live now (the US cameras)
d = initial(page("https://www.youtube.com/@VirtualRailfan/streams"))
def vr(o):
    l = o.get("lockupViewModel")
    if not l: return
    s = json.dumps(l)
    if '"LIVE"' not in s and "LIVE_NOW" not in s: return
    t = (((l.get("metadata") or {}).get("lockupMetadataViewModel") or {}).get("title") or {}).get("content", "")
    cc, country = ("CA", "Canada") if re.search(r"\bCanada\b", t) else ("US", "United States")
    add(l.get("contentId"), t, "Virtual Railfan", "UCOIkT9bq-1N2BvrsBjhNlag", cc, country)
walk(d, vr)
print("Virtual Railfan:", len(cams), flush=True)

# live-now search results, country by country
for q, cc, country in QUERIES:
    n0 = len(cams)
    d = initial(page("https://www.youtube.com/results?search_query=" + urllib.parse.quote(q) + "&sp=" + LIVE_FILTER))
    def sr(o):
        v = o.get("videoRenderer")
        if not v: return
        s = json.dumps(v)
        if "LIVE_NOW" not in s and '"LIVE"' not in s: return
        own = (v.get("ownerText") or {}).get("runs", [{}])[0]
        chid = (((own.get("navigationEndpoint") or {}).get("browseEndpoint")) or {}).get("browseId", "")
        add(v.get("videoId"), text(v.get("title")), own.get("text", ""), chid, cc, country)
    walk(d, sr)
    print(f"{country}: +{len(cams) - n0}", flush=True)
    time.sleep(2)

out = ROOT / "data/railcams.json"
old = json.loads(out.read_text(encoding="utf-8")).get("cams", []) if out.exists() else []
if len(cams) < max(20, len(old) // 3):    # YouTube answered with a consent or bot page: keep the list we have
    raise SystemExit(f"only {len(cams)} cameras found (had {len(old)}); keeping the old list")
# Where each camera is, for the live map's Railcams layer: a place named in its title, looked up on OpenStreetMap's
# Nominatim (one request a second, as its usage policy asks), within the camera's country. Answers are kept in
# data/railcams-geo.json so each place is looked up once.
GEO = ROOT / "data/railcams-geo.json"
geo = json.loads(GEO.read_text(encoding="utf-8")) if GEO.exists() else {}
NOISE = re.compile(r"[\U0001F000-\U0001FFFF☀-➿【】【】\[\]()（）]|\b(LIVE|Live|live|Train Camera|Train Cam|Railcam|RailCam|Live Railcam|PTZ|Fixed View.*|4K|8K|24/7|24h|webcam|Webcam|Camera \d+|camera \d+|Cam\d*)\b", re.UNICODE)
TOO_VAGUE = {"Netherlands", "UK", "Japan", "Germany", "UK Sampler", "UK Sampler Stream", "Trains", "Train"}
def candidates(t):
    """Place names in a camera's title, most reliable first."""
    out = []
    # "Rockwood, Tennessee" / "Barstow, CA" / "Ingersoll, Ontario"
    for m in re.finditer(r"([A-Z][A-Za-z.' -]{2,40}), ((?:[A-Z]{2})|(?:[A-Z][a-z]+(?: [A-Z][a-z]+)?))(?:,\s*(?:USA|Canada|UK))?\b", t):
        if m.group(1).strip() not in ("Train", "Trains"): out.append(m.group(1).split(" - ")[-1].strip() + ", " + m.group(2))
    # Japanese: a station (the last few characters before 駅, after any line name), then a city, town, ward or prefecture
    for m in re.finditer(r"([぀-ヿ一-鿿]{1,12})駅", t):
        name = re.split(r"新幹線|線|鉄道|・|JR|電車", m.group(1))[-1][-5:]
        if name: out.append(name + "駅")
    out += re.findall(r"([一-鿿]{1,4}(?:市|町|区|県))", t)
    # "Railcam Tampere", "Kidderminster Station", "in Hannover"
    m = re.search(r"(?:Railcam|RailCam)\s+([A-Z][a-z][\w-]*(?: [A-Z][a-z][\w-]*)?)", t)
    if m and m.group(1) not in ("Netherlands", "Live", "Sampler", "Partnership"): out.append(m.group(1))
    out += [x for x in re.findall(r"\b([A-Z][a-z]+(?: [A-Z][a-z]+)?) (?:Station|Central)\b", t) if x not in ("Train", "Main", "Live")]
    out += re.findall(r"\bin ([A-Z][a-zà-ž]+)", t)
    # the title's first part, cleaned of "LIVE", emoji and camera words
    first = NOISE.sub(" ", t.split("|")[0]).strip(" -–—:@,")
    first = re.sub(r"\s+", " ", first)
    first = re.sub(r"^(?:Trains? (?:in|at)|Trainspotting (?:on|at|in)|Livestream|Livecam)\s+", "", first, flags=re.I)
    short = re.split(r",| - | – | @ | / | Camera| camera| Station| ROC| Cam\b|:", first)[0].strip()
    if 3 <= len(short) <= 40 and not short.isupper(): out.append(short)
    if 3 <= len(first) <= 60: out.append(first)
    # capitalised city names in Latin letters ("OSAKA", "TOKYO")
    out += [w.title() for w in re.findall(r"\b[A-Z]{4,}\b", t) if w in ("TOKYO", "OSAKA", "KYOTO", "NAGOYA", "SAPPORO", "SHINJUKU", "HIROSHIMA", "YOKOHAMA", "KOBE", "SENDAI", "FUKUOKA")]
    # a Japanese title with no station: its place written in kanji, e.g. 郡山 (two to three characters between spaces)
    out += [k for k in re.findall(r"(?:^|\s)([一-鿿]{2,3})(?=\s)", t) if k not in ("鉄道", "新幹線", "在来線", "天気", "夜景")]
    return [x for x in dict.fromkeys(x.strip() for x in out if x.strip()) if x not in TOO_VAGUE]
def lookup(q, cc):
    key = cc + "|" + q
    if key in geo: return geo[key]
    try:
        r = urllib.request.urlopen(urllib.request.Request("https://nominatim.openstreetmap.org/search?" + urllib.parse.urlencode({"q": q, "countrycodes": cc.lower(), "format": "json", "limit": 1}),
            headers={"User-Agent": "OnlyTrainsRailcams/1.0 (https://onlytrains.tenshisystems.com)"}), timeout=30)
        d = json.load(r)
        geo[key] = [round(float(d[0]["lat"]), 4), round(float(d[0]["lon"]), 4)] if d else None
    except Exception as e:
        print("  geocode failed", q, str(e)[:60]); return None
    time.sleep(1.1)
    return geo[key]
placed = 0
for c in cams:
    for q in candidates(c["t"]):
        ll = lookup(q, c["cc"])
        if ll: c["lat"], c["lon"], c["where"] = ll[0], ll[1], q; placed += 1; break
GEO.write_text(json.dumps(geo, ensure_ascii=False, indent=0, sort_keys=True), encoding="utf-8")
print(placed, "of", len(cams), "cameras placed on the map")

out.write_text(json.dumps({"checked": time.strftime("%Y-%m-%d %H:%M UTC", time.gmtime()), "cams": cams}, ensure_ascii=False, indent=1), encoding="utf-8")
print(len(cams), "live railcams ->", out)
