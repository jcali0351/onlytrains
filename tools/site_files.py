"""The data files the site serves itself (tools/cms_phase2.js uploads them as template files under data/), with a hash of
each, so a rerun only uploads what changed.
    python tools/site_files.py        ->  data/site-files.json  {"files": {path: sha1[:12]}, "bytes": n}
The pages read these from the site first and from GitHub (raw.githubusercontent.com) if the site's copy is missing
(cms/features.js otFetch). Files that change every day (railcams, news) are read from GitHub first, the site copy second,
because the daily GitHub job updates them and the site copy only changes when this is rerun."""
import hashlib, json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
D = ROOT / "data"
FILES = ["world/names.json", "world/meta.json", "world/countries.json", "world/timeline.json", "world/journeys.json", "world/where-now.json",
         "world/accidents.json", "world/paged.json", "world/places-map.json", "railcams.json", "sounds.json", "news.json"]
DIRS = ["world/stock", "world/locos", "world/services", "world/railways", "world/stations", "world/places", "world/onthisday", "world/deep/q",
        "world/allstations", "rollingstock"]
SETS = ["world/" + s + ".json" for s in ("stock", "locos", "services", "railways", "stations", "places")]

def main():
    paths = [p for p in FILES + SETS if (D / p).exists()]
    for d in DIRS:
        paths += sorted(str(p.relative_to(D)) for p in (D / d).rglob("*.json"))
    files = {p: hashlib.sha1((D / p).read_bytes()).hexdigest()[:12] for p in paths}
    total = sum((D / p).stat().st_size for p in paths)
    (D / "site-files.json").write_text(json.dumps({"files": files, "bytes": total}, separators=(",", ":")), encoding="utf-8")
    big = max(paths, key=lambda p: (D / p).stat().st_size)
    print(len(files), "files,", round(total / 1e6, 1), "MB; largest", big, round((D / big).stat().st_size / 1e6, 2), "MB")

if __name__ == "__main__":
    main()
