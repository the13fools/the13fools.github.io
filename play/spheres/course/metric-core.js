// An SO(3) teaching model for the triangle experiment in Shape from Metric.
// The solver sees a length chart and a rotation on each face, never target vertices.
const Metric = (() => {
  'use strict';
  const {Vector3: V, Quaternion: Q, Matrix4: M} = THREE;
  const z = new V(0, 0, 1);
  const diff = (p, q) => new V().subVectors(p, q);
  const centroid = pts => pts.reduce((sum, p) => sum.add(p), new V()).divideScalar(pts.length);

  // Fixtures supply consistent lengths, incidence and a starting rotation per face.
  function patch(kind) {
    if (kind === 'pair') return {
      points: [new V(-.5, 0, 0), new V(.5, 0, 0), new V(0, Math.sqrt(.75), 0), new V(0, -Math.sqrt(.75), 0)],
      cells: [[0, 1, 2], [1, 0, 3]]
    };
    const points = [], cells = [], ids = new Map();
    const r = kind === 'sheet' ? 2 : 3;
    const get = (i, j) => ids.get(i + ',' + j);
    for (let j = -r; j <= r; ++j) for (let i = -r; i <= r; ++i) {
      if (Math.abs(i + j) > r) continue;
      const x = i + .5*j, y = Math.sqrt(.75)*j;
      const h = kind === 'dome' ? -0.205*(x*x + y*y) : kind === 'saddle' ? .245*(x*x - y*y) : 0;
      ids.set(i + ',' + j, points.length);
      points.push(new V(x, y, h));
    }
    for (let j = -r; j < r; ++j) for (let i = -r; i < r; ++i) {
      const a = get(i,j), b = get(i+1,j), c = get(i,j+1), d = get(i+1,j+1);
      if (b == null || c == null) continue;
      if (a != null) cells.push([a,b,c]);
      if (d != null) cells.push([b,d,c]);
    }
    return {points, cells};
  }

  function sphere() {
    const points = [], cells = [], phi = (1 + Math.sqrt(5))/2;
    for (const a of [-1,1]) for (const b of [-phi,phi])
      points.push(new V(0,a,b), new V(a,b,0), new V(b,0,a));
    const midpoints = new Map();
    function mid(a,b) {
      const key = Math.min(a,b)*12 + Math.max(a,b);
      if (!midpoints.has(key)) {
        midpoints.set(key, points.length);
        points.push(points[a].clone().add(points[b]).setLength(points[0].length()));
      }
      return midpoints.get(key);
    }
    for (let i=0; i<12; i++) for (let j=i+1; j<12; j++) for (let k=j+1; k<12; k++) {
      const p = points[i], q = points[j], r = points[k];
      if (Math.max(p.distanceTo(q), p.distanceTo(r), q.distanceTo(r)) > 2.01) continue;
      const [a,b,c] = diff(q,p).cross(diff(r,p)).dot(p) > 0 ? [i,j,k] : [i,k,j];
      const ab = mid(a,b), bc = mid(b,c), ca = mid(c,a);
      cells.push([a,ab,ca], [ab,b,bc], [bc,c,ca], [ab,bc,ca]);
    }
    return {points, cells};
  }

  // Pin vertex zero to remove just the translation nullspace. Factor the reduced
  // combinatorial Laplacian once, then solve L X = incidence^T * desiredEdges.
  function makeIntegrator(n, edges) {
    const L = Array.from({length:n}, () => new Float64Array(n));
    for (const {a,b} of edges) {
      ++L[a][a]; ++L[b][b]; --L[a][b]; --L[b][a];
    }
    for (let i=1; i<n; i++) for (let j=1; j<=i; j++) {
      let d = L[i][j];
      for (let k=1; k<j; k++) d -= L[i][k]*L[j][k];
      L[i][j] = i === j ? Math.sqrt(d) : d/L[j][j];
    }
    const x = Array.from({length:n}, () => new V());
    return () => {
      for (const v of x) v.set(0,0,0);
      for (const e of edges) for (const s of e.sides) {
        const w = e.length / e.sides.length;
        x[e.a].addScaledVector(s.u, -w);
        x[e.b].addScaledVector(s.u, w);
      }
      for (let i=1; i<n; i++) {
        for (let j=1; j<i; j++) x[i].addScaledVector(x[j], -L[i][j]);
        x[i].divideScalar(L[i][i]);
      }
      for (let i=n-1; i>=1; i--) {
        for (let j=i+1; j<n; j++) x[i].addScaledVector(x[j], -L[j][i]);
        x[i].divideScalar(L[i][i]);
      }
      x[0].set(0,0,0);
      const c = centroid(x);
      for (const v of x) v.sub(c);
      return x;
    };
  }

  function create(kind) {
    const {points, cells} = typeof kind === 'object' ? kind : kind === 'sphere' ? sphere() : patch(kind);
    const edgeMap = new Map();
    const faces = cells.map((ids, id) => {
      const [a,b,c] = ids.map(i => points[i]);
      const t = diff(b,a).normalize(), n = t.clone().cross(diff(c,a)).normalize();
      const h = n.clone().cross(t);
      const q = new Q().setFromRotationMatrix(new M().makeBasis(t,h,n));
      const local = [new V(), new V(a.distanceTo(b),0,0), new V(diff(c,a).dot(t),diff(c,a).dot(h),0)];
      const origin = centroid(local);
      local.forEach(v => v.sub(origin));
      const f = {id, ids, q, local, normal:n, torque:new V(), seams:[], pinned:false};
      for (let i=0; i<3; ++i) {
        const j = (i+1)%3;
        // Compare both copies from the lower to the higher vertex ID, even
        // though oriented face boundaries run in opposite directions.
        const [s,r] = ids[i] < ids[j] ? [i,j] : [j,i];
        const a = ids[s], b = ids[r], key = a*points.length+b;
        const arrow = diff(local[r],local[s]);
        if (!edgeMap.has(key)) edgeMap.set(key, {a,b,length:arrow.length(),sides:[]});
        const e = edgeMap.get(key);
        e.sides.push({face:f, s, r, local:arrow.normalize(), u:new V()});
      }
      return f;
    });
    const edges = [...edgeMap.values()], seams = edges.filter(e => e.sides.length === 2);
    for (const e of seams) for (const s of e.sides) s.face.seams.push(e);
    const integrate = makeIntegrator(points.length,edges);
    const spin = new Q(), t = new V(), bend = new V();
    const model = {faces, edges, seams, beta:.004, evaluate, step, fit, turn, scramble};

    function turn(f, axis, radians) {
      f.q.premultiply(spin.setFromAxisAngle(axis, radians)).normalize();
    }
    function scramble(seed, amount) {
      function rand() {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return seed/4294967296;
      }
      for (const f of faces) if (!f.pinned) {
        const axis = new V(rand()-.5,rand()-.5,rand()-.5).normalize();
        turn(f, axis, amount*(rand()-.5)*2);
      }
      return evaluate();
    }
    function evaluate() {
      for (const f of faces) {
        f.normal.copy(z).applyQuaternion(f.q);
        f.torque.set(0,0,0);
      }
      for (const e of edges) for (const s of e.sides) s.u.copy(s.local).applyQuaternion(s.face.q);
      let mismatch = 0, curvature = 0;
      for (const e of seams) {
        const [a,b] = e.sides, i = a.face, j = b.face;
        mismatch += .5*a.u.distanceToSquared(b.u);
        curvature += .5*i.normal.distanceToSquared(j.normal);
        // Opposite negative angular gradients at the two ends of each adjacency.
        t.crossVectors(a.u,b.u).addScaledVector(bend.crossVectors(i.normal,j.normal), model.beta);
        i.torque.add(t);
        j.torque.sub(t);
      }
      model.mismatch = mismatch;
      model.bending = model.beta*curvature;
      model.energy = mismatch + model.bending;
      return model.energy;
    }
    // Angular Hessian bound 2 * max degree * (1 + beta), degree <= 3.
    function step(rate = .28) {
      for (const f of faces) if (!f.pinned) {
        const scale = f.torque.length();
        if (scale > 1e-14) turn(f, t.copy(f.torque).divideScalar(scale), rate*scale/(1+model.beta));
      }
      return evaluate();
    }
    function fit() {
      const x = integrate();
      let err = 0;
      for (const e of edges) err += (x[e.a].distanceTo(x[e.b])/e.length - 1)**2;
      model.strain = Math.sqrt(err/edges.length);
      return x;
    }
    evaluate();
    return model;
  }
  return {create};
})();
