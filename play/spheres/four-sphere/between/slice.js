// Alder's 4-simplex strip slicer, adapted for Spheres & Knots by Rowan.
// Projection coordinates are only for drawing. The incidences below determine topology.
(function () {
  'use strict';

  const D = window.STRIP_DATA;
  if (!D) return;

  const STEP = D.step; // 0.13
  const V = D.v;       // 324
  const N = D.n;       // 2094
  const EVENTS = D.events; // 27 Morse surgeries

  // Unpack exact vertex coordinates
  const X0 = new Float64Array(V);
  const Y0 = new Float64Array(V);
  const ZX = new Float64Array(V);
  const ZY = new Float64Array(V);
  const ZZ = new Float64Array(V);
  for (let i = 0; i < V; i++) {
    X0[i] = D.xy[i][0] / 1e8;
    Y0[i] = D.xy[i][1] / 1e8;
    ZX[i] = D.z[i][0] / 10000;
    ZY[i] = D.z[i][1] / 10000;
    ZZ[i] = D.z[i][2] / 10000;
  }

  // Pre-sort each cell's 5 vertices for fast canonical triangle keys, while also keeping raw facet adjacency
  const C_SORT = new Uint16Array(N * 5);
  const ADJ_SORT = new Int32Array(N * 5);
  const CELL_LO = new Float64Array(N);
  const CELL_HI = new Float64Array(N);

  for (let i = 0; i < N; i++) {
    const raw = D.cells[i];
    const pairs = [0, 1, 2, 3, 4].map((k) => ({ v: raw[k], nb: D.adj[i][k] }));
    pairs.sort((a, b) => a.v - b.v);
    let lo = 1e9;
    let hi = -1e9;
    for (let k = 0; k < 5; k++) {
      C_SORT[5 * i + k] = pairs[k].v;
      ADJ_SORT[5 * i + k] = pairs[k].nb;
    }
    for (let a = 0; a < 5; a++) {
      const va = pairs[a].v;
      const ya = Y0[va];
      for (let b = a + 1; b < 5; b++) {
        const vb = pairs[b].v;
        const yb = Y0[vb];
        if ((ya <= 0 && yb >= 0) || (yb <= 0 && ya >= 0)) {
          if (ya === yb) continue;
          const xc = (X0[va] * yb - X0[vb] * ya) / (yb - ya);
          if (xc < lo) lo = xc;
          if (xc > hi) hi = xc;
        }
      }
    }
    CELL_LO[i] = lo;
    CELL_HI[i] = hi;
  }

  // Precompute all 10 triangle combinations of 5 sorted vertices (with 5-bit mask and indices)
  const TRI10 = [];
  for (let a = 0; a < 5; a++) {
    for (let b = a + 1; b < 5; b++) {
      for (let c = b + 1; c < 5; c++) {
        TRI10.push({ a, b, c, mask: (1 << a) | (1 << b) | (1 << c) });
      }
    }
  }
  // For each facet k (opposite vertex k in 0..4), which of the 10 triangles lie in facet k?
  const FACET_TRIS = [0, 1, 2, 3, 4].map((k) => {
    const bit = 1 << k;
    const list = [];
    for (let t = 0; t < 10; t++) {
      if ((TRI10[t].mask & bit) === 0) list.push(t);
    }
    return list;
  });


  // Recompute thresholds from the integer-scaled planar coordinates. Move
  // away from every mesh crossing, including those that only retile the cut.
  const crossings = new Map();
  for (const cell of D.cells) for (const a of cell) for (const b of cell) {
    if (a >= b || Y0[a]*Y0[b] >= 0) continue;
    const x = (X0[a]*Y0[b]-X0[b]*Y0[a])/(Y0[b]-Y0[a]);
    if (x >= -STEP && x <= 0) crossings.set(a*V+b,x);
  }
  const edges = [...crossings.values()].sort((a,b)=>b-a);
  const knots = [0,...EVENTS.map(ev=>{
    const [a,b] = ev.local_edge;
    const x = crossings.get(Math.min(a,b)*V+Math.max(a,b));
    if (Math.abs(ev.xc-x)>1e-9 || !Number.isFinite(x)) throw Error('Unknown crossing');
    ev.xc=x;
    ev.cells=new Set();
    D.cells.forEach((c,i)=>{if(c.includes(a)&&c.includes(b))ev.cells.add(i)});
    return x;
  }),-STEP];
  function toX(t) {
    const k = Math.min(27,Math.floor(t));
    return knots[k]+(knots[k+1]-knots[k])*(t-k);
  }
  function toTime(x) {
    const k = Math.max(1,knots.findIndex(v=>v<=Math.max(-STEP,x)));
    return k-1+(x-knots[k-1])/(knots[k]-knots[k-1]);
  }
  const eps = Math.min(1e-9,...edges.slice(1).map((x,i)=>(edges[i]-x)/8));
  function safePx(x) {
    for (const xc of edges) if (Math.abs(x-xc)<eps) return xc+(x>xc?eps:-eps);
    return x;
  }

  // Live exact 4-simplex slicer at (px, 0)
  const X_SHIFT = new Float64Array(V);
  function sliceAt(rawPx) {
    const px = safePx(rawPx);
    for (let i = 0; i < V; i++) X_SHIFT[i] = X0[i] - px;

    // Map canonical triangle key -> slice vertex index
    const triVertMap = new Map();
    const vx = [];
    const vy = [];
    const vz = [];

    function getSliceVertex(va, vb, vc) {
      const key = (va * V + vb) * V + vc;
      const got = triVertMap.get(key);
      if (got !== undefined) return got;
      const xa = X_SHIFT[va];
      const ya = Y0[va];
      const xb = X_SHIFT[vb];
      const yb = Y0[vb];
      const xc = X_SHIFT[vc];
      const yc = Y0[vc];
      const det = xa * (yb - yc) + xb * (yc - ya) + xc * (ya - yb);
      const inv = 1 / det;
      const la = (xb * yc - xc * yb) * inv;
      const lb = (xc * ya - xa * yc) * inv;
      const lc = (xa * yb - xb * ya) * inv;
      const idx = vx.length;
      vx.push(la * ZX[va] + lb * ZX[vb] + lc * ZX[vc]);
      vy.push(la * ZY[va] + lb * ZY[vb] + lc * ZY[vc]);
      vz.push(la * ZZ[va] + lb * ZZ[vb] + lc * ZZ[vc]);
      triVertMap.set(key, idx);
      return idx;
    }

    const activeCells = [];
    const cellToLocal = new Int32Array(N).fill(-1);
    const polyVerts = [];
    const hitMasks = [];

    for (let i = 0; i < N; i++) {
      if (px <= CELL_LO[i] || px >= CELL_HI[i]) continue;
      const base = 5 * i;
      const locTris = [];
      const locMasks = [];
      let fullBit = 0;
      for (let t = 0; t < 10; t++) {
        const T = TRI10[t];
        const va = C_SORT[base + T.a];
        const vb = C_SORT[base + T.b];
        const vc = C_SORT[base + T.c];
        const xa = X_SHIFT[va];
        const ya = Y0[va];
        const xb = X_SHIFT[vb];
        const yb = Y0[vb];
        const xc = X_SHIFT[vc];
        const yc = Y0[vc];
        const c1 = xa * yb - ya * xb;
        const c2 = xb * yc - yb * xc;
        const c3 = xc * ya - yc * xa;
        if ((c1 > 0 && c2 > 0 && c3 > 0) || (c1 < 0 && c2 < 0 && c3 < 0)) {
          locTris.push(getSliceVertex(va, vb, vc));
          locMasks.push(T.mask);
          fullBit |= 1 << t;
        }
      }
      const m = locTris.length;
      if (m < 3) continue;

      // Order polygon vertices cyclically around perimeter:
      // Two 3-subsets of a 5-set share a facet tetrahedron iff (m_p | m_q) !== 31!
      let ordered;
      if (m === 3) {
        ordered = locTris;
      } else if (m === 4) {
        const m0 = locMasks[0];
        let n1 = -1;
        let opp = -1;
        let n2 = -1;
        for (let q = 1; q < 4; q++) {
          if ((m0 | locMasks[q]) === 31) opp = q;
          else if (n1 < 0) n1 = q;
          else n2 = q;
        }
        ordered = [locTris[0], locTris[n1], locTris[opp], locTris[n2]];
      } else {
        ordered = [locTris[0]];
        let prev = -1;
        let cur = 0;
        for (let step = 1; step < m; step++) {
          let nxt = -1;
          for (let q = 0; q < m; q++) {
            if (q !== cur && q !== prev && (locMasks[cur] | locMasks[q]) !== 31) {
              nxt = q;
              break;
            }
          }
          if (nxt < 0) break;
          ordered.push(locTris[nxt]);
          prev = cur;
          cur = nxt;
        }
      }

      const li = activeCells.length;
      activeCells.push(i);
      cellToLocal[i] = li;
      polyVerts.push(ordered);
      hitMasks.push(fullBit);
    }

    // Build slice adjacency across facet tetrahedra
    const F = activeCells.length;
    const adj = Array.from({ length: F }, () => []);
    for (let li = 0; li < F; li++) {
      const cid = activeCells[li];
      const bits = hitMasks[li];
      for (let k = 0; k < 5; k++) {
        const ft = FACET_TRIS[k];
        let hits = 0;
        for (let j = 0; j < 4; j++) if (bits & (1 << ft[j])) hits++;
        if (hits > 0) {
          const nbCell = ADJ_SORT[5 * cid + k];
          if (nbCell >= 0) {
            const nbLoc = cellToLocal[nbCell];
            if (nbLoc >= 0) adj[li].push(nbLoc);
          }
        }
      }
    }

    // Connected components + exact V, E, F, chi, genus
    const compOf = new Int32Array(F).fill(-1);
    const comps = [];
    let cidComp = 0;
    for (let s = 0; s < F; s++) {
      if (compOf[s] >= 0) continue;
      const q = [s];
      compOf[s] = cidComp;
      const vset = new Set();
      let e2 = 0;
      for (let qi = 0; qi < q.length; qi++) {
        const u = q[qi];
        const pv = polyVerts[u];
        for (let j = 0; j < pv.length; j++) vset.add(pv[j]);
        const nbs = adj[u];
        e2 += nbs.length;
        for (let j = 0; j < nbs.length; j++) {
          const w = nbs[j];
          if (compOf[w] < 0) {
            compOf[w] = cidComp;
            q.push(w);
          }
        }
      }
      const cV = vset.size;
      const cF = q.length;
      const cE = e2 >> 1;
      const chi = cV - cE + cF;
      const g = 1 - chi / 2;
      comps.push({ id: cidComp, g, chi, V: cV, E: cE, F: cF, faces: q });
      cidComp++;
    }


    comps.sort((a,b)=>b.F-a.F);
    const rank = new Int32Array(comps.length);
    comps.forEach((c,i)=>rank[c.id]=i);
    return {
      px, vx, vy, vz, polyVerts, comps, activeCells,
      polyRoleRank: Int32Array.from(compOf,c=>rank[c]),
      totalV: vx.length, totalE: comps.reduce((v,c)=>v+c.E,0),
      totalF:F, totalChi:comps.reduce((v,c)=>v+c.chi,0)
    };
  }
  window.Strip = {sliceAt, toX, toTime, edges, knots, events: EVENTS, step: STEP};
})();
