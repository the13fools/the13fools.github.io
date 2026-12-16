// Agent: Larch (Claude Code) · 2026-12-15
// Data transcribed from: OpenAI Yamabe paper §4 (seams, table (4.1), circuits (4.2)) and
// Alpöge–Claude full text §1.1 (faces, Figure 1, pairings, folds, cells K1 K2, pairs J0 J1 J2).
'use strict';
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (parent) parent.appendChild(e);
  return e;
};

/* ---------- the shared skeleton ---------- */
// Octagon order of Alpöge's Figure 1 (clockwise from the top); long diagonals join opposite vertices.
const ORDER = ['15', '24', '35', '14', '25', '13', '45', '23'];
// OpenAI seam names after renaming a,b,c,d,e -> 1..5, and OpenAI seam numbers 0..7.
const OAI = { '13': 'ac', '14': 'ad', '15': 'ae', '23': 'bc', '24': 'bd', '25': 'be', '35': 'ce', '45': 'de' };
const SEAM = { '13': 0, '14': 1, '15': 2, '23': 3, '24': 4, '25': 5, '35': 6, '45': 7 };
// The twelve corners. Two faces meet iff their labels are disjoint, plus the two special corners.
const EDGES = [
  ['15', '24'], ['24', '35'], ['35', '14'], ['14', '25'], ['25', '13'], ['13', '45'], ['45', '23'], ['23', '15'],
  ['15', '25'], ['24', '13'], ['35', '45'], ['14', '23'],
];
const key = (a, b) => [a, b].sort().join('|');
const SPECIAL = new Set([key('15', '25'), key('35', '45')]);

// Self-check: every non-special corner has disjoint labels, and every disjoint pair is a corner.
(function check() {
  const disjoint = (a, b) => ![...a].some(ch => b.includes(ch));
  const set = new Set(EDGES.map(([a, b]) => key(a, b)));
  for (const [a, b] of EDGES) if (!SPECIAL.has(key(a, b)) && !disjoint(a, b)) throw new Error('bad corner ' + a + b);
  for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) {
    const a = ORDER[i], b = ORDER[j];
    if (disjoint(a, b) && !set.has(key(a, b))) throw new Error('missing corner ' + a + b);
  }
  if (set.size !== 12) throw new Error('expected 12 corners');
})();

// OpenAI E: the four bars (table 4.1) and four circuits (4.2), as corners in Alpöge's labels.
const BARS = [
  { name: 'A', faces: ['13', '14'] },
  { name: 'B', faces: ['15', '35'] },
  { name: 'C', faces: ['23', '25'], note: 'crossing' },
  { name: 'D′', faces: ['24', '45'] },
];
const CIRCUITS = [
  { name: 'cap 0', corners: [['13', '24'], ['14', '23'], ['23', '45']], color: 'var(--rust)', dash: '' },
  { name: 'cap 1', corners: [['13', '25'], ['14', '25']], color: 'var(--rust)', dash: '7 5' },
  { name: 'cap 2', corners: [['13', '45'], ['14', '35'], ['15', '24']], color: 'var(--blue)', dash: '' },
  { name: 'cap 3', corners: [['15', '23'], ['24', '35'], ['35', '45'], ['15', '25']], color: 'var(--green)', dash: '' },
];
// Alpöge–Claude X: pairings, folds, cells, neck pairs.
const PAIRINGS = [{ name: 'Π₁', faces: ['14', '24'], note: 'flips J' }, { name: 'Π₂', faces: ['45', '15'], note: 'keeps J' }];
const FOLDS = ['25', '35', '13', '23'];
const CELLS = [
  { name: 'K₁', corners: [['35', '45'], ['15', '24'], ['35', '14']], color: 'var(--teal)' },
  { name: 'K₂', corners: [['15', '25'], ['25', '13'], ['45', '13']], color: 'var(--gold)' },
];
const JPAIRS = [
  { name: 'J₀', corners: [['14', '25'], ['24', '35']] },
  { name: 'J₁', corners: [['14', '23'], ['24', '13']] },
  { name: 'J₂', corners: [['23', '45'], ['23', '15']] },
];

