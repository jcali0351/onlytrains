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
out.write_text(json.dumps({"checked": time.strftime("%Y-%m-%d %H:%M UTC", time.gmtime()), "cams": cams}, ensure_ascii=False, indent=1), encoding="utf-8")
print(len(cams), "live railcams ->", out)
