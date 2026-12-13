"""Recalculate the sphere/Metropolis comparison and endpoint diagnostics from published runs.

Use python3 audit.py /path/to/phase-code-coloring. No fitting or resimulation.
The block resampling unit is the base graph seed, shared across five values of k.
"""
import csv
import json
import random
import statistics
import sys
from collections import defaultdict
from pathlib import Path

root = Path(sys.argv[1]) / "results"
out = Path(__file__).resolve().parent
sphere, swaps = defaultdict(list), defaultdict(list)
sizes = list(range(18, 23))
for dest, file in [(sphere, "2026-12-06/k505.jsonl"), (sphere, "2026-12-07/k509.jsonl"),
                   (swaps, "2026-12-07/k510.jsonl")]:
    for line in (root / file).read_text().splitlines():
        row = json.loads(line)
        if row["n"] != 1000: continue
        assert row["found"] or not row["planted"]
        dest[row["graph"], row["k"]].append(row)
assert sphere.keys() == swaps.keys() == {(g,k) for g in range(3,51) for k in sizes}

cases = []
for key in sorted(sphere):
    for method in (sphere, swaps):
        rows = method[key]
        rows.sort(key=lambda x:x["seed"])
        assert [r["seed"] for r in rows] == list(range(1, len(rows)+1))
        assert len(rows) == 8 or (len(rows)<8 and rows[-1]["found"])
    s = sphere[key]
    assert len(s)==8 and all(r["D"]==65 for r in s)
    assert all(r["beta"]==1.5 and r["T"]==20000000 for r in swaps[key])
    first = next((r for r in s if r["found"]),None)
    cases.append(dict(graph=key[0], k=key[1], sphere=int(bool(first and first["planted"])),
                      sphere_any_start=int(any(r["planted"] for r in s)),
                      sphere_any_clique=int(first is not None),
                      metropolis=int(next((r["planted"] for r in swaps[key] if r["found"]),False)),
                      first_verified_rank=first["R"] if first else "",
                      first_verified_start=first["seed"] if first else "",
                      first_verified_step=first["steps"] if first else ""))
with (out/"cases.csv").open("w",newline="") as f:
    w=csv.DictWriter(f, fieldnames=list(cases[0]), lineterminator="\n")
    w.writeheader()
    w.writerows(cases)
def summarize(name,rows):
    values=defaultdict(list)
    for r in rows: values[r["graph"]].append(r["sphere"]-r["metropolis"])
    diffs=[statistics.mean(ds) for ds in values.values()]
    rng=random.Random(12122026)
    estimates=sorted(sum(rng.choices(diffs,k=len(diffs)))/len(diffs) for _ in range(20000))
    counts=[sum((r["sphere"],r["metropolis"])==p for r in rows) for p in [(1,1),(1,0),(0,1),(0,0)]]
    print(name,len(diffs),"bases",len(rows),"cases","sphere",sum(r["sphere"] for r in rows),
          "swaps",sum(r["metropolis"] for r in rows),"both/sphere only/swaps only/neither",counts,
          "gap and 95% block percentile interval, pp", [round(100*x,2) for x in (statistics.mean(diffs), estimates[500],estimates[19499])])
print("first different clique", [r for r in cases if r["sphere_any_clique"]!=r["sphere"]])
print("any start hits planted",sum(r["sphere_any_start"] for r in cases))
summarize("all",cases)
summarize("omit tuning bases",[r for r in cases if r["graph"]>8])
summarize("extension",[r for r in cases if r["graph"]>18])
for k in sizes: summarize(f"k={k}",[r for r in cases if r["k"]==k])
starts=[r for rs in sphere.values() for r in rs]
print("starts",len(starts),"rank missing",sum(r["R"] is None for r in starts))
for success in (True,False):
    rr=[r for r in starts if r['planted']==success]
    print("success",success,len(rr),"endpoint R <= 50",sum(r["R"]<=50 for r in rr),"R > 50",sum(r["R"]>50 for r in rr))
print("first successful start R>50",sum(bool(r['sphere']) and r['first_verified_rank']>50 for r in cases))
print("first success example",next((r for r in cases if r['sphere'] and r['first_verified_rank']>50),None))
print("failure example",next((r for r in starts if not r["planted"] and r["R"]<=50),None))