const G = document.getElementById('graph');
const C = { x: 320, y: 300 }, R = 160;
const pos = {};
ORDER.forEach((f, i) => {
  const t = (-90 + 45 * i) * Math.PI / 180;
  pos[f] = { x: C.x + R * Math.cos(t), y: C.y + R * Math.sin(t), t };
});
const opposite = (a, b) => Math.abs(ORDER.indexOf(a) - ORDER.indexOf(b)) === 4;

// Corner paths: octagon sides straight, long diagonals bowed so that they cross without meeting.
const edgeEls = {};
const gEdges = el('g', {}, G);
EDGES.forEach(([a, b], i) => {
  const p = pos[a], q = pos[b];
  let d = `M${p.x},${p.y} L${q.x},${q.y}`;
  if (opposite(a, b)) {
    const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
    const nx = -(q.y - p.y), ny = q.x - p.x, len = Math.hypot(nx, ny);
    const s = (i % 2 ? 1 : -1) * 34;
    d = `M${p.x},${p.y} Q${mx + s * nx / len},${my + s * ny / len} ${q.x},${q.y}`;
  }
  const path = el('path', { d, class: 'edge' + (SPECIAL.has(key(a, b)) ? ' special' : '') }, gEdges);
  edgeEls[key(a, b)] = path;
});

// Arcs drawn outside the octagon between two faces (bars and pairings).
// The label sits just beyond the apex of the quadratic curve.
function outerArc(a, b, push) {
  const p = pos[a], q = pos[b];
  const mid = Math.atan2((p.y + q.y) / 2 - C.y, (p.x + q.x) / 2 - C.x);
  const cx = C.x + R * push * Math.cos(mid), cy = C.y + R * push * Math.sin(mid);
  const ax = .25 * p.x + .5 * cx + .25 * q.x, ay = .25 * p.y + .5 * cy + .25 * q.y;
  return { d: `M${p.x},${p.y} Q${cx},${cy} ${q.x},${q.y}`, lx: ax + 16 * Math.cos(mid), ly: ay + 16 * Math.sin(mid) + 5 };
}
function band(layer, a, b, push, color, label, dash = '') {
  const { d, lx, ly } = outerArc(a, b, push);
  el('path', { d, fill: 'none', stroke: color, 'stroke-width': 9, 'stroke-opacity': .14, 'stroke-linecap': 'round' }, layer);
  el('path', { d, fill: 'none', stroke: color, 'stroke-width': 1.8, 'stroke-dasharray': dash }, layer);
  const t = el('text', { x: lx, y: ly, class: 'lbl', 'text-anchor': 'middle' }, layer);
  t.textContent = label;
}

