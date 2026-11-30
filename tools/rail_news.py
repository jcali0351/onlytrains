"""Rail news: headlines from official railway and transport news feeds, plus the trade press, by country.
    python tools/rail_news.py   ->  data/news.json   (daily by .github/workflows/railcams.yml)

Only each item's headline, date, source and link are kept; the page links to the source for the story. Official feeds
are tagged with their country; trade-press headlines get the countries they name (from data/world/meta.json)."""
import html, json, re, time, urllib.request, xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = {"User-Agent": "OnlyTrainsNews/1.0 (https://onlytrains.tenshisystems.com)"}
RAIL = re.compile(r"rail|train|amtrak|metro-north|lirr|long island rail|station|track|locomotive|freight|rautatie|juna|tram", re.I)
FEEDS = [  # (url, source, official?, country or None, only railway items?)
    ("https://media.amtrak.com/feed/", "Amtrak", True, "US", False),
    ("https://www.mbta.com/news/rss.xml", "MBTA", True, "US", True),
    ("https://new.mta.info/rss.xml", "MTA", True, "US", True),
    ("https://www.aar.org/feed/", "Association of American Railroads", True, "US", False),
    ("https://www.era.europa.eu/rss.xml", "EU Agency for Railways", True, None, False),
    ("https://www.fintraffic.fi/en/rss.xml", "Fintraffic", True, "FI", True),
    ("https://www.orr.gov.uk/rss.xml", "Office of Rail and Road", True, "GB", False),
    ("https://www.gov.uk/government/organisations/department-for-transport.atom", "UK Department for Transport", True, "GB", True),
    ("https://www.railjournal.com/feed/", "International Railway Journal", False, None, False),
    ("https://www.railway-technology.com/feed/", "Railway Technology", False, None, False),
    ("https://www.railwaygazette.com/rss", "Railway Gazette", False, None, False),
    ("https://www.railway-news.com/feed/", "Railway News", False, None, False),
]
meta = json.loads((ROOT / "data/world/meta.json").read_text(encoding="utf-8"))
NAMES = {v[0]: c for c, v in meta["countries"].items() if c != "ZZ" and len(v[0]) > 3}
NAMES.update({"UK": "GB", "Britain": "GB", "British": "GB", "England": "GB", "Scotland": "GB", "Wales": "GB", "U.S.": "US", "US": "US", "USA": "US", "American": "US",
              "China": "CN", "Chinese": "CN", "Japanese": "JP", "Indian": "IN", "German": "DE", "French": "FR", "Italian": "IT", "Spanish": "ES", "Swiss": "CH", "Australian": "AU",
              "Canadian": "CA", "Polish": "PL", "Dutch": "NL", "Swedish": "SE", "Norwegian": "NO", "Finnish": "FI", "Austrian": "AT", "Czech": "CZ", "Saudi": "SA", "Egypt": "EG", "Turkish": "TR", "Peruvian": "PE", "Brazilian": "BR", "Mexican": "MX", "Korean": "KR", "Thai": "TH", "Indonesian": "ID",
              "Vietnamese": "VN", "Russian": "RU", "Ukrainian": "UA", "Irish": "IE", "Belgian": "BE", "Danish": "DK", "Portuguese": "PT", "Greek": "GR", "Hungarian": "HU",
              "Romanian": "RO", "Israeli": "IL", "Kenyan": "KE", "Nigerian": "NG", "Moroccan": "MA", "South African": "ZA", "Argentine": "AR", "Chilean": "CL", "Colombian": "CO", "Taiwanese": "TW",
              "Malaysian": "MY", "Filipino": "PH", "Pakistani": "PK", "Bangladeshi": "BD", "Emirati": "AE", "Qatari": "QA", "Kazakh": "KZ", "Uzbek": "UZ", "Serbian": "RS", "Croatian": "HR",
              "Slovak": "SK", "Slovenian": "SI", "Bulgarian": "BG", "Estonian": "EE", "Latvian": "LV", "Lithuanian": "LT", "Tanzanian": "TZ", "Ethiopian": "ET", "Algerian": "DZ", "Tunisian": "TN"})
NAME_RE = re.compile(r"\b(" + "|".join(sorted(map(re.escape, NAMES), key=len, reverse=True)) + r")\b")
clean = lambda s: re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s or ""))).strip()

def when(s):
    for f in (parsedate_to_datetime, lambda v: __import__("datetime").datetime.fromisoformat(v.replace("Z", "+00:00"))):
        try: return f(s.strip()).timestamp()
        except Exception: pass
    return 0

items, seen = [], set()
for url, source, official, cc, only_rail in FEEDS:
    try:
        root = ET.fromstring(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read())
    except Exception as e:
        print("  skipped", source, str(e)[:60]); continue
    n = 0
    for it in root.iter():
        tag = it.tag.split("}")[-1]
        if tag not in ("item", "entry"): continue
        get = lambda name: next((c for c in it if c.tag.split("}")[-1] == name), None)
        t = clean((get("title").text if get("title") is not None else ""))
        ln = get("link"); link = (ln.get("href") or ln.text or "").strip() if ln is not None else ""
        d = get("pubDate") if get("pubDate") is not None else get("updated") if get("updated") is not None else get("published")
        ts = when(d.text if d is not None and d.text else "")
        if not t or not link.startswith("http") or link in seen: continue
        if only_rail and not RAIL.search(t): continue
        seen.add(link)
        ccs = [cc] if cc else []
        for m in NAME_RE.findall(t):
            c = NAMES[m]
            if c not in ccs: ccs.append(c)
        items.append({"t": t[:200], "link": link, "at": int(ts), "source": source, "official": official, "cc": ccs[:4]})
        n += 1
    print(source, n, flush=True)
    time.sleep(1)
items.sort(key=lambda x: -x["at"])
cut = time.time() - 60 * 86400                     # the last two months
items = [x for x in items if x["at"] >= cut][:400]
old = ROOT / "data/news.json"
if len(items) < 10 and old.exists():
    raise SystemExit(f"only {len(items)} headlines; keeping the old list")
old.write_text(json.dumps({"checked": time.strftime("%Y-%m-%d %H:%M UTC", time.gmtime()), "items": items}, ensure_ascii=False, indent=1), encoding="utf-8")
print(len(items), "headlines")
