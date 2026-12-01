"""Word counts of the glossary articles in content/glossary/ (each should be at least 1,000 words)."""
import json, re, glob
for f in sorted(glob.glob("content/glossary/*.json")):
    d = json.load(open(f, encoding="utf-8"))
    t = " ".join([d["lead"]] + [x for s in d["sections"] for x in s["p"]] + [q["q"] + " " + q["a"] for q in d.get("faq", [])])
    n = len(re.findall(r"[\w'-]+", t))
    print(("OK   " if n >= 1000 else "SHORT"), n, f.split("\\")[-1].split("/")[-1])