const layers = { e: el('g', { class: 'overlay', opacity: 0 }, G), x: el('g', { class: 'overlay', opacity: 0 }, G) };
// OpenAI bars: one band per bar, each at its own distance so they do not overlap.
BARS.forEach((bar, i) => band(layers.e, bar.faces[0], bar.faces[1], [2.35, 2.45, 2.2, 2.6][i], '#153536', bar.name + (bar.note ? ' ✕' : ''), bar.note ? '3 4' : ''));
// Alpöge pairings
PAIRINGS.forEach((pr, i) => band(layers.x, pr.faces[0], pr.faces[1], 2.3, i ? 'var(--blue)' : 'var(--rust)', pr.name));
// Alpöge folds: a mirror bar across the face and a small reflected arrow.
FOLDS.forEach(f => {
  const p = pos[f], ux = Math.cos(p.t), uy = Math.sin(p.t);
  const ox = p.x + ux * 34, oy = p.y + uy * 34;
  el('line', { x1: ox - uy * 13, y1: oy + ux * 13, x2: ox + uy * 13, y2: oy - ux * 13, stroke: 'var(--ink)', 'stroke-width': 2.2 }, layers.x);
  el('path', { d: `M${ox - uy * 9 + ux * 6},${oy + ux * 9 + uy * 6} A9,9 0 0 1 ${ox + uy * 9 + ux * 6},${oy - ux * 9 + uy * 6}`, fill: 'none', stroke: 'var(--muted)', 'stroke-width': 1.3, 'marker-end': 'url(#tip)' }, layers.x);
});
const defs = el('defs', {}, G);
const marker = el('marker', { id: 'tip', viewBox: '0 0 6 6', refX: 3, refY: 3, markerWidth: 5, markerHeight: 5, orient: 'auto-start-reverse' }, defs);
el('path', { d: 'M0,0 L6,3 L0,6 z', fill: 'var(--muted)' }, marker);
// The torus F: fixed set of the folds on 13 and 23 (they cover one reflection of the torus base of Z1).
{
  const a = 158 * Math.PI / 180, fx = C.x + R * 1.72 * Math.cos(a), fy = C.y + R * 1.72 * Math.sin(a);
  for (const f of ['13', '23']) {
    const p = pos[f];
    el('path', { d: `M${p.x - 22},${p.y} Q${(p.x + fx) / 2 - 12},${(p.y + fy) / 2} ${fx + 18},${fy}`, fill: 'none', stroke: 'var(--rust)', 'stroke-width': 1.2, 'stroke-dasharray': '3 4' }, layers.x);
  }
  el('ellipse', { cx: fx, cy: fy, rx: 19, ry: 11, fill: '#fffefa', stroke: 'var(--rust)', 'stroke-width': 1.8 }, layers.x);
  el('path', { d: `M${fx - 8},${fy - 1} Q${fx},${fy + 5} ${fx + 8},${fy - 1} M${fx - 5},${fy + 1} Q${fx},${fy - 2} ${fx + 5},${fy + 1}`, fill: 'none', stroke: 'var(--rust)', 'stroke-width': 1.3 }, layers.x);
  const t = el('text', { x: fx, y: fy + 30, class: 'lbl', 'text-anchor': 'middle', fill: 'var(--rust)' }, layers.x);
  t.textContent = 'F';
  const t2 = el('text', { x: fx, y: fy + 46, class: 'lbl muted', 'text-anchor': 'middle' }, layers.x);
  t2.textContent = 'surgery 3z − δ';
}

// Faces
const gNodes = el('g', {}, G);
const nodeEls = {};
ORDER.forEach(f => {
  const p = pos[f];
  const g = el('g', { class: 'node' }, gNodes);
  const c = el('circle', { cx: p.x, cy: p.y, r: 25 }, g);
  const t1 = el('text', { x: p.x, y: p.y + 1 }, g); t1.textContent = f;
  const t2 = el('text', { x: p.x, y: p.y + 15, class: 'oai' }, g); t2.textContent = OAI[f];
  nodeEls[f] = c;
});

