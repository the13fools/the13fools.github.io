// Energy Lab on larger graphs: the relaxation runs here, off the page's thread (Wren, 2026-12-02).
importScripts('lab-core.js?v=4');
const L = self.LabCore;
let G = null, graphKey = '', X = null, S = null, dim = 3, P = null, rule = 'lab', cap = 2;
let top = null, pick = null;   // the graph's 50 tightest triangles, and the one whose centre is nearest the clique's direction (triangle globe)
let gen = 0, running = false, steps = 0, target = 0, last = null, msPerStep = null, sets = null, ctrl = null, token = 0;

function stats() {
  L.gram(G, X, dim, S); top = L.tightestTriangles(G, S, 50, top && top.map(c => c.tri)); pick = L.nearestTriangle(X, dim, top, G.marked, pick, 1);
  return { pick, step: steps, clique: L.meanAngle(G, S, G.marked), ctrl: L.meanAngle(G, S, ctrl), all: L.meanAngleAll(G, S),
    z: L.pairZ(X, dim, G.marked, sets), E: last ? last.E : null, ms: msPerStep };
}
function frame(extra) {
  const st = stats(), Xf = Float32Array.from(X);
  self.postMessage(Object.assign({ type: 'frame', gen, X: Xf, dim, running, target }, st, extra || {}), [Xf.buffer]);
}
function rank() { L.gram(G, X, dim, S); const t = performance.now(), r = L.triangleRank(G, S); return Object.assign(r, { rankMs: performance.now() - t }); }

function tick(my) {
  if (!running || my !== token) return;
  const t0 = performance.now(); let done = 0;
  try {
    do { last = L.step(G, X, P, S, rule, 0.05, cap); steps++; done++; } while (steps < target && performance.now() - t0 < 120);
  } catch (e) { running = false; self.postMessage({ type: 'error', gen, message: String(e.message || e) }); frame(); return; }
  const ms = (performance.now() - t0) / done; msPerStep = msPerStep === null ? ms : 0.7 * msPerStep + 0.3 * ms;
  if (steps >= target) { running = false; frame({ finished: true, rank: rank() }); }
  else { frame(); setTimeout(() => tick(my), 0); }
}

self.onmessage = ev => {
  const m = ev.data;
  try {
    if (m.cmd === 'setup') {
      running = false; token++; gen = m.gen;
      const key = [m.kind, m.n, m.k, m.gseed].join(':'), t0 = performance.now();
      if (key !== graphKey) { G = L.prepare(L.makeGraph(m.kind, m.n, m.k, m.gseed)); graphKey = key;
        sets = L.randomSets(m.n, m.k, 200, 0x9e37);
        const r = L.mulberry32(m.gseed * 31 + 7); ctrl = [];   // a fixed random set of unmarked vertices, the same size as the clique
        while (ctrl.length < Math.min(m.k, m.n - m.k)) { const v = Math.floor(r() * m.n); if (!G.marks[v] && !ctrl.includes(v)) ctrl.push(v); } }
      dim = m.dim; X = L.randomStart(m.n, m.sseed, dim); S = L.workspace(m.n, dim); steps = 0; last = null; msPerStep = null; top = null; pick = null;
      self.postMessage({ type: 'ready', gen, n: G.n, marks: G.marks, deg: Array.from(G.deg), T: G.T, P: G.P, prepMs: performance.now() - t0 });
      frame({ rank: rank() });
    } else if (m.cmd === 'params') {
      P = Object.assign({}, m.P, { dim }); rule = m.rule; cap = m.cap;
    } else if (m.cmd === 'run') {
      if (!G || !P) return; P.dim = dim; target = steps + m.steps; running = true; token++; const my = token; setTimeout(() => tick(my), 0);
    } else if (m.cmd === 'pause') {
      if (running) { running = false; token++; frame({ paused: true, rank: rank() }); }
    } else if (m.cmd === 'rank') {
      self.postMessage(Object.assign({ type: 'rank', gen }, rank()));
    }
  } catch (e) { running = false; self.postMessage({ type: 'error', gen, message: String(e.message || e) }); }
};
