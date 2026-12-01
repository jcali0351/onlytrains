"""The photos offered to fold-out article sections (features.js 10): every photo in content/strip-photos.json and
content/glossary-gallery.json, each with search tags, so a section about steam boilers shows steam locomotives and a
section about overhead wires shows catenary.     python tools/fold_photos.py  ->  content/fold-photos.json"""
import json, re
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
GENERIC = set("the and for with from that this railway railways railroad railroads train trains line lines station stations class locomotive locomotives at in of on to by near photo photos car cars no number museum company".split())
TERMS = {  # glossary term id -> the words a section would use for it
 "g-airbrake": "air brake|brake pipe|westinghouse|brakes", "g-amtrak": "amtrak", "g-articulated": "articulated|mallet|garratt|big boy",
 "g-autorack": "autorack|auto rack|automobiles", "g-ballast": "ballast|track bed|trackbed", "g-boxcar": "boxcar|box car",
 "g-branch": "branch line|branch", "g-builders-plate": "builder's plate|builders plate|works plate", "g-cab": "cab|control stand|throttle",
 "g-cab-car": "cab car|control car|driving trailer", "g-caboose": "caboose|brake van", "g-catenary": "catenary|overhead wire|overhead line",
 "g-class": "class", "g-class-i": "class i|bnsf|union pacific|csx|norfolk southern", "g-consist": "consist", "g-container": "container|containers",
 "g-crossing": "grade crossing|level crossing|crossing gates", "g-depot": "depot|station building", "g-diesel": "diesel|diesel-electric|prime mover|traction motor",
 "g-dispatcher": "dispatcher|dispatching|control center|ctc", "g-doublestack": "double-stack|double stack|intermodal", "g-drivers": "driving wheels|drivers|side rods|valve gear|crosshead",
 "g-electric": "electric locomotive|electrification|electric", "g-eot": "end-of-train|eot|fred", "g-engineer": "engineer|driver|crew",
 "g-fireman": "fireman|firing|firebox|stoker|coal", "g-flatcar": "flatcar|flat car", "g-frog": "frog|turnout", "g-gauge": "gauge|standard gauge|track gauge",
 "g-geared": "shay|climax|heisler|geared", "g-grade": "grade|gradient|incline|mountain", "g-headend": "head end|head-end power", "g-helper": "helper|pusher|banking",
 "g-heritage": "heritage|preserved|preservation|tourist railroad", "g-hopper": "hopper|coal|grain", "g-hotbox": "hotbox|hot box|bearing|journal",
 "g-interlocking": "interlocking|signal box|signal tower", "g-intermodal": "intermodal|piggyback|trailer", "g-junction": "junction", "g-knuckle": "coupler|knuckle|janney",
 "g-locomotive": "locomotive", "g-long-distance": "long-distance|sleeper|overnight", "g-mainline": "main line|mainline", "g-milepost": "milepost|mile post",
 "g-mu": "multiple unit|emu|dmu|commuter", "g-narrow": "narrow gauge", "g-nec": "northeast corridor|acela", "g-otp": "on-time|punctuality|delay",
 "g-pantograph": "pantograph", "g-ptc": "positive train control|ptc|train control", "g-push-pull": "push-pull|push pull", "g-railbanking": "railbanking",
 "g-railfan": "railfan|railfans|trainspotting|photograph", "g-rail-trail": "rail trail|rail-trail", "g-reporting-mark": "reporting mark",
 "g-right-of-way": "right-of-way|right of way|corridor", "g-road-number": "road number|numbering", "g-roundhouse": "roundhouse|engine house|shops",
 "g-short-line": "short line|shortline", "g-siding": "siding|passing loop", "g-signal": "signal|signals|semaphore|signaling|signalling",
 "g-sleeper": "sleeping car|sleeper|berth|roomette", "g-steam": "steam|boiler|superheater|smokebox|cylinder|piston", "g-switch": "switch|points|turnout",
 "g-tank-car": "tank car|tanker", "g-tender": "tender|water|coal", "g-third-rail": "third rail|subway|metro", "g-ties": "ties|sleepers|crossties",
 "g-turntable": "turntable", "g-union-station": "union station|terminal", "g-unit-train": "unit train|coal train|grain train", "g-well-car": "well car|double-stack",
 "g-wheel-arrangement": "wheel arrangement|whyte|4-4-0|4-6-2|2-8-2|4-8-4|4-8-8-4", "g-yard": "yard|hump|classification",
}
def words(s): return [w for w in re.findall(r"[a-z0-9][a-z0-9'-]{3,}", s.lower()) if w not in GENERIC]
out, seen = [], set()
for x in json.loads((ROOT / "content/strip-photos.json").read_text(encoding="utf-8")):
    if x["f"] in seen: continue
    seen.add(x["f"]); out.append(dict(x, g=sorted(set(words(x["t"] + " " + x.get("k", ""))))))
gal = json.loads((ROOT / "content/glossary-gallery.json").read_text(encoding="utf-8"))
for term, items in gal.items():
    tags = TERMS.get(term, "").split("|")
    for p in items:
        if p["file"] in seen: continue
        seen.add(p["file"])
        t = re.sub(r"\.(jpe?g|png)$", "", p["file"], flags=re.I).replace("_", " ")
        t = re.sub(r"\s*\(\d{5,}\)\s*$|\s*-\s*geograph\.org\.uk.*$", "", t).strip()
        out.append({"f": p["file"], "t": t[:90], "c": p["a"] + (", " + p["l"] if p.get("l") else ""), "h": p["page"], "k": "", "g": [s for s in tags if s] + sorted(set(words(t)))[:8]})
(ROOT / "content/fold-photos.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(len(out), "photos")