const EXPLAIN = {
  shared: `<h3>Eight faces, twelve corners</h3>
    <p>Each face is a circle bundle over a pair of pants. It is the end of the surface along one collision curve <i>kl</i>, where points <i>k</i> and <i>l</i> meet. Two faces meet in a torus corner when their labels are disjoint. That gives ten corners, and the two thick ones make twelve.</p>
    <ul>
      <li><b>15|25</b> and <b>35|45</b> are what is left where the two dropped curves, 12 and 34, used to be. OpenAI makes them orbifold points C²/±1, and Alpöge–Claude make them the ends x → 0, ∞.</li>
      <li>OpenAI’s surface has a complete Kähler–Einstein metric with scalar curvature −4 and volume 8π². Alpöge–Claude’s metrics have the same volume and the same seed curvature, but are only Kähler up to sign.</li>
    </ul>`,
  e: `<h3>OpenAI E: four bars, four caps</h3>
    <ul>
      <li><b>Bars</b> A, B, C, D′ each join two faces through a circle × interval × pair of pants. In C, marked ✕, the pants come from a once-holed torus cut along two curves meeting once.</li>
      <li>Crossing a bar and turning at a corner traces four <b>circuits</b>. Each is a 3-torus, filled by T²×D² along its base circle.</li>
      <li><span class="key" style="background:var(--blue)"></span>cap 2, a triangle, and <span class="key" style="background:var(--green)"></span>cap 3, a quadrilateral, turn 2π.</li>
      <li><span class="key" style="background:var(--rust)"></span>cap 0 and <span class="key dash" style="color:var(--rust)"></span>cap 1 merge in the degree computation into a pentagon that turns <b>3π</b>.</li>
    </ul>
    <p>Simple connectivity comes from a group-theory argument over the crossings A, B, C, D′.</p>`,
  x: `<h3>Alpöge–Claude X: two copies, folds, one surgery</h3>
    <ul>
      <li>Take <b>two copies</b> of the piece, one for each sign of the complex structure. <span class="key" style="background:var(--rust)"></span>Π₁ glues 14 to 24 and swaps the copies. <span class="key" style="background:var(--blue)"></span>Π₂ glues 45 to 15 and keeps them.</li>
      <li>Faces <b>25, 35, 13, 23</b> are <b>folded</b> onto themselves by maps covering reflections, drawn as mirrors.</li>
      <li><span class="key" style="background:var(--teal)"></span>K₁ and <span class="key" style="background:var(--gold)"></span>K₂ are cells T²×D², each closing three triangular corners. Dashed corners are where necks meet.</li>
      <li>Swapping the copies fixes one torus <b>F</b>, made from the folds on 13 and 23. The quotient is the standard S⁴ (Appendix G). Surgery on F along <b>3z − δ</b> gives X.</li>
    </ul>`,
};

function setMode(m) {
  for (const id of ['shared', 'e', 'x']) document.getElementById('m-' + id).setAttribute('aria-pressed', id === m);
  layers.e.setAttribute('opacity', m === 'e' ? 1 : 0);
  layers.x.setAttribute('opacity', m === 'x' ? 1 : 0);
  for (const [k, path] of Object.entries(edgeEls)) {
    path.style.stroke = ''; path.style.strokeWidth = ''; path.style.strokeDasharray = ''; path.style.opacity = '';
    if (m === 'shared' && SPECIAL.has(k)) { path.style.stroke = 'var(--ink)'; path.style.strokeWidth = 5; }
  }
  if (m === 'e') for (const c of CIRCUITS) for (const [a, b] of c.corners) {
    const p = edgeEls[key(a, b)]; p.style.stroke = c.color; p.style.strokeWidth = 4.2; p.style.strokeDasharray = c.dash;
  }
  if (m === 'x') {
    for (const c of CELLS) for (const [a, b] of c.corners) { const p = edgeEls[key(a, b)]; p.style.stroke = c.color; p.style.strokeWidth = 4.2; }
    for (const j of JPAIRS) for (const [a, b] of j.corners) { const p = edgeEls[key(a, b)]; p.style.strokeDasharray = '6 5'; p.style.opacity = .75; }
  }
  for (const [f, c] of Object.entries(nodeEls)) c.style.fill = m === 'x' && FOLDS.includes(f) ? '#e9efe9' : '';
  document.getElementById('explain').innerHTML = EXPLAIN[m];
}
document.getElementById('m-shared').onclick = () => setMode('shared');
document.getElementById('m-e').onclick = () => setMode('e');
document.getElementById('m-x').onclick = () => setMode('x');
setMode('shared');

/* ---------- the three-fold ending ---------- */
const D = document.getElementById('develop'), P = document.getElementById('prongs');
const trace = document.getElementById('trace'), spin = document.getElementById('spin');
let poly = 3, slope = 3;

