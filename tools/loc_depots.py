"""Historic photographs of the stations, from the Library of Congress: the Historic American Buildings Survey and the
Historic American Engineering Record (HABS/HAER, collection "hh"), whose photographs have no known restrictions on
publication (U.S. government work). For each station in data/stations-live.json (the live Stations page), a survey is
accepted only when its title names that station (every word of the station's name other than its town and generic
words) in the same town and state, so no other building's picture is attached. Each match's photo is copied to
img/then/<slug>.webp -> data/loc-depots.json.   python tools/loc_depots.py"""
import io, json, re, time, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
UA = {"User-Agent": "OnlyTrainsBuilder/1.0 (public non-commercial rail site; https://github.com/jcali0351/onlytrains)"}
ST = {"Alabama": "AL", "Alaska": "AK", "Arizona": "AZ", "Arkansas": "AR", "California": "CA", "Colorado": "CO", "Connecticut": "CT", "Delaware": "DE", "District of Columbia": "DC",
      "Florida": "FL", "Georgia": "GA", "Hawaii": "HI", "Idaho": "ID", "Illinois": "IL", "Indiana": "IN", "Iowa": "IA", "Kansas": "KS", "Kentucky": "KY", "Louisiana": "LA",
      "Maine": "ME", "Maryland": "MD", "Massachusetts": "MA", "Michigan": "MI", "Minnesota": "MN", "Mississippi": "MS", "Missouri": "MO", "Montana": "MT", "Nebraska": "NE",
      "Nevada": "NV", "New Hampshire": "NH", "New Jersey": "NJ", "New Mexico": "NM", "New York": "NY", "North Carolina": "NC", "North Dakota": "ND", "Ohio": "OH", "Oklahoma": "OK",
      "Oregon": "OR", "Pennsylvania": "PA", "Rhode Island": "RI", "South Carolina": "SC", "South Dakota": "SD", "Tennessee": "TN", "Texas": "TX", "Utah": "UT", "Vermont": "VT",
      "Virginia": "VA", "Washington": "WA", "West Virginia": "WV", "Wisconsin": "WI", "Wyoming": "WY"}
GENERIC = {"the", "amtrak", "passenger", "railroad", "railway", "rail", "train", "and", "of", "at"}
words = lambda s: [w for w in re.findall(r"[a-z0-9]+", s.lower().replace("&", " and ")) if w]

def get(url, raw=False):
    for i in range(5):
        try:
            r = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60)
            return r.read() if raw else json.load(r)
        except Exception as e:
            print("  retry", e); time.sleep(10 * (i + 1))
    return None

S = json.loads((ROOT / "data/stations-live.json").read_text(encoding="utf-8"))
out_path = ROOT / "data/loc-depots.json"
out = json.loads(out_path.read_text(encoding="utf-8")) if out_path.exists() else {}
(ROOT / "img/then").mkdir(parents=True, exist_ok=True)
for n, s in enumerate(S, 1):
    if s["slug"] in out or not s["place"] or s["state"] not in ST: continue
    place = words(s["place"])
    need = [w for w in words(s["title"]) if w not in place and w not in GENERIC]
    if not need or need in (["station"], ["depot"]): continue      # "<town> station" alone can't be told apart from other buildings
    q = " ".join(dict.fromkeys(words(s["title"]) + place))
    d = get("https://www.loc.gov/pictures/search/?" + urllib.parse.urlencode({"q": q, "co": "hh", "fo": "json", "c": 25}))
    time.sleep(3)
    hit = None
    for r in (d or {}).get("results", []):
        item = (r.get("links") or {}).get("item", "")
        if not re.search(r"/collection/hh/item/[a-z]{2}\d+/$", item): continue          # the survey itself, not one sheet or photo
        parts = [p.strip() for p in r.get("title", "").split(",")]
        if len(parts) < 3 or parts[-1].strip(" .") != ST[s["state"]]: continue
        cty = next((i for i, p in enumerate(parts) if p.endswith(" County") or p.endswith(" Parish")), None)
        city = parts[cty - 1] if cty else parts[-2]
        if words(city) != place: continue
        name = words(" ".join(parts[:cty - 1] if cty else parts[:-2]))
        if " " + " ".join(need) + " " not in " " + " ".join(name) + " " or not re.search(r"station|depot|terminal", " ".join(name)): continue   # the station's name as a phrase
        img = (r.get("image") or {}).get("full", "")
        if not img: continue
        hit = {"item": item, "title": r.get("title", ""), "img": img, "call": r.get("call_number", ""), "date": r.get("created_published_date", "")}
        break
    if hit:
        data = get(hit["img"], raw=True)
        if data:
            im = Image.open(io.BytesIO(data)).convert("RGB")
            if im.width > 1600: im = im.resize((1600, round(im.height * 1600 / im.width)), Image.LANCZOS)
            im.save(ROOT / f"img/then/{s['slug']}.webp", "WEBP", quality=80, method=6)
            hit["file"] = f"img/then/{s['slug']}.webp"; hit["w"], hit["h"] = im.size
            out[s["slug"]] = hit
            print(n, s["title"], "->", hit["title"][:80], flush=True)
    if n % 25 == 0: out_path.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
out_path.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print(len(out), "stations with a historic photograph")
