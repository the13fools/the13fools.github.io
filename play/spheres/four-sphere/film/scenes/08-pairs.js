// Cap 0 local model T² × D²: paired signed points in the normal disk, stacked 3D tori,
// and an animated smooth-ball evaluation inset for standard S⁴ (s >= 46).
// Cap count remains fixed at 4.
Film.register({
  id:'pairs', title:'Test with surfaces', end:605, kind:'Surfaces',
  task:'Zoom into cap 0. Match each signed disk point to one torus. Show the smooth-ball evaluation on standard S⁴.',
  cues:[
    [0,'One disk point picks out one whole torus in this cap.'],
    [14,'Choose two copies with opposite orientations. We have one pair.'],
    [30,'Add a second pair in the same cap.'],
    [46,'A surface patch meets the boundary of a four-ball in a link. Its Khovanov label replaces the patch.'],
    [62,'In standard S⁴ one smooth ball can contain the entire configuration. Its evaluation is a number.']
  ],
  controls:[{key:'pairs', label:'Pairs in cap 0', min:0, max:3, step:1}],
  mount({ root, overlay }) {
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const tau = 2 * Math.PI;
    const torusPt = (u, v, minor, major = 0.48) => {
      const a = major + minor * Math.cos(v);
      return V(a * Math.cos(u), a * Math.sin(u), minor * Math.sin(v));
    };

    const stackGroup = new THREE.Group();
    stackGroup.position.set(0.52, 0.27, 0);
    stackGroup.rotation.set(-1.18, 0, -0.22);

    // Pre-allocate up to 6 tori (3 opposite pairs) with meridian lines and flow beads.
    const tori = [];
    for (let i = 0; i < 6; i++) {
      const positive = i % 2 === 0;
      const color = positive ? 0x007c76 : 0xd95525;
      const minor = 0.095;
      const g = new THREE.Group();
      const pts = [], idx = [], M = 84, N = 28;
      for (let a = 0; a < M; a++) for (let b = 0; b < N; b++) {
        pts.push(...torusPt(tau * a / M, tau * b / N, minor).toArray());
        const p0 = a * N + b, p1 = ((a + 1) % M) * N + b, p2 = a * N + (b + 1) % N, p3 = ((a + 1) % M) * N + (b + 1) % N;
        idx.push(p0, p1, p2, p2, p1, p3);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.46 })));

      const gMat = new THREE.LineBasicMaterial({ color: 0x162b29, transparent: true, opacity: 0.22 });
      for (let k = 0; k < 8; k++) {
        const ring = Array.from({length: 28}, (_, j) => torusPt(tau * k / 8, tau * j / 28, minor + 0.003));
        g.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ring), gMat));
      }
      const beads = [0, Math.PI].map(offset => {
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 12),
          new THREE.MeshStandardMaterial({ color: 0xfff8df, roughness: 0.25 }));
        g.add(mesh);
        return { mesh, offset };
      });
      stackGroup.add(g);
      tori.push({ g, beads, dir: positive ? 1 : -1, minor });
    }
    root.add(stackGroup);

    // Left SVG: Cap 0 normal disk D² with 0..6 signed points + animated smooth-ball evaluation inset.
    const dotMarkup = Array.from({length: 6}, (_, i) => {
      const pos = i % 2 === 0;
      return `<g id="disk-pt-${i}" style="display:none">` +
        `<line id="disk-ldr-${i}" x1="114" y1="110" x2="222" y2="110" stroke="${pos ? '#007c76' : '#d95525'}" stroke-width="1.2" stroke-dasharray="3 3" opacity="0.55"/>` +
        `<circle id="disk-dot-${i}" cx="114" cy="110" r="10" fill="${pos ? '#007c76' : '#d95525'}" stroke="#ffffff" stroke-width="1.5"/>` +
        `<text id="disk-sym-${i}" x="114" y="114" text-anchor="middle" font-size="13" font-weight="700" fill="#ffffff">${pos ? '+' : '−'}</text>` +
      `</g>`;
    }).join('');

    overlay.innerHTML =
      `<svg viewBox="0 0 560 284" width="100%" height="100%" role="img" aria-label="Normal disk D2 in cap 0 paired with parallel oriented tori and smooth-ball evaluation" font-family="system-ui,sans-serif">` +
      `<text x="114" y="20" text-anchor="middle" font-size="13.5" font-weight="600" fill="#006f65">Normal disk D² (Cap 0)</text>` +
      `<text x="404" y="20" text-anchor="middle" font-size="13.5" font-weight="600" fill="#006f65">Parallel tori in T² × D²</text>` +
      `<rect x="194" y="8" width="104" height="20" rx="10" fill="#e6f2ed" stroke="#a6cbc0" stroke-width="1"/>` +
      `<text x="246" y="21.5" text-anchor="middle" font-size="10.5" font-weight="600" fill="#006f65">4 caps fixed</text>` +
      `<circle cx="114" cy="110" r="70" fill="#eff5f1" stroke="#6f9c90" stroke-width="1.8"/>` +
      `<line x1="44" y1="110" x2="184" y2="110" stroke="#9db5ad" stroke-dasharray="4 4"/>` +
      `<line x1="114" y1="40" x2="114" y2="180" stroke="#9db5ad" stroke-dasharray="4 4"/>` +
      `<circle cx="114" cy="110" r="2.8" fill="#173431"/>` +
      dotMarkup +
      `<text id="empty-mark" x="404" y="116" text-anchor="middle" font-size="48" font-family="Georgia,serif" fill="#8ea89f" style="display:none">∅</text>` +
      `<text id="pairs-note" x="404" y="192" text-anchor="middle" font-size="12" fill="#586c68"></text>` +

      // Animated Smooth-Ball Evaluation Inset (lower right, clear of bottom-left #detail)
      `<g id="eval-panel" transform="translate(232 200)" style="display:none">` +
        `<rect x="0" y="0" width="318" height="74" rx="10" fill="rgba(255,255,255,0.94)" stroke="#006f65" stroke-width="1.4"/>` +
        `<text id="eval-title" x="12" y="16" font-size="10.5" font-weight="600" fill="#006f65"></text>` +
        // Stage 1: local 4-ball patch meeting ∂B⁴ in a link -> Khovanov label
        `<g id="eval-patch">` +
          `<circle cx="48" cy="46" r="21" fill="#edf6f2" stroke="#006f65" stroke-width="1.6" stroke-dasharray="4 3"/>` +
          `<ellipse cx="48" cy="46" rx="14" ry="7" fill="rgba(217,85,37,0.18)" stroke="#d95525" stroke-width="1.8"/>` +
          `<circle cx="34" cy="46" r="2.6" fill="#173431"/><circle cx="62" cy="46" r="2.6" fill="#173431"/>` +
          `<text x="86" y="50" text-anchor="middle" font-size="16" fill="#006f65">→</text>` +
          `<rect x="102" y="29" width="96" height="34" rx="7" fill="#e4f2ed" stroke="#8ab8ab" stroke-width="1.2"/>` +
          `<text x="150" y="45" text-anchor="middle" font-size="11.5" font-weight="600" fill="#173431">Kh(L) label</text>` +
          `<text x="150" y="58" text-anchor="middle" font-size="10" fill="#586c68">replaces patch</text>` +
          `<text x="256" y="44" text-anchor="middle" font-size="10.5" fill="#586c68">∂B⁴ ∩ surface</text>` +
          `<text x="256" y="58" text-anchor="middle" font-size="10.5" font-family="ui-monospace,monospace" fill="#ab401c">= boundary link L</text>` +
        `</g>` +
        // Stage 2: standard S⁴ smooth ball engulfing all tori -> scalar × F₀
        `<g id="eval-ball" style="display:none">` +
          `<circle id="engulf-ring" cx="56" cy="46" r="10" fill="rgba(0,111,101,0.12)" stroke="#006f65" stroke-width="1.8"/>` +
          `<ellipse cx="56" cy="42" rx="11" ry="4" fill="none" stroke="#d95525" stroke-width="1.7"/>` +
          `<ellipse cx="56" cy="50" rx="11" ry="4" fill="none" stroke="#007c76" stroke-width="1.7"/>` +
          `<text x="98" y="50" text-anchor="middle" font-size="16" fill="#006f65">→</text>` +
          `<rect x="114" y="29" width="94" height="34" rx="7" fill="#feebde" stroke="#d95525" stroke-width="1.3"/>` +
          `<text x="161" y="45" text-anchor="middle" font-size="12.5" font-family="ui-monospace,monospace" font-weight="600" fill="#173431">c · F₀</text>` +
          `<text x="161" y="58" text-anchor="middle" font-size="10" fill="#ab401c">scalar × empty</text>` +
          `<text x="262" y="44" text-anchor="middle" font-size="10.5" fill="#586c68">∂B⁴ ∩ Fⱼ = ∅</text>` +
          `<text x="262" y="58" text-anchor="middle" font-size="10.5" font-weight="600" fill="#006f65">dim(S⁴) = 1</text>` +
        `</g>` +
      `</g>` +
      `</svg>`;

    const diskPts = Array.from({length: 6}, (_, i) => ({
      g: overlay.querySelector(`#disk-pt-${i}`),
      ldr: overlay.querySelector(`#disk-ldr-${i}`),
      dot: overlay.querySelector(`#disk-dot-${i}`),
      sym: overlay.querySelector(`#disk-sym-${i}`)
    }));
    const emptyMark = overlay.querySelector('#empty-mark');
    const pairsNote = overlay.querySelector('#pairs-note');
    const evalPanel = overlay.querySelector('#eval-panel');
    const evalTitle = overlay.querySelector('#eval-title');
    const evalPatch = overlay.querySelector('#eval-patch');
    const evalBall = overlay.querySelector('#eval-ball');
    const engulfRing = overlay.querySelector('#engulf-ring');

    return function draw(state, s) {
      const n = state.pairs, count = 2 * n;
      emptyMark.style.display = count === 0 ? '' : 'none';
      const spacing = n ? Math.min(0.25, 0.86 / count) : 0;
      const diskSpan = n ? Math.min(25, 114 / count) : 0;

      for (let i = 0; i < 6; i++) {
        const visible = i < count;
        tori[i].g.visible = visible;
        diskPts[i].g.style.display = visible ? '' : 'none';
        if (!visible) continue;
        const offset = i - (count - 1) / 2;
        const z = offset * spacing;
        tori[i].g.position.z = z;
        const scale = n === 3 ? 0.74 : 0.84;
        tori[i].g.scale.set(scale, scale, scale);
        for (const b of tori[i].beads) {
          b.mesh.position.copy(torusPt(tori[i].dir * tau * (s / 7) + b.offset, 0.35, tori[i].minor + 0.015));
        }
        const py = 110 - offset * diskSpan;
        const rad = n === 3 ? 8.5 : 10;
        diskPts[i].dot.setAttribute('cy', py.toFixed(1));
        diskPts[i].dot.setAttribute('r', rad);
        diskPts[i].sym.setAttribute('y', (py + 4).toFixed(1));
        diskPts[i].ldr.setAttribute('y1', py.toFixed(1));
        diskPts[i].ldr.setAttribute('y2', py.toFixed(1));
      }

      pairsNote.textContent = count === 0
        ? 'Empty surface F₀ (0 pairs)'
        : `${n} opposite ${n === 1 ? 'pair' : 'pairs'} · ${count} tori · class F${n}`;

      const showEval = s >= 46;
      evalPanel.style.display = showEval ? '' : 'none';
      if (showEval) {
        const standardBall = s >= 62;
        evalPatch.style.display = standardBall ? 'none' : '';
        evalBall.style.display = standardBall ? '' : 'none';
        evalTitle.textContent = standardBall
          ? 'STANDARD S⁴ · ONE SMOOTH 4-BALL B⁴ ⊂ ℝ⁴'
          : 'LOCAL EVALUATION · KHOVANOV SKEIN RULE';
        if (standardBall) {
          const rBall = 11 + 12 * Film.ramp(s, 62, 70);
          engulfRing.setAttribute('r', rBall.toFixed(1));
        }
      }
    };
  },
  sample(s, edits) {
    const pairs = edits.pairs ?? (s < 14 ? 0 : s < 30 ? 1 : 2);
    const signs = Array.from({length:2*pairs}, (_,i)=>i%2 ? -1 : 1);
    return {pairs,signs,detail:`Cap 0 · ${pairs} pairs · ${signs.length} tori`};
  }
});
