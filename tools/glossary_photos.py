"""A photo for every glossary term: searches Wikimedia Commons with a query written for each term, keeps the first
large photo with a free license whose title or description mentions the subject, and records its author and license.
    python tools/glossary_photos.py   ->  content/glossary-photos.json  (read by tools/cms_glossary.js)"""
import json, re, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = {"User-Agent": "OnlyTrainsBuilder/1.0 (https://onlytrains.tenshisystems.com)"}
FREE = re.compile(r"^(cc0|public domain|pd\b|pd-|cc[ -]by(-sa)?([ -][0-9.]+)?|attribution|fal|free art|no restrictions)", re.I)
NOT_FREE = re.compile(r"\b(nc|nd)\b|non-?commercial|no ?deriv|fair use", re.I)
NOT_PHOTO = re.compile(r"\b(map|logo|diagram|drawing|schematic|plan|chart|svg|icon|stamp|ticket|timetable|model railway|toy)\b", re.I)
# book scans, graphics, close-ups and misleading names
BAD = re.compile(r"\(1[89]\d\d\) \(\d{8,}\)|textbook|\bbook\b|information|most wanted|poster|\bgear\b|bo bo|anime|oregon short ?line|oregon shortline|at dusk|cross-section", re.I)
clean = lambda v: re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", v or "")).replace("&amp;", "&").replace("&#039;", "'").replace("&quot;", '"').strip()
# term id: (searches to try in order, words the photo's title or description must mention)
TERMS = {
 "g-airbrake": (["brake hose railway wagon coupling", "air brake hose train cars connected", "glad hands brake hose"], r"brake hose|air hose|glad hand|brake pipe"),
 "g-amtrak": (["Amtrak train", "Amtrak locomotive"], r"amtrak"),
 "g-articulated": (["Union Pacific Big Boy 4014", "Mallet locomotive", "articulated steam locomotive"], r"big boy|mallet|articulated|4-8-8-4|2-6-6"),
 "g-autorack": (["autorack railcar", "auto rack freight car", "autorack"], r"auto ?rack|autorack|bi-level|tri-level"),
 "g-ballast": (["railway ballast track", "track ballast stones", "ballast railway"], r"ballast"),
 "g-boxcar": (["boxcar railroad", "box car freight"], r"box ?car"),
 "g-branch": (["railroad branch line train", "branch line railway train"], r"branch"),
 "g-builders-plate": (["locomotive builder's plate", "builders plate locomotive", "Baldwin builder's plate"], r"plate"),
 "g-cab": (["diesel locomotive cab interior controls", "locomotive cab interior", "electric locomotive driver's cab"], r"cab"),
 "g-cab-car": (["cab car commuter train", "Amtrak cab car", "control car push-pull"], r"cab car|control car|cab-car"),
 "g-caboose": (["caboose railroad", "caboose"], r"caboose"),
 "g-catenary": (["railway catenary overhead line", "overhead catenary railway"], r"catenary|overhead line|overhead wire"),
 "g-class": (["locomotive lineup same class", "row of locomotives depot", "locomotives lined up"], r"locomotive"),
 "g-class-i": (["BNSF freight train", "Union Pacific freight train"], r"bnsf|union pacific|csx|norfolk southern"),
 "g-consist": (["freight train consist locomotives", "passenger train consist"], r"train|consist"),
 "g-container": (["shipping containers on train", "container train"], r"container"),
 "g-crossing": (["railroad crossing gates lights", "level crossing barrier train"], r"crossing"),
 "g-depot": (["historic railroad depot building", "railroad depot", "train depot station building"], r"depot"),
 "g-diesel": (["EMD SD70ACe", "GE ES44AC locomotive", "diesel-electric locomotive"], r"diesel|sd70|es44|emd|ge "),
 "g-dispatcher": (["railroad train dispatcher desk", "railway operating centre control room", "railway signal control centre"], r"dispatch|control|signal box|signalling"),
 "g-doublestack": (["double-stack container train", "double stack train"], r"double.?stack|stack"),
 "g-drivers": (["steam locomotive driving wheels", "driving wheels steam locomotive rods"], r"driving wheel|drivers|wheels"),
 "g-electric": (["electric locomotive", "Amtrak ACS-64", "Siemens Vectron locomotive"], r"electric|acs-64|vectron|traxx"),
 "g-eot": (["end-of-train device", "end of train device FRED", "EOT device railroad"], r"end.of.train|fred|eot"),
 "g-engineer": (["locomotive engineer in cab", "train driver cab", "engineer locomotive cab"], r"engineer|driver"),
 "g-fireman": (["steam locomotive fireman shoveling coal", "fireman steam locomotive cab firebox"], r"fireman|stoker|firebox|shovel"),
 "g-flatcar": (["flatcar railroad", "flat car freight"], r"flat ?car"),
 "g-frog": (["railway frog turnout", "frog railroad switch"], r"frog|crossing nose"),
 "g-gauge": (["track gauge dual gauge railway", "dual gauge track", "mixed gauge track"], r"gauge"),
 "g-geared": (["Shay locomotive", "Heisler locomotive", "Climax locomotive"], r"shay|heisler|climax|geared"),
 "g-grade": (["Tehachapi Loop train", "Tehachapi Loop"], r"tehachapi"),
 "g-headend": (["freight train lead locomotives", "head end power locomotive"], r"locomotive|head"),
 "g-helper": (["helper locomotives pushing freight train", "pusher locomotives mountain"], r"helper|pusher|pushing|rear"),
 "g-heritage": (["heritage railway steam train", "Bluebell Railway steam"], r"heritage|bluebell|preserved|tourist"),
 "g-hopper": (["hopper car railroad", "covered hopper railcar", "coal hopper car"], r"hopper"),
 "g-hotbox": (["hot box detector railroad", "journal box railroad car", "axle box railway wagon"], r"hot ?box|journal|axle box|detector"),
 "g-interlocking": (["interlocking tower railroad", "signal box lever frame", "interlocking tower"], r"interlocking|tower|signal box|lever"),
 "g-intermodal": (["intermodal train", "intermodal freight train containers"], r"intermodal"),
 "g-junction": (["railway junction aerial", "railroad junction"], r"junction"),
 "g-knuckle": (["knuckle coupler", "Janney coupler", "railroad coupler knuckle"], r"knuckle|janney|coupler"),
 "g-locomotive": (["locomotive", "freight locomotive"], r"locomotive"),
 "g-long-distance": (["Amtrak Superliner train", "Amtrak Empire Builder", "California Zephyr train"], r"superliner|empire builder|zephyr|southwest chief|coast starlight|long.distance"),
 "g-mainline": (["main line railway double track freight", "mainline railroad train"], r"main ?line|mainline|double track"),
 "g-milepost": (["railroad milepost sign trackside", "railway milepost", "mile post railway line"], r"mile ?post|milepost|mile marker"),
 "g-mu": (["electric multiple unit train", "multiple unit commuter train"], r"multiple unit|emu|dmu|m7|m8"),
 "g-narrow": (["narrow gauge steam train", "Durango and Silverton narrow gauge"], r"narrow"),
 "g-nec": (["Acela Northeast Corridor", "Northeast Corridor Amtrak"], r"acela|northeast corridor"),
 "g-otp": (["train departure board station", "station departures board"], r"departure|board"),
 "g-pantograph": (["pantograph electric train", "pantograph locomotive roof"], r"pantograph"),
 "g-ptc": (["positive train control antenna locomotive", "positive train control wayside", "positive train control"], r"positive train control|ptc"),
 "g-push-pull": (["push-pull train commuter locomotive", "push pull train"], r"push.?pull|cab car"),
 "g-railbanking": (["rail trail former railroad", "rail trail bridge"], r"rail.?trail|trail"),
 "g-railfan": (["railfans photographing train", "trainspotters platform", "railfan photographing"], r"railfan|trainspotter|spotter|photograph"),
 "g-rail-trail": (["rail trail cycling path former railway", "rail trail"], r"rail.?trail|trail"),
 "g-reporting-mark": (["reporting mark boxcar lettering", "freight car reporting marks", "TTX flatcar"], r"reporting|mark|ttx|lettering"),
 "g-right-of-way": (["railroad right-of-way", "railway right of way"], r"right.of.way"),
 "g-road-number": (["locomotive number cab side", "locomotive number board"], r"number"),
 "g-roundhouse": (["roundhouse turntable", "railroad roundhouse"], r"roundhouse"),
 "g-short-line": (["Genesee & Wyoming locomotive", "Genesee and Wyoming railroad", "short line railroad locomotive"], r"genesee|short ?line railroad"),
 "g-siding": (["railway siding freight cars", "railroad siding"], r"siding"),
 "g-signal": (["railway signal", "railroad signal searchlight", "semaphore signal railway"], r"signal|semaphore"),
 "g-sleeper": (["sleeping car train interior", "sleeping car Pullman", "sleeper train"], r"sleeping|sleeper|pullman"),
 "g-steam": (["steam locomotive in steam heritage", "steam locomotive train", "steam train"], r"steam"),
 "g-switch": (["railroad switch turnout", "railway turnout points"], r"switch|turnout|points"),
 "g-tank-car": (["tank car railroad", "railway tank car"], r"tank ?car|tank wagon"),
 "g-tender": (["steam locomotive tender coal", "locomotive tender"], r"tender"),
 "g-third-rail": (["third rail railway", "third rail electrification"], r"third rail"),
 "g-ties": (["railroad ties track", "railway sleepers track", "concrete railroad ties"], r"tie|sleeper"),
 "g-turntable": (["railway turntable locomotive", "turntable locomotive"], r"turntable"),
 "g-union-station": (["Union Station Washington", "Los Angeles Union Station", "Union Station"], r"union station"),
 "g-unit-train": (["coal unit train", "unit train hopper cars", "coal train"], r"coal|unit train|grain"),
 "g-well-car": (["well car double stack", "intermodal well car"], r"well ?car|stack"),
 "g-wheel-arrangement": (["4-6-2 Pacific steam locomotive", "4-8-4 steam locomotive", "steam locomotive side view wheels"], r"4-6-2|4-8-4|pacific|northern|locomotive"),
 "g-yard": (["classification yard aerial", "railroad freight yard", "rail yard freight cars", "hump yard"], r"yard"),
}

