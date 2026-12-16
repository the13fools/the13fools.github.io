// Agent: Larch (Claude Code) · 2026-12-15
// The obstruction in one picture: singularity (prongs) -> lifts of the tip rotation in SU(2) -> parity of the count.
// Sources: Alpöge–Claude full text §1.3, §23 (Def. 23.1, Lemma 23.6, Thm 23.5), Appendix F; OpenAI Yamabe §10.2–10.4.
'use strict';
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (parent) parent.appendChild(e);
    return e;
  };
  const txt = (parent, x, y, s, attrs = {}) => { const t = el('text', { x, y, class: 'lbl', ...attrs }, parent); t.textContent = s; return t; };

  const CASES = {
    s4: {
      p: 1,
      label: 'ζ² = u · cone π',
      h1: 'One prong, index +½',
      t1: 'Gluing back along the old meridian z leaves a one-prong singularity: ζ² = u, a pole of the quadratic differential. Carry an arrow around it and it comes back reversed. The reversal also occurs with three prongs.',
      h2: 'Only the central root',
      roots: [{ deg: 180, label: '−1', central: true }],
      t2: 'The one-prong picture has no third-turn symmetry. After one full turn we need h = −1. This choice leaves the frame fixed.',
      h3: 'No solutions in the model',
      ledger: [
        { color: 'var(--blue)', name: 'all types', what: 'both SU(2) entries pinned at −1 along their paths', out: 'empty' },
      ],
      total: 'Model count · even',
      verdict: 'This one-prong model gives an even count. Evenness alone would allow 2, 4 or any other even number. The vanishing of the degree on ordinary S⁴ comes from a separate argument in Theorem B.',
      bad: false,
    },
    x: {
      p: 3,
      label: 'ζ² = u³ · cone 3π',
      h1: 'Three prongs, index −½',
      t1: 'Gluing along 3z − δ makes three half-turns of ζ: ζ² = u³, a simple zero with cone angle 3π. The screw motion around the core turns the prongs by a third.',
      h2: 'A non-central cube root of −1',
      roots: [{ deg: 60, label: 'exp(πj/3)', central: false }, { deg: 180, label: '−1', central: true }, { deg: 300, label: 'exp(−πj/3)', central: false }],
      t2: 'Now three steps must take us to −1. The blue choice is −1 itself. The two red choices take 60° steps in opposite directions. They give the same type after a change of coordinates, and turn the frame with the prongs.',
      h3: 'One type survives',
      ledger: [
        { color: 'var(--rust)', name: 'y₀₀ = (exp(−πj/3), exp(−πj/3))', what: 'opens to the seed, regular and unique', out: 'odd' },
        { color: 'var(--blue)', name: '(exp(−πj/3), −1)', what: 'one entry stays at −1', out: 'empty' },
        { color: 'var(--blue)', name: '(−1, exp(−πj/3))', what: 'one entry stays at −1', out: 'empty' },
        { color: 'var(--blue)', name: '(−1, −1)', what: 'both pinned', out: 'empty' },
        { color: 'var(--muted)', name: 'types with flux', what: 'paired off by a reflection of the model', out: 'even' },
        { color: 'var(--muted)', name: 'charge conjugation', what: 'swaps two classes (ij = −ji)', out: '× 2' },
      ],
      total: 'Degree = 2 × odd ≠ 0',
      verdict: 'Alpöge–Claude argue that on ordinary S⁴ this degree must be zero. On X they obtain twice an odd number. That can never be zero, so their argument rules out a diffeomorphism to ordinary S⁴.',
      bad: true,
    },
    e: {
      p: 3,
      label: 'rim 3π · quotient cone 2π/3',
      h1: 'A rim that turns 3π',
      t1: 'After cutting, one polygon’s rim develops through 3π. Its C₃ quotient is a disk with a cone point of angle 2π/3, the same three-fold singularity. The other two polygons turn 2π.',
      h2: 'Two kinds of cube root',
      roots: [{ deg: 60, label: 'x = ⅙', central: false }, { deg: 180, label: 'x = ½', central: true }, { deg: 300, label: '(x = ⅚)', central: false }],
      t2: 'The two types are again a 60° step (x = ⅙) and a 180° step (x = ½). For each type the paper allows three extra twists of a line, y = 0, ⅓ or −⅓. This gives six cases.',
      h3: 'One sector survives mod 3',
      ledger: [
        { color: 'var(--rust)', name: 'x = ⅙, y = 0', what: 'opens to x = ¼: the square’s one solution', out: '±1' },
        { color: 'var(--blue)', name: 'x = ⅙, y = ±⅓', what: 'end at y = ±½, an empty sector', out: '0' },
        { color: 'var(--blue)', name: 'x = ½, y ∈ {0, ±⅓}', what: 'three equal degrees', out: '≡ 0 mod 3' },
        { color: 'var(--muted)', name: 'triangle, quadrilateral', what: 'turn 2π, deform to the square', out: '±1 each' },
      ],
      total: 'Degree ≡ ±1 (mod 3)',
      verdict: 'The OpenAI preprint argues that a metric of positive scalar curvature would force the degree to vanish. The computed degree leaves remainder 1 or 2 after division by 3. This would rule out such a metric on E, while ordinary S⁴ has the round metric.',
      bad: true,
    },
  };

  // The compact preview and detailed comparison use the same figures and cases.
  const query = new URLSearchParams(location.search);
  const preview = document.getElementById('full-count');
  const scenes = {
    equator: 'the spanning membrane', lasagna: 'the torus pairs',
    boundary: 'the cork twist', comb: 'the cork interior', whitney: 'the Whitney disk'
  };
  const readKey = {
    s4: 'Trace one step from 1 to −1. Only a half-turn works. The model has no surviving solutions. The separate vanishing theorem for ordinary S⁴ is the baseline for X.',
    x: 'Take three equal steps from 1 to −1. Three steps of 60° work as well as three of 180°. The extra choices allow a contribution that survives cancellation in the paper’s calculation.',
    e: 'The three-prong pattern also appears in E. Try grouping contributions in threes. One group of three cancels modulo 3, but a single contribution of +1 or −1 remains.'
  };
  let current = Object.hasOwn(CASES, query.get('case')) ? query.get('case') : preview ? 's4' : 'x';

  function connectViews() {
    const link = preview || document.getElementById('return-model');
    const dest = new URL(link.href);
    dest.searchParams.set('case', current);
    if (preview) {
      document.getElementById('read-key').textContent = readKey[current];
      link.textContent = {s4:'Inspect the S⁴ model →',x:'Follow the count for X →',e:'Follow the count for E →'}[current];
    } else {
      const view = query.get('view');
      if (Object.hasOwn(scenes, view)) {
        for (const key of ['view','at','yaw','pitch']) {
          if (query.has(key)) dest.searchParams.set(key, query.get(key));
        }
        link.textContent = '← Return to ' + scenes[view];
      }
      const tori = document.getElementById('torus-model');
      const url = new URL(tori.href);
      url.searchParams.set('case', current);
      tori.href = url.href;
    }
    link.href = dest.href;
  }

  function drawSingularity(c) {
    const svg = document.getElementById('ob-sing');
    svg.replaceChildren();
    const cx = 150, cy = 128, R = 108, p = c.p, k = p / 2;
    el('circle', { cx, cy, r: R, fill: '#fffefa', stroke: '#d5ded8' }, svg);
    const span = 2 * Math.PI / p;
    for (let s = 0; s < p; s++) {
      for (const lev of [0.05, 0.13, 0.25, 0.4, 0.58, 0.8]) {
        let d = '', pen = false;
        for (let i = 1; i < 260; i++) {
          const phi = s * span + span * i / 260, r = Math.pow(lev / Math.abs(Math.sin(k * phi)), 1 / k);
          if (r > 1) { pen = false; continue; }
          d += (pen ? ' L' : ' M') + (cx + R * r * Math.cos(phi)).toFixed(1) + ',' + (cy - R * r * Math.sin(phi)).toFixed(1); pen = true;
        }
        el('path', { d, fill: 'none', stroke: 'var(--teal)', 'stroke-width': 1.3, 'stroke-opacity': .85 }, svg);
      }
      el('line', { x1: cx, y1: cy, x2: cx + R * Math.cos(s * span), y2: cy - R * Math.sin(s * span), stroke: 'var(--ink)', 'stroke-width': 2.4 }, svg);
    }
    el('circle', { cx, cy, r: 5, fill: 'var(--rust)' }, svg);
    txt(svg, cx, 252, c.label, { 'text-anchor': 'middle' });
  }

  function drawLifts(c) {
    const svg = document.getElementById('ob-lifts');
    svg.replaceChildren();
    const cx = 150, cy = 122, R = 86;
    el('circle', { cx, cy, r: R, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 1.3 }, svg);
    el('line', { x1: cx - R - 10, y1: cy, x2: cx + R + 10, y2: cy, stroke: '#cedad2' }, svg);
    txt(svg, cx + R + 12, cy + 4, '1', { class: 'lbl muted' });
    txt(svg, cx, cy - R - 10, 'j', { class: 'lbl muted', 'text-anchor': 'middle' });
    el('circle', { cx: cx + R, cy, r: 4, fill: '#fffefa', stroke: 'var(--ink)' }, svg);
    for (const r of c.roots) {
      const a = r.deg * Math.PI / 180, x = cx + R * Math.cos(a), y = cy - R * Math.sin(a);
      el('circle', { cx: x, cy: y, r: 8, fill: r.central ? 'var(--blue)' : 'var(--rust)' }, svg);
      const lx = cx + (R + 13) * Math.cos(a), ly = cy - (R + 24) * Math.sin(a) + 4;
      txt(svg, lx, ly, r.label, { 'text-anchor': Math.cos(a) > 0.2 ? 'start' : Math.cos(a) < -0.2 ? 'end' : 'middle', 'font-size': 12 });
    }
    txt(svg, 14, 246, `h${c.p === 1 ? '' : '³'} = −1`, { 'font-size': 13 });
    el('circle', { cx: 99, cy: 242, r: 5, fill: 'var(--rust)' }, svg); txt(svg, 109, 246, 'non-central', { class: 'lbl muted', 'font-size': 11 });
    el('circle', { cx: 205, cy: 242, r: 5, fill: 'var(--blue)' }, svg); txt(svg, 215, 246, 'central', { class: 'lbl muted', 'font-size': 11 });
  }

  function render() {
    const c = CASES[current];
    document.querySelectorAll('#obstruction [data-case]').forEach(b => b.setAttribute('aria-pressed', b.dataset.case === current));
    for (const [id, key] of [['ob-h1', 'h1'], ['ob-t1', 't1'], ['ob-h2', 'h2'], ['ob-t2', 't2'], ['ob-h3', 'h3'], ['ob-total', 'total'], ['ob-verdict', 'verdict']]) {
      const target = document.getElementById(id);
      if (target) target.textContent = c[key];
    }
    document.getElementById('ob-verdict').classList.toggle('bad', c.bad);
    connectViews();
    drawSingularity(c);
    drawLifts(c);
    if (preview) return;
    const ul = document.getElementById('ob-ledger');
    ul.replaceChildren();
    for (const row of c.ledger) {
      const li = document.createElement('li');
      const dot = document.createElement('span'); dot.className = 'dot'; dot.style.background = row.color;
      const mid = document.createElement('span');
      const b = document.createElement('b'); b.textContent = row.name;
      const em = document.createElement('em'); em.textContent = ' ' + row.what;
      mid.append(b, document.createElement('br'), em);
      const out = document.createElement('span'); out.className = 'out'; out.textContent = row.out;
      li.append(dot, mid, out);
      ul.appendChild(li);
    }
  }

  document.querySelectorAll('#obstruction [data-case]').forEach(b => b.onclick = () => {
    current = b.dataset.case;
    render();
    if (location.protocol.startsWith('http')) {
      const url = new URL(location.href);
      url.searchParams.set('case', current);
      history.replaceState(history.state, '', url);
    }
  });
  render();
})();
