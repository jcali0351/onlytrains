"""Attach photos to the seeded records and delete processed photos no longer listed in data/photos.json."""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PICS = {
  "ot-stock-0001": ["union-pacific-4014", "union-pacific-big-boy-4014-in-ogden-utah"],
  "ot-heritage-0001": ["n-w-475-steaming-on-the-strasburg-railroad-april-2021"],
  "ot-heritage-0002": ["durango-silverton-train-on-the-highline-above-animas-river", "durango-silverton-train-chugging-north-from-durango", "durango-silverton-steam-locomotive-at-silverton"],
  "ot-heritage-0003": ["cumbres-toltec-scenic-railroad-excursion-train-headed-by-locomotive-484-in-2015"],
  "ot-station-0001": ["chicago-union-station-adams-street-entrance", "amtrak-california-zephyr-departing-chicago-union-station"],
  "ot-line-0001": ["acela-express-amtrak-at-newark-penn-station", "northeast-corridor-train-at-newark-penn-station", "acela-2014"],
}
ids = {p["id"] for p in json.load(open(os.path.join(ROOT, "data", "photos.json"), encoding="utf-8"))}
for rid, pics in PICS.items():
    f = os.path.join(ROOT, "data", "records", rid + ".json")
    r = json.load(open(f, encoding="utf-8"))
    r["photos"] = [p for p in pics if p in ids]
    missing = [p for p in pics if p not in ids]
    if missing: print(rid, "missing", missing)
    open(f, "w", encoding="utf-8").write(json.dumps(r, indent=2, ensure_ascii=False) + "\n")
d = os.path.join(ROOT, "img", "photos")
for fn in os.listdir(d):
    base = fn[:-5].removesuffix("-sm")
    if base not in ids: os.remove(os.path.join(d, fn)); print("removed", fn)
