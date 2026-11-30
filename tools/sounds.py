"""Sounds of the railways: freely licensed recordings from Wikimedia Commons, for the Sounds page.
    python tools/sounds.py   ->  data/sounds.json

Searches Commons for audio of steam whistles, horns, passing trains, station announcements and engines working, keeps
files whose license is free (public domain, CC0, CC BY, CC BY-SA) and whose name or description is about a train, and
records the title, a playable address (Commons' MP3 copy when the original is Ogg, so every browser can play it), the
length, author, license and description page. The page plays them from upload.wikimedia.org and credits each one."""
import json, re, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = {"User-Agent": "OnlyTrainsBuilder/1.0 (https://onlytrains.tenshisystems.com)"}
SEARCHES = [  # (Commons search words, our group)
    ("steam locomotive whistle", "Steam whistles"), ("steam train whistle", "Steam whistles"), ("steam locomotive departing", "Steam at work"),
    ("steam locomotive chuffing", "Steam at work"), ("steam engine train sound", "Steam at work"),
    ("train horn", "Horns"), ("locomotive horn", "Horns"), ("diesel locomotive horn", "Horns"), ("nathan horn", "Horns"),
    ("train passing", "Trains passing"), ("passing train sound", "Trains passing"), ("freight train passing", "Trains passing"), ("high speed train passing", "Trains passing"),
    ("railway station announcement", "Stations"), ("train station sound", "Stations"), ("level crossing bell", "Crossings"), ("railroad crossing bell", "Crossings"),
    ("diesel locomotive engine sound", "Diesels and electrics"), ("electric locomotive sound", "Diesels and electrics"), ("train interior sound", "On board"), ("train ride sound", "On board"),
]
FREE = re.compile(r"^(cc0|public domain|pd\b|pd-|cc[ -]by(-sa)?([ -][0-9.]+)?|attribution|fal|free art|gfdl)", re.I)
NOT_FREE = re.compile(r"\b(nc|nd)\b|non-?commercial|no ?deriv|fair use", re.I)
TRAINY = re.compile(r"train|locomotive|loco|railway|railroad|rail|steam|whistle|horn|station|tram|shinkansen|crossing|diesel|subway|metro|eisenbahn|zug|bahn|trein|tåg|tren", re.I)
NOT = re.compile(r"\bship|boat|ferry|car horn|bicycle|bird|music|song|choir|organ|piano|speech by|interview|podcast|toy|model", re.I)
clean = lambda v: re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", v or "")).replace("&amp;", "&").replace("&#039;", "'").replace("&quot;", '"').strip()

def get(params):
    for i in range(5):
        try:
            return json.load(urllib.request.urlopen(urllib.request.Request("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params), headers=UA), timeout=60))
        except Exception as e:
            print("  retry", str(e)[:60], flush=True); time.sleep(6 * (i + 1))
    return {}

found = {}
for words, group in SEARCHES:
    d = get({"action": "query", "list": "search", "srsearch": words + " filetype:audio", "srnamespace": 6, "srlimit": 40, "format": "json"})
    for h in d.get("query", {}).get("search", []):
        found.setdefault(h["title"], group)
    time.sleep(0.5)
print(len(found), "audio files found", flush=True)

out, titles = [], list(found)
for i in range(0, len(titles), 25):
    d = get({"action": "query", "prop": "videoinfo", "viprop": "url|extmetadata|derivatives|mime|size", "viextmetadatafilter": "Artist|LicenseShortName|LicenseUrl|ImageDescription",
             "titles": "|".join(titles[i:i + 25]), "format": "json", "formatversion": 2})
    for p in d.get("query", {}).get("pages", []):
        vi = (p.get("videoinfo") or [{}])[0]; m = vi.get("extmetadata") or {}
        if not isinstance(m, dict) or not vi.get("url"): continue
        lic = clean(m.get("LicenseShortName", {}).get("value")); art = clean(m.get("Artist", {}).get("value"))[:120]
        desc = clean(m.get("ImageDescription", {}).get("value"))[:300]
        name = p["title"][5:]
        if not FREE.search(lic) or NOT_FREE.search(lic) or not TRAINY.search(name + " " + desc) or NOT.search(name + " " + desc): continue
        dur = vi.get("duration") or 0
        if dur and (dur < 3 or dur > 600): continue
        mp3 = next((x["src"] for x in vi.get("derivatives", []) if "mp3" in (x.get("type") or "") or x.get("src", "").endswith(".mp3")), "")
        src = vi["url"] if vi["url"].lower().endswith((".mp3", ".wav")) or not mp3 else mp3
        title = re.sub(r"\.(ogg|oga|opus|mp3|wav|flac|webm)$", "", name, flags=re.I).replace("_", " ")
        out.append({"title": title[:120], "group": found[p["title"]], "src": src, "page": vi.get("descriptionurl", ""), "artist": art or "Unknown", "license": lic,
                    "license_url": m.get("LicenseUrl", {}).get("value", ""), "seconds": round(dur) if dur else None, "desc": desc})
    time.sleep(0.5)
out.sort(key=lambda x: (x["group"], x["title"].lower()))
(ROOT / "data/sounds.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print(len(out), "sounds kept:", {g: sum(1 for x in out if x["group"] == g) for g in sorted({x["group"] for x in out})})