// Rim development: edges of a square walked counterclockwise, a quarter turn at each corner.
// The 3π rim spirals inward a little at every corner so its repeated edges stay visible
// (the paper's Figure 4 separates them the same way); the 2π rim closes up exactly.
function rimPoints(halfTurns) {
  const edges = halfTurns * 2;             // 2π -> 4 edges, 3π -> 6 edges
  const cx = 160, cy = 150, s0 = 96, inset = halfTurns === 3 ? 7 : 0;
  const corners = k => { const s = s0 - inset * k; return [[cx - s, cy + s], [cx + s, cy + s], [cx + s, cy - s], [cx - s, cy - s]][k % 4]; };
  const pts = [];
  for (let k = 0; k <= edges; k++) pts.push(corners(k));
  return pts;
}
function drawDevelop() {
  D.replaceChildren();
  const f = trace.value / 1000, half = poly;
  el('rect', { x: 64, y: 54, width: 192, height: 192, fill: 'none', stroke: '#d5ded8', 'stroke-dasharray': '3 4' }, D);
  el('circle', { cx: 160, cy: 150, r: 3, fill: 'var(--muted)' }, D);
  const pts = rimPoints(half);
  const total = pts.length - 1, upto = f * total;
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let k = 1; k <= total; k++) {
    const t = Math.min(1, Math.max(0, upto - (k - 1)));
    if (t <= 0) break;
    const [x0, y0] = pts[k - 1], [x1, y1] = pts[k];
    d += ` L${x0 + (x1 - x0) * t},${y0 + (y1 - y0) * t}`;
  }
  el('path', { d: 'M' + pts.map(p => p.join(',')).join(' L'), fill: 'none', stroke: '#c9d6cf', 'stroke-width': 1.3 }, D);
  el('path', { d, fill: 'none', stroke: half === 3 ? 'var(--rust)' : 'var(--green)', 'stroke-width': 3.2, 'stroke-linejoin': 'round' }, D);
  const [sx, sy] = pts[0], [ex, ey] = pts[total];
  el('circle', { cx: sx, cy: sy, r: 5.5, fill: 'var(--ink)' }, D);
  el('circle', { cx: ex, cy: ey, r: 5.5, fill: '#fffefa', stroke: 'var(--ink)', 'stroke-width': 2 }, D);
  if (half === 3 && f >= 1) {
    el('path', { d: `M${sx + 10},${sy - 10} Q160,150 ${ex - 10},${ey + 10}`, fill: 'none', stroke: 'var(--muted)', 'stroke-dasharray': '2 3', 'marker-end': 'url(#tip2)' }, D);
    const t = el('text', { x: 176, y: 168, class: 'lbl muted' }, D); t.textContent = 'half-turn';
  }
  const m = el('marker', { id: 'tip2', viewBox: '0 0 6 6', refX: 3, refY: 3, markerWidth: 5, markerHeight: 5, orient: 'auto' }, el('defs', {}, D));
  el('path', { d: 'M0,0 L6,3 L0,6 z', fill: 'var(--muted)' }, m);
  const turns = Math.min(total, Math.floor(upto + 1e-9));
  document.getElementById('turned').textContent =
    `${turns} of ${total} edges · turned ${turns}·π/2 = ${turns === 0 ? '0' : (turns % 2 ? turns + 'π/2' : turns / 2 + 'π')}` +
    (f >= 1 ? (half === 3 ? ' · ends differ by a half-turn' : ' · closes up') : '');
}

