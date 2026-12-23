"""Writes an invented month for 36 merchants. It always writes the same file."""
import pathlib
import random

R = random.Random(40)
KINDS = [("Meal kits", .0062, .45), ("Phone cases", .0051, .5), ("Event tickets", .0094, .7), ("Vitamins", .0105, .25), ("Online courses", .0071, .2),
         ("Pet supplies", .0022, .5), ("Books", .0011, .5), ("Furniture", .0027, .4), ("Game credits", .0118, .8), ("Garden tools", .0016, .5),
         ("Skin care", .0084, .3), ("Software plans", .0066, .25)]
NAMES = ["Alder", "Birch", "Cedar", "Dune", "Ember", "Fjord", "Grove", "Harbor", "Iris", "Juniper", "Kestrel", "Lumen", "Maple", "Nimbus", "Orchard", "Pike", "Quill", "Ridge",
         "Sable", "Tidal", "Umber", "Vista", "Willow", "Yarrow", "Zephyr", "Amber", "Bramble", "Clover", "Drift", "Elm", "Fern", "Gale", "Heron", "Inlet", "Jasper", "Kelp"]
rows = ["merchant,settled,fraud_reports,disputes,fraud_disputes"]
for i, name in enumerate(NAMES):
    kind, base, fraud_share = KINDS[i % len(KINDS)]
    settled = int(R.lognormvariate(10.6, .8))
    events = settled * min(.0143, base * R.uniform(.7, 1.3))
    cases_fraud = events * fraud_share / 1.7           # about 7 in 10 fraud reports also become disputes
    both = cases_fraud * .7
    rows.append(f"{name} {kind.lower()},{settled},{round(cases_fraud)},{round(both + events * (1 - fraud_share))},{round(both)}")
text = "\n".join(rows) + "\n"
root = pathlib.Path(__file__).resolve().parent.parent / "data"
(root / "sample.csv").write_text(text)
(root / "sample.js").write_text("window.SAMPLE = `" + text + "`;\n")
