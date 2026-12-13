"""Inspect the first all-clique triangle and the first working seed on three archived K513 layouts.
Prediction: the first valid seed need not be all-clique. This is a selected-case audit, not an accuracy estimate.
Usage: python3 trace.py /path/to/phase-code-coloring (NumPy).
"""
from pathlib import Path
import numpy as np
import sys,json
root=Path(sys.argv[1])/"results"/"2026-12-07"
ranks={row["case"]:row["tri_rank"] for line in (root/"k513b.jsonl").read_text().splitlines() if (row:=json.loads(line))["planted"]}
for case in ["success","fail70","fail60"]:
    z=np.load(root/"k513"/(case+".npz"))
    X=z["X640"];A=z["A"];marks=z["marks"].astype(bool);k=int(marks.sum());n=len(A)
    g=X@X.T
    # Extract all graph triangles narrower than a threshold, retaining a provably sufficient prefix.
    a,b=np.triu_indices(n,1); vals=g[a,b][A[a,b]==1]
    t=np.sort(vals)[-40000]
    while True:
        M=(A==1)&(g>=t)
        tris=[]
        for a in range(n):
            v=np.flatnonzero(M[a]);v=v[v>a]
            i,j=np.nonzero(np.triu(M[np.ix_(v,v)],1))
            b,c=v[i],v[j]
            tris.extend(zip(np.minimum(np.minimum(g[a,b],g[a,c]),g[b,c]),[a]*len(b),b,c))
        if len(tris)>=5000:break
        t-=.05
    tris.sort(reverse=True)
    top=np.array([s[1:] for s in tris[:5000]])
    pure=int(np.flatnonzero(marks[top].all(axis=1))[0])+1
    first=ranks[case]
    print(case,"k",k,"R",pure,"first successful decoder index in K513b",first)
    for pos in sorted({pure,first}):
        tri=top[pos-1]; u=X[tri].sum(0); u/=np.linalg.norm(u)
        S=np.sort(np.argsort(-(X@u))[:k])
        hits=[int(marks[S].sum())]
        history=[tuple(S)]
        for _ in range(40):
            counts=A[:,S].sum(1)+np.isin(np.arange(n),S)
            S2=np.sort(np.argsort(counts,kind="stable")[-k:])
            if np.array_equal(S,S2):break
            S=S2
            hits.append(int(marks[S].sum()))
            history.append(tuple(S))
            if hits[-1]==k:break
        print("  index",pos,"marked in triangle",marks[tri].sum(),"overlaps", hits[:18], "final", hits[-1], "two-cycle", len(history)>=3 and history[-1]==history[-3] and history[-2]!=history[-1])
        if pos==first: assert hits[-1]==k