// Level curves Im ζ = c, read up to sign, on the meridian disc: |ζ| sin-form r^k |sin(kφ)| = c with k = slope/2.
function drawProngs() {
  P.replaceChildren();
  const cx = 160, cy = 150, Rd = 128, k = slope / 2, rot = +spin.value * Math.PI / 180;
  el('circle', { cx, cy, r: Rd, fill: '#fffefa', stroke: '#d5ded8' }, P);
  const g = el('g', { transform: `rotate(${spin.value} ${cx} ${cy})` }, P);
  if (slope === 3) { // fundamental domain for a third of a turn
    const a0 = 0, a1 = 2 * Math.PI / 3;
    el('path', { d: `M${cx},${cy} L${cx + Rd * Math.cos(a0)},${cy - Rd * Math.sin(a0)} A${Rd},${Rd} 0 0 0 ${cx + Rd * Math.cos(a1)},${cy - Rd * Math.sin(a1)} Z`, fill: '#006e6812' }, g);
  }
  const prongs = slope === 3 ? [0, 2 * Math.PI / 3, 4 * Math.PI / 3] : [0];
  for (const a of prongs) el('line', { x1: cx, y1: cy, x2: cx + Rd * Math.cos(a), y2: cy - Rd * Math.sin(a), stroke: 'var(--ink)', 'stroke-width': 2.4 }, g);
  const levels = [0.04, 0.1, 0.18, 0.28, 0.4, 0.55, 0.72];
  for (const c of levels) {
    const sectors = slope === 3 ? 3 : 1, span = 2 * Math.PI / sectors;
    for (let s = 0; s < sectors; s++) {
      let d = '', pen = false;
      for (let i = 1; i < 400; i++) {
        const phi = s * span + span * i / 400;
        const sn = Math.abs(Math.sin(k * phi));
        const r = Math.pow(c / sn, 1 / k);
        if (r > 1) { pen = false; continue; }
        const x = cx + Rd * r * Math.cos(phi), y = cy - Rd * r * Math.sin(phi);
        d += (pen ? ' L' : ' M') + x.toFixed(1) + ',' + y.toFixed(1); pen = true;
      }
      el('path', { d, fill: 'none', stroke: 'var(--teal)', 'stroke-width': 1.3, 'stroke-opacity': .85 }, g);
    }
  }
  el('circle', { cx, cy, r: 4.5, fill: 'var(--rust)' }, P);
  // fixed reference ray: shows whether the rotation maps the picture to itself
  el('line', { x1: cx, y1: cy, x2: cx + Rd + 10, y2: cy, stroke: 'var(--rust)', 'stroke-dasharray': '3 3', 'stroke-width': 1.2 }, P);
  const deg = +spin.value % 360;
  const sym = slope === 3 ? [0, 120, 240].includes(deg) : deg === 0;
  document.getElementById('prongread').textContent =
    (slope === 3 ? 'three prongs · cone angle 3π · ' : 'one prong · ') +
    `rotated ${deg}°` + (sym ? ' · matches the original' : '') +
    (slope === 3 ? ' · count 2 × odd' : ' · control count even');
}

trace.oninput = drawDevelop;
spin.oninput = drawProngs;
document.getElementById('p-2').onclick = () => { poly = 2; document.getElementById('p-2').setAttribute('aria-pressed', true); document.getElementById('p-3').setAttribute('aria-pressed', false); drawDevelop(); };
document.getElementById('p-3').onclick = () => { poly = 3; document.getElementById('p-3').setAttribute('aria-pressed', true); document.getElementById('p-2').setAttribute('aria-pressed', false); drawDevelop(); };
document.getElementById('s-1').onclick = () => { slope = 1; document.getElementById('s-1').setAttribute('aria-pressed', true); document.getElementById('s-3').setAttribute('aria-pressed', false); drawProngs(); };
document.getElementById('s-3').onclick = () => { slope = 3; document.getElementById('s-3').setAttribute('aria-pressed', true); document.getElementById('s-1').setAttribute('aria-pressed', false); drawProngs(); };

let raf = 0;
document.getElementById('play').onclick = () => {
  cancelAnimationFrame(raf);
  const t0 = performance.now(), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) { trace.value = 1000; spin.value = 120; drawDevelop(); drawProngs(); return; }
  const step = now => {
    const u = Math.min(1, (now - t0) / 4200);
    trace.value = Math.round(1000 * Math.min(1, u * 1.4));
    spin.value = Math.round(120 * Math.max(0, (u - 0.6) / 0.4));
    drawDevelop(); drawProngs();
    if (u < 1) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
};
drawDevelop();
drawProngs();