def get(params):
    for i in range(5):
        try:
            return json.load(urllib.request.urlopen(urllib.request.Request("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params), headers=UA), timeout=60))
        except Exception as e:
            print("  retry", str(e)[:60]); time.sleep(5 * (i + 1))
    return {}

import sys
only = set(sys.argv[1:])
saved = json.loads((ROOT / "content/glossary-photos.json").read_text(encoding="utf-8")) if only and (ROOT / "content/glossary-photos.json").exists() else {}
out, used = {}, {v["file"] for k, v in saved.items() if v and k not in only}
for term, (queries, must) in TERMS.items():
    if only and term not in only:
        out[term] = saved.get(term); continue
    need = re.compile(must, re.I); found = None
    for q in queries:
        d = get({"action": "query", "generator": "search", "gsrsearch": q + " filetype:bitmap", "gsrnamespace": 6, "gsrlimit": 25, "prop": "imageinfo",
                 "iiprop": "extmetadata|size|mime|url", "iiextmetadatafilter": "Artist|LicenseShortName|ImageDescription|ObjectName", "format": "json", "formatversion": 2})
        pages = sorted(d.get("query", {}).get("pages", []), key=lambda p: p.get("index", 99))
        for p in pages:
            ii = (p.get("imageinfo") or [{}])[0]; m = ii.get("extmetadata") or {}
            if not isinstance(m, dict) or ii.get("mime") not in ("image/jpeg", "image/png") or ii.get("width", 0) < 800: continue
            title = p["title"][5:]; desc = clean(m.get("ImageDescription", {}).get("value"))[:400]
            lic = clean(m.get("LicenseShortName", {}).get("value")); art = clean(m.get("Artist", {}).get("value"))[:100]
            if title in used or not FREE.search(lic) or NOT_FREE.search(lic) or NOT_PHOTO.search(title) or BAD.search(title): continue
            if not need.search(title + " " + desc): continue
            found = {"file": title, "a": art or "Unknown", "l": lic, "page": ii.get("descriptionurl", "")}; used.add(title); break
        time.sleep(0.4)
        if found: break
    out[term] = found
    print(("+ " if found else "- ") + term, "<-", found["file"][:70] if found else "NOTHING", flush=True)
(ROOT / "content/glossary-photos.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print(sum(1 for v in out.values() if v), "of", len(out), "terms have a photo")
