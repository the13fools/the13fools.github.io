// Agent: Larch (Claude Code) · 2026-12-18 · the story of X_L in eleven steps.  The tangled torus is the real one, rounded off (mesh4d/normal_section.py)
(function () {
  const $ = s => document.getElementById(s), TAU = 2 * Math.PI, PI = Math.PI, mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
  const GOLD = [.86, .6, .06], GREEN = [.3, .55, .18], RUST = [.8, .27, .08], BLUE = [.16, .47, .84], PALE = [.75, .78, .76], INK = [.12, .25, .27], still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- a small painter: triangles with position, normal, colour and height; everything below the water level is blue, its edge orange ---- */
  const VS = 'attribute vec3 p,n,k;attribute float h;uniform vec4 a;uniform vec2 f;uniform vec3 o;varying vec3 m,c;varying float g;vec3 R(vec3 v){float x=v.x*a.x-v.y*a.y,w=v.x*a.y+v.y*a.x;return vec3(x,w*a.z-v.z*a.w,w*a.w+v.z*a.z);}void main(){vec3 q=R(p-o)/f.x;m=R(n);c=k;g=h;gl_Position=vec4(q.x,q.z,q.y*.2,1.);}';
  const FS = '#extension GL_OES_standard_derivatives : enable\nprecision highp float;varying vec3 m,c;varying float g;uniform float lev,al,wet;void main(){if(wet>1.5){float q=g*6.,w=fwidth(q)*.8,f=abs(fract(q)-.5),t=smoothstep(.25-w,.25+w,f);vec3 z=mix(c,vec3(.97,.94,.88),t);float y=.6+.4*abs(dot(normalize(m),normalize(vec3(-.4,-.75,.6))));gl_FragColor=vec4(z*y,1.);return;}float l=.55+.45*abs(dot(normalize(m),normalize(vec3(-.4,-.75,.6))));vec3 k=c;if(wet>.5&&g>-5.){if(g<lev)k=mix(vec3(.42,.63,.86),c,.12);float w=fwidth(g);if(wet>.9&&abs(g-lev)<2.2*w&&lev>-5.){k=vec3(.9,.38,.1);l=1.;}}gl_FragColor=vec4(k*l*al,al);}';
  function painter(cv) { const gl = cv.getContext('webgl', { antialias: true, preserveDrawingBuffer: true }); if (!gl) return null; gl.getExtension('OES_standard_derivatives'); const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(pr, o); } gl.linkProgram(pr); gl.useProgram(pr); const U = n => gl.getUniformLocation(pr, n), b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); ['p', 'n', 'k', 'h'].forEach((n, i) => { const at = gl.getAttribLocation(pr, n); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, i < 3 ? 3 : 1, gl.FLOAT, false, 40, 12 * i); }); gl.enable(gl.DEPTH_TEST);
    return { begin(yaw, pitch, size, lev, mid = [0, 0, 0]) { const r = cv.getBoundingClientRect(), w = Math.max(1, Math.round(r.width * Math.min(2, devicePixelRatio || 1))); if (cv.width !== w || cv.height !== w) cv.width = cv.height = w; gl.viewport(0, 0, w, w); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform4f(U('a'), Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)); gl.uniform2f(U('f'), size, 0); gl.uniform3f(U('o'), ...mid); gl.uniform1f(U('lev'), lev); gl.uniform1f(U('al'), 1); gl.uniform1f(U('wet'), 1); },
      draw(a, al=1, wet=1, behind=false) {
        gl.uniform1f(U('al'), al);
        gl.uniform1f(U('wet'), wet);
        if(behind) gl.depthFunc(gl.GREATER);
        if(al<1){
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          gl.depthMask(false);
        }
        gl.bufferData(gl.ARRAY_BUFFER,a instanceof Float32Array?a:new Float32Array(a),gl.DYNAMIC_DRAW);
        gl.drawArrays(gl.TRIANGLES,0,a.length/10);
        gl.disable(gl.BLEND);
        gl.depthMask(true);
        if(behind) gl.depthFunc(gl.LESS);
      }
    };
  }
  // a tube along a path, open or closed
  function tube(L, r, c, closed, M = 12) { if (closed) L = [...L, L[0], L[1]]; const o = []; let u = null, A = null; for (let i = 0; i < L.length; i++) { const t = unit(sub(L[Math.min(L.length - 1, i + 1)], L[Math.max(0, i - 1)])); u = u ? unit(sub(u, t.map(x => x * dot(u, t)))) : unit(cross(t, Math.abs(t[2]) < .8 ? [0, 0, 1] : [1, 0, 0])); const v = cross(t, u), B = Array.from({ length: M + 1 }, (_, k) => { const w = TAU * k / M, q = u.map((x, e) => x * Math.cos(w) + v[e] * Math.sin(w)); return [L[i].map((x, e) => x + r * q[e]), q]; }); if (A) for (let k = 0; k < M; k++) for (const [p, n] of [A[k], B[k], B[k + 1], A[k], B[k + 1], A[k + 1]]) o.push(...p, ...n, ...c, -9); A = B; } return o; }
  function ball(p, r, c) { const o = [], v = (a, b) => [Math.cos(a) * Math.sin(b), Math.sin(a) * Math.sin(b), Math.cos(b)]; for (let i = 0; i < 14; i++) for (let j = 0; j < 8; j++) for (const [a, b] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]) { const n = v(TAU * a / 14, PI * b / 8); o.push(...p.map((x, e) => x + r * n[e]), ...n, ...c, -9); } return o; }

  /* ---- the doughnut, standing up, and the same sheet unrolled: first the ring is opened (k2 -> 0), then the tube (k1 -> 0) ---- */
  const BR = .62, SR = .27, LAND = [[.80, .86, .72], [.88, .88, .74], [.88, .78, .62], [.74, .58, .46]], land = u => { u = clamp(u, 0, .999) * 3; const i = Math.floor(u); return LAND[i].map((x, e) => mix(x, LAND[i + 1][e], u - i)); };
  const tall = (A, B) => (BR + SR * Math.cos(B + PI / 2)) * Math.sin(A);       // height on the standing doughnut
  function sheet(A, B, k2, k1) { const flat = 1 - k1, sA = mix(1, SR / BR, (1 - k2) ** 2 * .45 + flat * .55), p2 = k2 * A, s = k2 > 1e-4 ? Math.sin(p2) / k2 : A, d = k2 > 1e-4 ? (1 - Math.cos(p2)) / k2 : 0, w = k1 * B, y = k1 > 1e-4 ? Math.sin(w) / k1 : B, e = k1 > 1e-4 ? (1 - Math.cos(w)) / k1 : 0; const T = [-Math.sin(p2), Math.cos(p2)], N = [-Math.cos(p2), -Math.sin(p2)], cx = BR * (1 - d), cz = BR * s * sA, across = SR * y, out = -SR * (1 - e); return [cx + N[0] * across - BR * (1 - k2), out + SR * (1 - k1), cz + N[1] * across]; }
  function doughnut(k2, k1, NA = 84, NB = 44) { const o = [], P = [], H = []; for (let i = 0; i <= NA; i++) { P.push([]); H.push([]); for (let j = 0; j <= NB; j++) { const A = -PI + TAU * i / NA, B = -PI + TAU * j / NB; P[i].push(sheet(A, B, k2, k1)); H[i].push(tall(A, B)); } } const nr = (i, j) => { const a = P[Math.min(NA, i + 1)][j], b = P[Math.max(0, i - 1)][j], c = P[i][Math.min(NB, j + 1)], d = P[i][Math.max(0, j - 1)]; return unit(cross(sub(a, b), sub(c, d))); }, n = P.map((r, i) => r.map((_, j) => nr(i, j))); for (let i = 0; i < NA; i++) for (let j = 0; j < NB; j++) for (const [a, b] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]) o.push(...P[a][b], ...n[a][b], ...land((H[a][b] + .9) / 1.8), H[a][b]); return o; }
  const edges = (k2, k1) => { const o = [], f = (g, c) => o.push(...tube(Array.from({ length: 61 }, (_, i) => g(-PI + TAU * i / 60)), .014, c)); for (const B of [-PI, PI]) f(A => sheet(A, B, k2, k1), GREEN); for (const A of [-PI, PI]) f(B => sheet(A, B, k2, k1), GOLD); return o; };
  // middle and reach of the sheet, so that it stays in the picture while it opens
  const around = (k2, k1) => { const p = []; for (let i = 0; i <= 24; i++) for (let j = 0; j <= 12; j++) p.push(sheet(-PI + TAU * i / 24, -PI + TAU * j / 12, k2, k1)); const c = [0, 1, 2].map(e => (Math.min(...p.map(q => q[e])) + Math.max(...p.map(q => q[e]))) / 2); return { c, r: Math.max(...p.map(q => Math.max(Math.abs(q[2] - c[2]), Math.hypot(q[0] - c[0], q[1] - c[1])))) }; };
  const SPOTS = [[-PI / 2, -PI / 2, BLUE], [-PI / 2, PI / 2, INK], [PI / 2, PI / 2, INK], [PI / 2, -PI / 2, [.85, .25, .2]]], spots = (k2, k1) => SPOTS.flatMap(([a, b, c]) => ball(sheet(a, b, k2, k1), .032, c));
  const pond = z => { const q = []; for (let i = 0; i < 64; i++) { const a = TAU * i / 64, b = TAU * (i + 1) / 64; q.push([0, 0], [1.04 * Math.cos(a), 1.04 * Math.sin(a)], [1.04 * Math.cos(b), 1.04 * Math.sin(b)]); } return q.flatMap(([x, y]) => [x, y, z, 0, 0, 1, .45, .67, .9, -9]); };
  const RIM = [-BR - SR, -BR + SR, BR - SR, BR + SR], dry = z => z <= RIM[0] ? 'The water has not reached it.' : z < RIM[1] ? 'The waterline is one loop.' : z < RIM[2] ? 'Two loops pass through this level.' : z < RIM[3] ? 'The waterline is one loop.' : 'All under water.';

  /* ---- the real knotted torus: slices and map ---- */
  const M = window.TORUS4_SMOOTH, P4 = M.Y.map(y => y.slice(0, 3)), H4 = M.Y.map(y => y[3]), EV = M.events, BOX = [0, 1, 2].map(e => [Math.min(...P4.map(p => p[e])), Math.max(...P4.map(p => p[e]))]), MID = BOX.map(([a, b]) => (a + b) / 2), HALF = BOX.map(([a, b]) => (b - a) / 2 * 1.04), LO = EV[0][0], HI = EV[EV.length - 1][0];
  const gaps = EV.slice(1).map((e, i) => .5 + 4 * Math.sqrt((e[0] - EV[i][0]) / (HI - LO))), S = [0]; gaps.forEach(g => S.push(S[S.length - 1] + g)); const level = t => { const s = t * S[S.length - 1]; let i = 0; while (i < gaps.length - 1 && s > S[i + 1]) i++; return mix(EV[i][0], EV[i + 1][0], .01 + .98 * clamp((s - S[i]) / gaps[i])); };
  const key = (a, b) => Math.min(a, b) * 1e6 + Math.max(a, b);
  // the loops of the slice at height z: points with the place along delta (a) and the two directions off the torus (n1: unlinked, n2: a quarter turn on)
  function slice(z) { const nb = new Map(), pt = new Map(), seg = []; M.T.forEach((t, i) => { const e = [], q = []; for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3]; if ((H4[a] < z) === (H4[b] < z)) continue; const u = (z - H4[a]) / (H4[b] - H4[a]), K = key(a, b), w = (A, B) => A.map((x, c) => mix(x, B[c], u)), m = w(M.P[i][k], M.P[i][(k + 1) % 3]); if (!pt.has(K)) pt.set(K, { p: w(P4[a], P4[b]), a: m[0], n1: w(M.n1[a], M.n1[b]), n2: w(M.n2[a], M.n2[b]) }); e.push(K); q.push(m); } if (e.length === 2) { seg.push([q[0], q[1], e[0]]); for (const [x, y] of [e, [e[1], e[0]]]) { if (!nb.has(x)) nb.set(x, []); nb.get(x).push(y); } } }); const rich = [], of = new Map(); for (const s of nb.keys()) { if (of.has(s)) continue; const l = []; let c = s, p = null; do { of.set(c, rich.length); l.push(pt.get(c)); const n = nb.get(c), q = n[0] === p ? n[1] : n[0]; p = c; c = q; } while (c !== s); rich.push(l); } return { rich, loops: rich.map(l => l.map(q => q.p)), seg: seg.map(([a, b, k]) => [a, b, of.get(k)]) }; }
  // the tube round a loop, striped: along a stripe, going once round moves `lap` along delta
  function striped(L, r, lap, c, M_ = 12) { const n = L.length; if (n < 3) return []; const o = [], near = (x, y) => x - Math.round(x - y), T = L.map((q, i) => unit(sub(L[(i + 1) % n].p, L[(i + n - 1) % n].p))); let u = null, A = null, pa = L[0].a, pt = 0; for (let i = 0; i <= n; i++) { const q = L[i % n], t = T[i % n]; u = u ? unit(sub(u, t.map(x => x * dot(u, t)))) : unit(cross(t, Math.abs(t[2]) < .8 ? [0, 0, 1] : [1, 0, 0])); const v = cross(t, u); pa = near(q.a, pa); let th = pt; const B = []; for (let k = 0; k <= M_; k++) { const w = TAU * k / M_, d = u.map((x, e) => x * Math.cos(w) + v[e] * Math.sin(w)); th = near(Math.atan2(dot(d, q.n2), dot(d, q.n1)) / TAU, th); if (!k) pt = th; B.push([q.p.map((x, e) => x + r * d[e]), d, pa - lap * th]); } if (A) for (let k = 0; k < M_; k++) for (const [p, m, g] of [A[k], B[k], B[k + 1], A[k], B[k + 1], A[k + 1]]) o.push(...p, ...m, ...c, g); A = B; } return o; }
  // the waterline of a plain doughnut standing in 4-space (its fourth coordinate, across the picture, is 0)
  function plainSlice(z) { const out = [], n = 160, pts = s => { const l = []; for (let i = 0; i < n; i++) { const b = TAU * i / n; l.push(b); } return l; }; const at = (A, B) => { const R = BR + SR * Math.cos(B), nu = [Math.cos(B) * Math.cos(A), Math.sin(B), Math.cos(B) * Math.sin(A)]; return { p: [R * Math.cos(A), SR * Math.sin(B), 0], a: A / TAU, n1: [nu[0], nu[1], 0], n2: [0, 0, 1] }; }; const two = Math.abs(z) < BR - SR; if (two) { for (const s of [0, 1]) out.push(pts().map(b => { const R = BR + SR * Math.cos(b), A = Math.asin(z / R); return at(s ? PI - A : A, b); })); } else { const top = Math.sign(z) || 1, bm = Math.acos(clamp((Math.abs(z) - BR) / SR, -1, 1)) * .999, l = []; for (let i = 0; i < n / 2; i++) { const b = mix(-bm, bm, .5 - .5 * Math.cos(PI * (i + .5) / (n / 2))); l.push([b, 0]); } for (let i = 0; i < n / 2; i++) l.push([l[n / 2 - 1 - i][0], 1]); out.push(l.map(([b, s]) => { const R = BR + SR * Math.cos(b), A = Math.asin(clamp(Math.abs(z) / R)); return at(top * (s ? PI - A : A), b); })); } return out; }
  const frame = (mid, half) => { const o = [], c = [.72, .79, .77]; for (let e = 0; e < 3; e++) for (const s of [-1, 1]) for (const t of [-1, 1]) { const p = [0, 0, 0], q = [0, 0, 0], f = (e + 1) % 3, g = (e + 2) % 3; for (const [x, w] of [[p, -1], [q, 1]]) { x[e] = mid[e] + w * half[e]; x[f] = mid[f] + s * half[f]; x[g] = mid[g] + t * half[g]; } o.push(...tube([p, q], .0045, c, false, 5)); } return o; };
  // the torus pressed from 4 dimensions into 3: smooth normals, land colours by the fourth coordinate
  const SHADOW = (() => { const n = P4.map(() => [0, 0, 0]), o = []; for (const t of M.T) { const c = cross(sub(P4[t[1]], P4[t[0]]), sub(P4[t[2]], P4[t[0]])); for (const v of t) for (let e = 0; e < 3; e++) n[v][e] += c[e]; } for (const t of M.T) for (const v of t) o.push(...P4[v], ...unit(n[v]), ...land((H4[v] - LO) / (HI - LO) * 1.1), H4[v]); return new Float32Array(o); })();
  const REACH = Math.hypot(...HALF), FRAME = new Float32Array(frame(MID, HALF)), PF = new Float32Array(frame([0, 0, 0], [.95, .42, .42]));
  const PAL = [[.9, .38, .1], [.1, .55, .4], [.5, .3, .72], [.85, .3, .55], [.5, .36, .2], [.1, .2, .3], [.75, .62, .05], [.75, .12, .12]], css = c => `rgb(${c.map(x => Math.round(255 * x)).join()})`;
  // loops keep their colour while they last
  let named = []; const paint = L => { const c = L.map(l => [0, 1, 2].map(e => l.reduce((s, p) => s + p[e], 0) / l.length)), used = new Set(), out = []; L.map((l, i) => i).sort((a, b) => L[b].length - L[a].length).forEach(i => { let b = -1, bd = .3; named.forEach(q => { const d = Math.hypot(...sub(q.c, c[i])); if (!used.has(q.k) && d < bd) { bd = d; b = q.k; } }); if (b < 0) { b = 0; while (used.has(b)) b++; } used.add(b); out[i] = b; }); named = L.map((_, i) => ({ c: c[i], k: out[i] })); return out.map(k => PAL[k % PAL.length]); };
  const N = 480, hgt = new Float32Array(N * N); M.P.forEach((p, t) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const q = p.map(([x, y]) => [(x + i) * N, (1 - y - j) * N]), d = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]), lo = e => Math.max(0, Math.floor(Math.min(...q.map(z => z[e])))), hi = e => Math.min(N - 1, Math.ceil(Math.max(...q.map(z => z[e])))); for (let y = lo(1); y <= hi(1); y++) for (let x = lo(0); x <= hi(0); x++) { const u = x + .5 - q[0][0], v = y + .5 - q[0][1], a = (u * (q[2][1] - q[0][1]) - v * (q[2][0] - q[0][0])) / d, b = (v * (q[1][0] - q[0][0]) - u * (q[1][1] - q[0][1])) / d; if (a < -1e-6 || b < -1e-6 || a + b > 1 + 1e-6) continue; const T = M.T[t]; hgt[y * N + x] = H4[T[0]] * (1 - a - b) + H4[T[1]] * a + H4[T[2]] * b; } } });
  function chart(X, z, seg, cols) { X.canvas.width = X.canvas.height = N; const I = new ImageData(N, N); for (let k = 0; k < N * N; k++) { const u = (hgt[k] - LO) / (HI - LO), r = (k + 1) % N ? k + 1 : k, d = k + N < N * N ? k + N : k, b = Math.floor(u * 16), ln = b !== Math.floor((hgt[r] - LO) / (HI - LO) * 16) || b !== Math.floor((hgt[d] - LO) / (HI - LO) * 16) ? .87 : 1, c = hgt[k] < z ? [.55, .72, .9] : land(u * 1.1); for (let e = 0; e < 3; e++) I.data[4 * k + e] = 255 * c[e] * ln; I.data[4 * k + 3] = 255; } X.putImageData(I, 0, 0); X.lineCap = 'round'; X.lineWidth = 6; for (const [a, b, k] of seg || []) { X.strokeStyle = css(cols[k]); X.beginPath(); for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) { X.moveTo((a[0] + x) * N, (1 - a[1] - y) * N); X.lineTo((b[0] + x) * N, (1 - b[1] - y) * N); } X.stroke(); }
    X.lineWidth = 12; X.strokeStyle = css(GOLD); X.strokeRect(-20, 0, N + 40, N); X.strokeStyle = css(GREEN); X.strokeRect(0, -20, N, N + 40); }

  /* ---- a ring, its tube, and the rim along which the tube is glued back ---- */
  const NR = 300; function windings(A, B) { let n = 0; for (let i = 0; i < A.length; i++) { const a = A[i], b = A[(i + 1) % A.length]; for (let j = 0; j < B.length; j++) { const c = B[j], d = B[(j + 1) % B.length], ux = b[0] - a[0], uy = b[1] - a[1], vx = d[0] - c[0], vy = d[1] - c[1], q = ux * vy - uy * vx; if (!q) continue; const s = ((c[0] - a[0]) * vy - (c[1] - a[1]) * vx) / q, t = ((c[0] - a[0]) * uy - (c[1] - a[1]) * ux) / q; if (s < 0 || s >= 1 || t < 0 || t >= 1) continue; n += (mix(a[2], b[2], s) > mix(c[2], d[2], t) ? 1 : -1) * Math.sign(q); } } return n / 2; }
  function ring(f) { const Q = Array.from({ length: 3001 }, (_, i) => f(TAU * i / 3000 + .01)), L = [0]; for (let i = 0; i < 3000; i++) L.push(L[i] + Math.hypot(...sub(Q[i + 1], Q[i]))); let j = 0; const P = Array.from({ length: NR }, (_, i) => { const d = L[3000] * i / NR; while (L[j + 1] < d) j++; const u = (d - L[j]) / (L[j + 1] - L[j]); return Q[j].map((x, e) => mix(x, Q[j + 1][e], u)); }), T = P.map((_, i) => unit(sub(P[(i + 1) % NR], P[(i + NR - 1) % NR]))); let u = unit(cross(T[0], [.1, .2, 1])); const U = []; for (let i = 0; i <= NR; i++) { const t = T[i % NR]; u = unit(sub(u, t.map(x => x * dot(u, t)))); U.push(u); }
    const a0 = Math.atan2(dot(cross(U[NR], U[0]), T[0]), dot(U[NR], U[0])), turn = c => P.map((_, i) => { const b = cross(T[i], U[i]), w = (a0 + TAU * c) * i / NR; return U[i].map((x, e) => x * Math.cos(w) + b[e] * Math.sin(w)); }), off = V => windings(P.map((p, i) => p.map((x, e) => x + .02 * V[i][e])), P); let c = 0; for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5]) if (off(turn(k)) === 0) { c = k; break; } const V = turn(c); return { P, V, B: T.map((t, i) => cross(t, V[i])), off: off(V) }; }
  const RING = { plain: ring(t => [.72 * Math.cos(t), .72 * Math.sin(t), 0]), knot: ring(t => [.26 * (Math.sin(t) + 2 * Math.sin(2 * t)), .26 * (Math.cos(t) - 2 * Math.cos(2 * t)), .3 * Math.sin(3 * t)]) };
  const rim = (K, th, lap, r) => { const x = (((.04 + th * lap) % 1) + 1) % 1 * NR, i = Math.floor(x) % NR, j = (i + 1) % NR, u = x - Math.floor(x), g = A => A[i].map((v, e) => mix(v, A[j][e], u)), p = g(K.P), v = g(K.V), b = g(K.B); return p.map((x, e) => x + r * (Math.cos(TAU * th) * v[e] + Math.sin(TAU * th) * b[e])); };
  function ringSkin(K) { const o = [], M_ = 28, r = .19, q = (i, k) => { const w = TAU * k / M_, n = K.V[i % NR].map((x, e) => x * Math.cos(w) + K.B[i % NR][e] * Math.sin(w)); return [K.P[i % NR].map((x, e) => x + r * n[e]), n, -9]; }; for (let i = 0; i < NR; i++) for (let k = 0; k < M_; k++) for (const [p, n, g] of [q(i, k), q(i + 1, k), q(i + 1, k + 1), q(i, k), q(i + 1, k + 1), q(i, k + 1)]) o.push(...p, ...n, .92, .77, .56, g); return o; }
  let rotation = 0, tilt = 0; const spin = () => -.5 + rotation, kept = {}, keep = (k, tag, f) => { if (!kept[k] || kept[k].tag !== tag) kept[k] = { tag, a: new Float32Array(f()) }; return kept[k].a; };
  function beginRoom(g,yaw,z=-9) {
    // Fit the projected box, including at the extremes of a manual rotation.
    const ca=Math.abs(Math.cos(yaw)), sa=Math.abs(Math.sin(yaw)), pitch=.35+tilt;
    const width=ca*HALF[0]+sa*HALF[1];
    const height=Math.abs(Math.sin(pitch))*(sa*HALF[0]+ca*HALF[1])+Math.abs(Math.cos(pitch))*HALF[2];
    g.begin(yaw,pitch,Math.max(.8*REACH,width*1.045,height*1.045),z,MID);
  }
  function room(id, tag, f, yaw = spin(), plain = false) { const G = canvas(id, 'gl'); if (plain) { G.begin(yaw, .45+tilt, 1.15, -9); G.draw(PF, 1, 0); } else { beginRoom(G,yaw); G.draw(FRAME, 1, 0); } G.draw(keep(id, tag, f), 1, tag[0] === 's' ? 2 : 0); }
  // the water surface seen from straight above: a flat sheet, with the waterline on it
  function surface(X, z) { X.canvas.width = X.canvas.height = N; X.fillStyle = '#c3d7ea'; X.fillRect(0, 0, N, N); X.strokeStyle = '#ffffff66'; X.lineWidth = 1.5; for (let i = 1; i < 8; i++) { X.beginPath(); X.moveTo(i * N / 8, 0); X.lineTo(i * N / 8, N); X.moveTo(0, i * N / 8); X.lineTo(N, i * N / 8); X.stroke(); } if (Math.abs(z) >= BR + SR) return; X.strokeStyle = css([.9, .38, .1]); X.lineWidth = 7; X.fillStyle = '#e6d8b8'; for (const l of plainSlice(z)) { X.beginPath(); l.forEach((q, i) => X[i ? 'lineTo' : 'moveTo'](N / 2 + q.p[0] * N * .46, N / 2 - q.p[1] * N * .46)); X.closePath(); X.fill(); X.stroke(); } }

  /* ---- inside the new piece of X_L (mesh4d/slices_XL.py): a solid doughnut whose skin is the map, gold lines round its thickness.  On every disc across
     it the height is spread in harmonically from its rim; the slice is the film where that height equals the water level (times a small circle) ---- */
  const FR = 26, FB = 120, FILM = (() => { const P = [[0, 0]], ring = [[0]], T = []; for (let r = 1; r <= FR; r++) { ring.push([]); for (let k = 0; k < 6 * r; k++) { ring[r].push(P.length); const w = TAU * k / (6 * r); P.push([r / FR * Math.cos(w), r / FR * Math.sin(w)]); } } for (let r = 1; r <= FR; r++) { const I = ring[r - 1], O = ring[r]; for (let s = 0; s < 6; s++) for (let k = 0; k < r; k++) { const i = x => r === 1 ? 0 : I[(s * (r - 1) + x) % I.length], o = x => O[(s * r + x) % O.length]; T.push([i(k), o(k), o(k + 1)]); if (k < r - 1) T.push([i(k), o(k + 1), i(k + 1)]); } }
    const n = 6 * FR, K = n / 2 - 1, U = new Float32Array(P.length * FB); for (let b = 0; b < FB; b++) { const y = Math.min(N - 1, Math.floor((1 - (b + .5) / FB) * N)), h = Array.from({ length: n }, (_, k) => hgt[y * N + Math.min(N - 1, Math.floor(k / n * N))]), c = []; for (let m = 0; m <= K; m++) { let x = 0, z = 0; for (let k = 0; k < n; k++) { x += h[k] * Math.cos(TAU * m * k / n); z += h[k] * Math.sin(TAU * m * k / n); } c.push([x / n * (m ? 2 : 1), z / n * (m ? 2 : 1)]); } P.forEach(([x, z], i) => { const r = Math.hypot(x, z), w = Math.atan2(z, x); let v = 0, q = 1; for (let m = 0; m <= K; m++) { v += q * (c[m][0] * Math.cos(m * w) + c[m][1] * Math.sin(m * w)); q *= r; } U[b * P.length + i] = r > 1 - 1e-9 ? h[Math.round(w / TAU * n + n) % n] : v; }); } return { P, T, U, m: P.length }; })();
  const DR = .66, DS = .31, inDoughnut = (x, y, b) => { const t = TAU * b, q = DR + DS * x; return [q * Math.cos(t), q * Math.sin(t), DS * y]; };
  function film(z) { const { P, T, U, m } = FILM, tri = [], key_ = new Map(), V = [], Nn = [], pt = (i, j) => { const k = i < j ? i * 1e6 + j : j * 1e6 + i; let v = key_.get(k); if (v === undefined) { let bi = Math.floor(i / m), bj = Math.floor(j / m); const p = P[i % m], q = P[j % m]; if (bi - bj > 1) bj += FB; if (bj - bi > 1) bi += FB; const f = (z - U[i]) / (U[j] - U[i]); v = V.length; V.push(inDoughnut(mix(p[0], q[0], f), mix(p[1], q[1], f), (mix(bi, bj, f) + .5) / FB)); Nn.push([0, 0, 0]); key_.set(k, v); } return v; };
    for (let b = 0; b < FB; b++) { const A = b * m, B = ((b + 1) % FB) * m; for (const t of T) { const u = U[A + t[0]] > z; if ((U[A + t[1]] > z) === u && (U[A + t[2]] > z) === u && (U[B + t[0]] > z) === u && (U[B + t[1]] > z) === u && (U[B + t[2]] > z) === u) continue; const [x, y, w] = t[0] < t[1] ? (t[1] < t[2] ? t : t[0] < t[2] ? [t[0], t[2], t[1]] : [t[2], t[0], t[1]]) : (t[0] < t[2] ? [t[1], t[0], t[2]] : t[1] < t[2] ? [t[1], t[2], t[0]] : [t[2], t[1], t[0]]); for (const q of [[A + x, A + y, A + w, B + w], [A + x, A + y, B + y, B + w], [A + x, B + x, B + y, B + w]]) { const hi = [], lo = []; for (const v of q) (U[v] > z ? hi : lo).push(v); if (!hi.length || !lo.length) continue; if (hi.length === 1 || lo.length === 1) { const [o, r] = hi.length === 1 ? [hi[0], lo] : [lo[0], hi]; tri.push([pt(o, r[0]), pt(o, r[1]), pt(o, r[2])]); } else if (hi.length === 2) { const a = pt(hi[0], lo[0]), c = pt(hi[0], lo[1]), d = pt(hi[1], lo[1]), e = pt(hi[1], lo[0]); tri.push([a, c, d], [a, d, e]); } } } }
    // smooth shading: all normals point to the higher side, found from the neighbours' triangles
    const out = []; for (const t of tri) { const n = cross(sub(V[t[1]], V[t[0]]), sub(V[t[2]], V[t[0]])); for (const v of t) { const s = dot(Nn[v], n) < 0 ? -1 : 1; for (let e = 0; e < 3; e++) Nn[v][e] += s * n[e]; } } for (const t of tri) for (const v of t) out.push(...V[v], ...unit(Nn[v]), .93, .80, .52, -9); return { out, tri, V }; }
  const SKIN = (() => { const o = []; for (let i = 0; i < 72; i++) for (let j = 0; j < 28; j++) for (const [a, b] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]) { const w = TAU * b / 28, t = TAU * a / 72; o.push(...inDoughnut(Math.cos(w), Math.sin(w), a / 72), Math.cos(w) * Math.cos(t), Math.cos(w) * Math.sin(t), Math.sin(w), .45, .66, .63, -9); } return new Float32Array(o); })();
  function filmView(id, z, s, c, yaw) { const G = canvas(id, 'gl'); G.begin(yaw, .75+tilt, 1.06, -9); G.draw(keep(id + 'f', 'f' + z, () => film(z).out), 1, 0); G.draw(keep(id + 'e', 'e' + z + c, () => { const byl = s.rich.map(() => []), o = []; for (const [p, q, k] of s.seg) byl[k].push([p, q]); byl.forEach((L, k) => { for (const [p, q] of L) { const A = [p, q].map(([a, b]) => inDoughnut(1.01 * Math.cos(TAU * a), 1.01 * Math.sin(TAU * a), b)); o.push(...tube(A, .014, c[k], false, 6)); } }); return o; }), 1, 0); G.draw(SKIN, .16, 0); }

  // Share the geometry and clipping code with the dimension walkthrough.
  if (document.getElementById('slice-lab')) {
    window.sliceGeometry = {painter, tube, ball, slice, film, SHADOW, FRAME, MID, REACH, inDoughnut, paint};
    return;
  }
  /* ---- the steps ---- */
  const cvs = {}; function canvas(id, kind) { const k = id + kind; if (!cvs[k]) { const old = $(id), c = cvs[k] = old.cloneNode(); c.removeAttribute('width'); c.removeAttribute('height'); c.ctx = kind === 'gl' ? null : c.getContext('2d'); } if ($(id) !== cvs[k]) $(id).replaceWith(cvs[k]); if (kind === 'gl' && !cvs[k].ctx) cvs[k].ctx = painter(cvs[k]); return cvs[k].ctx; }
  const wave = t => .5 - .5 * Math.cos(TAU * t), LV = v => mix(-.93, .93, v);
  // A horizontal line through the Reeb graph meets one point per waterline component.
  function graph(z) {
    const ctx = canvas('b', '2d');
    ctx.canvas.width = ctx.canvas.height = N;
    const y = h => 240 - h * 215;
    const spread = h => 74 * Math.sqrt(Math.max(0, 1 - (h / RIM[2]) ** 2));
    ctx.fillStyle = '#c7dfef';
    ctx.fillRect(0, y(z), N, N);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(180, y(RIM[0]));
    ctx.lineTo(180, y(RIM[1]));
    ctx.moveTo(180, y(RIM[2]));
    ctx.lineTo(180, y(RIM[3]));
    ctx.moveTo(254, 240);
    ctx.ellipse(180,240,74,215*RIM[2],0,0,TAU);
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#1a6665';
    ctx.stroke();
    ctx.font = 'bold 32px system-ui';
    RIM.forEach((h,i) => {
      ctx.beginPath();
      ctx.arc(180,y(h),11,0,TAU);
      ctx.fillStyle = '#193d41';
      ctx.fill();
      ctx.fillText(['Start','Split','Merge','End'][i],310,y(h)+11);
    });
    ctx.fillStyle = '#ce501d';
    ctx.fillRect(0,y(z)-2,290,4);
    if (z <= RIM[0] || z >= RIM[3]) return;
    const d = spread(z);
    for(const x of d ? [180-d,180+d] : [180]){
      ctx.beginPath();
      ctx.arc(x,y(z),15,0,TAU);
      ctx.fill(); ctx.strokeStyle='#fffefa'; ctx.lineWidth=4; ctx.stroke();
    }
  }

  // Draw in the covering plane and break exactly at the sides of the square.
  // A simultaneous horizontal and vertical crossing is a single corner event.
  function rimChart(id, dx, dy, progress, color, axis) {
    const ctx = canvas(id, '2d');
    ctx.lastMap=null;
    ctx.canvas.width = ctx.canvas.height = N;
    const seams = new Set([0,1]);
    for(const d of [Math.abs(dx),Math.abs(dy)])
      for(let j=.5;j<d;j++) seams.add(j/d);
    const breaks = [...seams].sort((a,b)=>a-b);
    const point = (t, mid) => [240 + 358*(dx*t-Math.floor(.5+dx*mid)), 216 - 358*(dy*t-Math.floor(.5+dy*mid))];
    ctx.fillStyle='#fffefa';ctx.fillRect(61,37,358,358);
    ctx.fillStyle='#e1e9e2';
    for(let i=1;i<6;i++){
      ctx.fillRect(61+i*358/6,37,1.6,358);ctx.fillRect(61,37+i*358/6,358,1.6);
    }
    ctx.fillStyle='#628f8a';
    for(const x of [61,419]) ctx.fillRect(x-3,37,6,358);
    ctx.fillStyle='#c8322a';
    for(const y of [37,395]) ctx.fillRect(57,y-4,366,8);
    const dot = (x,y,r,fill) => {
      ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=fill;ctx.fill();
      ctx.strokeStyle='#fffefa';ctx.lineWidth=4;ctx.stroke();
    };
    for(let i=1;i<breaks.length;i++){
      const a=breaks[i-1], b=breaks[i], mid=(a+b)/2;
      const line = (t, dashed) => {
        ctx.beginPath();ctx.moveTo(...point(a,mid));ctx.lineTo(...point(t,mid));
        ctx.strokeStyle=color;ctx.lineWidth=dashed?6:10;
        ctx.globalAlpha=dashed ? .45 : 1;ctx.setLineDash(dashed?[11,9]:[]);ctx.stroke();
        ctx.globalAlpha=1;ctx.setLineDash([]);
      };
      line(b,true);
      if(progress>a)line(Math.min(b,progress),false);
    }
    dot(240,216,14,'#173636');
    dot(...point(progress,progress),16,'#f2a51a');
    ctx.textAlign='center';ctx.fillStyle='#213e41';ctx.font='600 29px system-ui';
    ctx.fillText(axis+' →',240,449);
    ctx.save();ctx.translate(37,216);ctx.rotate(-PI/2);
    ctx.fillText(at===8?'z →':'Around →',0,0);ctx.restore();
  }

  const plainStops = [['Below the hole',.18],['Through it',.5],['Above it',.82]];
  const middle = i => (S[i]+gaps[i]/2)/S.at(-1);
  const sliceStops = [['One loop',middle(0)],['Two loops',middle(1)],['Five loops',middle(4)],['Eight loops',middle(13)]];
  const ringStops = [['No slide',0],['Half a lap',.5],['Full lap',1]];
  const loopsAt = n => n+' loop'+(n===1?'':'s');
  const heightLabel = 'Fourth coordinate';
  const water = {slider:'Water level', start:.18, run:18, loop:true, stops:plainStops, orbit:'a'};
  const mesh = {slider:heightLabel, start:middle(1), run:48, loop:true, stops:sliceStops, orbit:'ab'};
  const plain = new Float32Array(doughnut(1,1)), flat = new Float32Array(doughnut(0,0));
  function standing(z,marks=false) {
    const g = canvas('a','gl');
    g.begin(.5+rotation,.28+tilt,1.12,z);
    g.draw(plain);
    if(marks)g.draw(spots(1,1),1,0);
    g.draw(pond(z),.36,0);
  }
  function map(z,marks=false) {
    const g = canvas('b','gl');
    g.begin(0,0,.92,z);
    g.draw(flat);
    if(marks)g.draw(spots(0,0),1,0);
    g.draw(edges(0,0),1,0);
  }
  // A loop number belongs to this cut only. Changing the height shows all
  // components again, since a split or merge need not preserve the numbering.
  let focusLoop=-1;
  const loopPicker=$('isolate');
  const loopButtons=Array.from({length:PAL.length+1},(_,i)=>{
    const button=document.createElement('button');
    button.textContent=i?String(i):'All';
    button.setAttribute('aria-label',i?'Isolate loop '+i:'Show all loops');
    button.onclick=()=>{pause();focusLoop=i-1;show();};
    return button;
  });
  loopPicker.append('Show',...loopButtons);
  function displayedSlice(z){
    const s=slice(z), colors=paint(s.loops), total=colors.length;
    loopPicker.hidden=total<2;
    if(focusLoop>=total)focusLoop=-1;
    loopButtons.forEach((b,i)=>{
      b.hidden=i>total;
      b.setAttribute('aria-pressed',String(i===focusLoop+1));
      if(i>0&&i<=total)b.style.setProperty('--swatch',css(colors[i-1]));
    });
    if(focusLoop<0)return {s,colors,total};
    const k=focusLoop;
    const seg=s.seg.filter(e=>e[2]===k).map(([a,b])=>[a,b,0]);
    return {s:{seg,loops:[s.loops[k]],rich:[s.rich[k]]},colors:[colors[k]],total};
  }
  function compareSlice(v,shadow) {
    const z=level(v),{s,colors,total}=displayedSlice(z);
    const tag=z+':'+focusLoop+':'+colors;
    const lines=keep('waterline',tag,()=>s.loops.flatMap((l,i)=>tube(l,.014,colors[i],true,8)));
    if(shadow){
      const g=canvas('a','gl');
      beginRoom(g,spin(),z);
      g.draw(FRAME,1,0);
      g.draw(SHADOW,1,.75);
      // Only the part behind a surface passes this first depth test.
      if(focusLoop>=0)g.draw(lines,.32,0,true);
      g.draw(lines,1,0);
    }else{
      const g=canvas('a','2d');
      if(g.lastMap!==tag){
        chart(g,z,s.seg,colors);
        g.lastMap=tag;
      }
    }
    const g=canvas('b','gl');
    beginRoom(g,spin());
    g.draw(FRAME,1,0);
    g.draw(lines,1,0);
    return focusLoop<0?loopsAt(total)+' at this height':'Showing loop '+(focusLoop+1)+' of '+total;
  }
  function onRing(knot,lap) {
    const K=knot?RING.knot:RING.plain, g=canvas('a','gl');
    g.begin(-.35+rotation,(knot?1.22:.85)+tilt,1.08,-9);
    g.draw(keep('skin',K,()=>ringSkin(K)),1,0);
    const line=Array.from({length:NR+1},(_,i)=>rim(K,-i/NR,lap,.197));
    const stripe=tube(line,.021,[.01,.43,.4],false,8);
    g.draw(stripe,.22,0,true);
    g.draw(stripe,1,0);
    if(lap>0&&lap<1)g.draw(ball(line[0],.039,INK),1,0);
    g.draw(ball(line.at(-1),.045,[1,.64,.08]),1,0);
    rimChart('b',-lap,-1,1,'#006e68','Along');
    if(lap===0)return 'Closed · The rim goes straight around the tube.';
    if(lap===1)return knot?'Closed · This time the slide changes the space.':'Closed · The ring is unknotted. We still get S³.';
    return 'Open · '+Math.round(lap*1000)/10+'% of a lap. The ends still miss.';
  }
  const ringStep={slider:'Slide along the tube',start:0,run:9,stops:ringStops,orbit:'a'};
  const rimStep={
    title:'Where does the new disk go?',
    say:'Back in S⁴, put a tiny disk at every point of the knotted torus. Cut out this thickened torus. To sew it back, choose where a disk rim lands on the wall. Compare the two dots.',
    slider:'Walk around the rim',start:0,run:10,stops:[['Start',0],['Halfway',.5],['Complete',1]],
    views:['Ordinary S⁴ · Straight around','X_L · Around and along'],
    key:'Each square shows two directions on the wall. Read opposite edges as joined. On the right, the rim moves down and left. Switch to paper coordinates to see this same rim cross the red seam three times.',
    draw(v){
      const paper=mode===1;
      rimChart('a',0,1,v,'#b8481f',paper?'δ':'δ₀');
      rimChart('b',-1,paper?3:-1,v,'#006e68',paper?'δ':'δ₀');
      const count=n=>Math.floor(n*v+.5);
      return 'Red seam crossings so far · S⁴  '+count(1)+'  ·  X_L  '+count(paper?3:1);
    }
  };
  const paperStep={...rimStep,
    views:['Ordinary S⁴ · z','X_L · 3z − δ'],
    key:'Up still means a turn around the disk. A horizontal lap now includes four of those turns. Going left subtracts four, so going up three gives the same net turn as going down one. Count a corner only once.'};
  const tubeStep={...mesh,
    title:rimStep.title, say:'Cut a tube around each colored loop of the slice. Both pictures have the same holes. The stripes mark how a disk rim attaches to the wall in the full four-dimensional construction.',
    views:['Ordinary S⁴ · No slide','X_L · One lap of slide'],
    key:'A rim can leave the slice as it travels. To see what actually fills these holes at one height, continue to step 10.',
    draw(v){
      const z=level(v),s=slice(z);
      for(const [id,lap] of [['a',0],['b',1]])room(id,'s'+z+lap,()=>s.rich.flatMap(l=>striped(l,.022,lap,RUST,10)));
      return loopsAt(s.loops.length)+' in each slice · different stripes';
    }
  };
  const STEPS = [
    {...water, title:'Stand a doughnut in water',
      say:'Our goal is to cut a torus out of a four-sphere and sew it back differently. Start with a torus in ordinary space. How many orange loops do you see as the water rises?',
      views:['A torus in ordinary space','One dot per loop'],
      key:'Read the diagram from the bottom up. At the lower lip of the hole one loop splits in two. At the upper lip they merge. This record of the waterline is called a Reeb graph.',
      draw(v){const z=LV(v); standing(z); graph(z); return dry(z);}
    },
    {title:'Open the torus into a square',
      say:'Freeze the water. Cut the surface along the gold and green lines, then flatten it. Keep the blue paint wherever the surface was wet.',
      slider:'Unroll',start:0,run:8,stops:[['Torus',0],['Tube',.5],['Square',1]],
      views:['The surface as it opens','The finished map'],
      key:'Read the map by joining like colors. Leave through one green edge and you enter through the other. The gold edges work the same way.',
      draw(v){
        const k2=1-ease(v/.55),k1=1-ease((v-.45)/.55),g=canvas('a','gl'),fit=around(k2,k1);
        g.begin(mix(.5,0,ease((v-.5)/.5)),mix(.28,0,ease(v)),fit.r*1.14,-.2,fit.c);
        g.draw(doughnut(k2,k1));g.draw(edges(k2,k1),1,0);
        map(-.2);
        return v<.45?'First cut · Open the ring into a tube.':v<.99?'Second cut · Open the tube along its length.':'Two pairs of edges hold the instructions for rebuilding the torus.';
      }
    },
    {...water,title:'Find the two passes',
      say:'A flat map can remember the height of every point. Watch the water reach the two dark dots. At each one the orange curves change partners.',
      views:['The standing torus','The same waterline on its map'],
      key:'The blue dot marks the lowest point, the red dot the highest. Between them lie two saddle points. Tracking how slices change at these special heights is an idea from Morse theory.',
      draw(v){const z=LV(v);standing(z,true);map(z,true);return dry(z);}
    },
    {...water,title:'Look along the water',
      say:'Imagine living on the surface of the water. All you can see of the torus is its outline at your height. What would you see halfway up the hole?',
      views:['A plane cuts through space','The plane seen from above'],
      key:'Here a 2D plane cuts a 3D world. Next we will hold one coordinate fixed in a 4D world. That leaves a whole 3D room to explore.',
      draw(v){const z=LV(v);standing(z);surface(canvas('b','2d'),z);return dry(z);}
    },
    {...mesh,title:'Trade the plane for a room',
      say:'This is a model of the knotted torus used in the construction. Its shadow shows all heights piled together. The second box keeps just the curves at one value of the fourth coordinate.',
      views:['3D shadow · Blue lies below the cut','3D slice · Only the waterline'],
      key:'Sheets that cross in the shadow can sit at different heights in S⁴. Choose a loop number to isolate it. Faint segments lie behind the surface. Drag either box to turn both.',
      draw(v){return compareSlice(v,true);}
    },
    {...mesh,title:'Find the loops on the map',orbit:'b',
      say:'Keep the same room. Unroll the knotted torus just as we unrolled the doughnut. Each colored loop in the room has a twin on the square. Follow one across an edge.',
      views:['The knotted torus, unrolled','The same slice of S⁴'],
      key:'Gold meets gold, green meets green. Blue is below the cut. Choose one loop, then turn the room. We are still in the ordinary four-sphere. Next we change how the tubes around the loops fit in.',
      draw(v){return compareSlice(v,false);}
    },
    {...ringStep,title:'Which loop bounds a disk?',
      say:'Practice in 3D. Cut out a solid tube around a circle. Across the tube sits a disk. When we put it back, the rim can go straight around or slide along the tube as it goes. Drag the tube to see the back.',
      views:['Rim · Faint behind the tube','The wall, cut open'],
      key:'Try half a lap to separate the dark starting dot from the gold end. At a full lap they meet again. Only a closed path can be the rim of a disk.',
      draw(v){return onRing(false,v);}
    },
    {...ringStep,title:'Tie a knot first',
      say:'Now the tube follows a trefoil knot. Try the same full lap. The flat map looks identical. Has the gluing done the same thing?',
      views:['A tube around a trefoil','The same rule on the wall'],
      key:'The region outside a knotted tube is different. A full slide here produces a different 3-manifold. In four dimensions the construction uses a knotted torus in place of this knotted circle.',
      draw(v){return onRing(true,v);}
    },
    rimStep,
    {...mesh,title:'What fills one slice?',orbit:'abc',stops:[],
      say:'Remove the colored tubes from a slice. After the slide, a curved sheet helps fill the holes. Give every point of that sheet a circle. Each colored edge then becomes a torus that fits one hole.',
      views:['Before · Solid tubes','Cut · Hollow tubes','After · Sheet × circle'],
      key:'The glass torus is a separate model of the filling. You see the sheet (the “film”) inside it. Imagine the extra circle over every point. Below, test what happens when the sheet grows a handle.',
      draw(v){
        const z=samples[selected]?.height??level(clamp(Math.round(v*300)/300,.001,.999));
        const {s,colors:c,total}=displayedSlice(z),g=canvas('b','gl');
        const tubes=keep('solid',z+':'+c,()=>s.loops.flatMap((l,i)=>tube(l,.02,c[i],true,10)));
        const filled=canvas('a','gl');
        beginRoom(filled,spin());filled.draw(FRAME,1,0);filled.draw(tubes,1,0);
        beginRoom(g,spin());g.draw(FRAME,1,0);g.draw(tubes,.32,0);
        filmView('c',z,s,c,spin());
        const n=total, record=samples[selected];
        if(focusLoop>=0)return 'Showing boundary '+(focusLoop+1)+' of '+total+' on the complete sheet.';
        if(!record)return 'Movie mesh · '+loopsAt(n);
        if(n!==record.loops)return 'Movie · '+loopsAt(n)+'  /  Computation · '+loopsAt(record.loops);
        if(record.direct==null)return loopsAt(n)+' · Unresolved near a narrow neck';
        return loopsAt(n)+' + 2 × '+record.genus+' handle'+(record.genus===1?'':'s')+' = '+record.direct+' independent cycle'+(record.direct===1?'':'s');
      }
    },
    {...mesh,title:'What did the slide change?',orbit:'abc',stops:[],
      say:'A slide on a plain torus gives an ordinary sphere. Putting the knotted torus back just as it was also gives an ordinary sphere. Combine the knot and the slide and you get X_L.',
      views:['Plain + slide · S⁴','Knotted + no slide · S⁴','Knotted + slide · X_L'],
      key:'A change in the slices alone cannot prove that X_L is exotic. Could a smooth change of coordinates undo the surgery? Follow the three crossings of the rim into the counting argument in Two fillings.',
      draw(v){
        const z=level(v),s=slice(z),z0=mix(-.86,.86,v), ordinary=plainSlice(z0);
        room('a','plain'+z0,()=>ordinary.flatMap(l=>striped(l,.06,1,RUST,14)),spin(),true);
        for(const [id,lap] of [['b',0],['c',1]])room(id,'s'+z+lap,()=>s.rich.flatMap(l=>striped(l,.022,lap,RUST,10)));
        return 'Plain torus · '+loopsAt(ordinary.length)+'   /   Knotted torus · '+loopsAt(s.loops.length);
      }
    }
  ];
  const html = t => t.replace(/X_L/g, 'X<sub>L</sub>'); let at = 0, v = 0, auto = false, t0 = 0, raf = 0, phase = 0;
  let selected = -1;
  const status = r => r.direct == null ? 'unknown' : r.misses.some(Boolean) ? 'fix' : 'ok';
  const buttons = samples.map((r,i) => {
    if(i%3===0) $('plot').append(document.createElement('div'));
    const b = document.createElement('button');
    b.className = status(r);
    b.style.setProperty('--bar', (r.direct || 0)*12+'%');
    if(r.direct==null) b.textContent='?';
    b.title = `Sample ${i+1}, height ${r.height.toFixed(4)}, ${r.direct==null?'unresolved':'rank '+r.direct+(status(r)==='fix'?', corrected':'')}`;
    b.setAttribute('aria-label', b.title);
    b.onclick=()=>choose(i);
    $('plot').lastChild.append(b);
    return b;
  });
  function resetSample(){
    selected=-1;
    buttons.forEach(b=>b.setAttribute('aria-pressed','false'));
    $('report').textContent='Select a measured height to compare the ordinary filling, the direct calculation and the film prediction.';
    $('prev').disabled=$('next').disabled=false;
  }
  function choose(i){
    focusLoop=-1;
    const r=samples[i], j=Math.floor(i/3);
    selected=i;
    v=(S[j]+gaps[j]*(([.3,.5,.7][i%3]-.01)/.98))/S[S.length-1];
    pause();
    buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
    $('prev').disabled=i===0;
    $('next').disabled=i===62;
    $('report').innerHTML=`<b>Sample ${i+1} / 63 · Height ${r.height.toFixed(4)} · Interval ${j+1} / 21</b><p><strong>Ordinary ${r.ordinary??'?'} &nbsp; · &nbsp; Slide ${r.direct??'?'} &nbsp; · &nbsp; Prediction ${r.formula}</strong></p>`+
      (r.direct==null?'Unresolved. The grid misses detail near a narrow neck. Only the formula returned a rank.':
       `${r.loops} boundary loop${r.loops===1?'':'s'} + 2 × ${r.genus} handle${r.genus===1?'':'s'} = ${r.direct} independent cycles. ${status(r)==='fix'?'Agreement after correcting tube winding.':'Agreement without a winding correction.'}`);
    const n=slice(r.height).loops.length;
    if(n!==r.loops) $('report').innerHTML+=`<p class="warning">The movie mesh has ${n} loops here. The resampled grid has ${r.loops}. The results above describe the grid.</p>`;
    show();
  }
  $('prev').onclick=()=>choose(selected<0?62:Math.max(0,selected-1));
  $('next').onclick=()=>choose(Math.min(62,selected+1));
  function findSample(test){
    for(let k=1;k<=63;k++){
      const i=(selected+k)%63;
      if(test(samples[i]))return choose(i);
    }
  }
  $('handle').onclick=()=>findSample(r=>r.genus>0 && r.direct!=null);
  $('unknown').onclick=()=>findSample(r=>r.direct==null);
  const acts=[['Waterlines',0],['4D slices',4],['Gluing',6],['Fillings',9]];
  const dots=[], actNodes=[];
  acts.forEach(([name,start],j)=>{
    const div=document.createElement('div'), head=document.createElement('button'), strip=document.createElement('span');
    div.className='act';
    head.textContent=name;
    head.onclick=()=>open(start);
    const end=acts[j+1]?.[1]??STEPS.length;
    const group=document.createElement('optgroup');
    group.label=name;
    for(let i=start;i<end;i++){
      const label=(i+1)+' · '+STEPS[i].title;
      group.append(new Option(label,i));
      const dot=document.createElement('button');
      dot.title=label;
      dot.setAttribute('aria-label',label);
      dot.onclick=()=>open(i);
      strip.append(dot); dots.push(dot);
    }
    $('jump').append(group);div.append(head,strip);$('dots').append(div);actNodes.push(div);
  });
  const modes=[rimStep,paperStep,tubeStep];
  let mode=0, step=STEPS[0], drag=null, rimPosition=0;
  const modeButtons=[...$('modes').children];
  modeButtons.forEach((button,i)=>button.onclick=()=>{
    if(i===mode)return;
    if(i===2||mode===2){
      pause();
      if(i===2){rimPosition=v;v=mesh.start;}
      else v=rimPosition;
    }
    mode=i;
    configure();show();
  });
  function configure(){
    loopPicker.hidden=true;
    step=at===8?modes[mode]:STEPS[at];
    const {title,say,slider,views,key,stops,orbit}=step;
    $('title').innerHTML=html(title);$('say').innerHTML=html(say);
    $('key').innerHTML=html(key||'');$('key').hidden=!key;
    $('modes').hidden=$('basis').hidden=at!==8;
    modeButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===mode)));
    $('sl').textContent=slider;
    $('reset').hidden=!orbit;
    $('stage').classList.toggle('tri',views.length===3);
    $('fc').hidden=views.length!==3;
    views.forEach((name,i)=>$('c'+'abc'[i]).innerHTML=html(name));
    $('presets').replaceChildren();
    for(const [name,value] of stops){
      const button=document.createElement('button');
      button.textContent=name;
      button.onclick=()=>seek(value);
      $('presets').append(button);
    }
    $('measure').hidden=at!==9;
  }
  function pause(){
    auto=false;cancelAnimationFrame(raf);raf=0;
  }
  function seek(x){
    focusLoop=-1;
    pause();
    if(selected>=0)resetSample();
    v=clamp(x);
    phase=step.loop?Math.acos(1-2*v)/TAU:v;
    show();
  }
  function show(){
    const label=auto?'Pause':!step.loop&&v===1?'Replay':'Play';
    if($('play').textContent!==label)$('play').textContent=label;
    const message=step.draw(v);
    if($('now').dataset.message!==message){
      $('now').dataset.message=message;
      $('now').innerHTML=html(message);
    }
    $('s').value=Math.round(v*1000);
    $('s').setAttribute('aria-valuetext',Math.round(v*100)+'% · '+message);
    for(let i=0;i<step.views.length;i++){
      const id='abc'[i],c=$(id),canTurn=!!step.orbit?.includes(id);
      c.classList.toggle('orbit',canTurn);
      if(canTurn)c.tabIndex=0;
      else c.removeAttribute('tabindex');
      c.setAttribute('aria-label',$('c'+id).textContent+(canTurn?'. Drag or use arrow keys to rotate.':''));
    }
    step.stops.forEach((stop,i)=>$('presets').children[i].setAttribute('aria-pressed',String(Math.abs(v-stop[1])<.00051)));
  }
  function tick(now){
    if(!auto)return;
    const dt=clamp((now-t0)/1000,0,.1);
    t0=now;phase+=dt/step.run;
    v=step.loop?wave(phase):clamp(phase);
    if(!step.loop&&v===1)auto=false;
    show();
    raf=auto?requestAnimationFrame(tick):0;
  }
  function play(){
    focusLoop=-1;
    if(selected>=0){
      resetSample();
      phase=Math.acos(1-2*v)/TAU;
    }
    if(!step.loop&&v===1)v=phase=0;
    auto=true;t0=performance.now();
    if(!raf)raf=requestAnimationFrame(tick);
  }
  $('play').onclick=()=>{
    if(auto)pause();else play();
    show();
  };
  function open(i,push=true){
    i=clamp(i,0,STEPS.length-1);
    const sameSlice=(at===4&&i===5)||(at===5&&i===4);
    const running=auto;
    pause();
    at=i;mode=0;drag=null;
    if(!sameSlice){rotation=tilt=0;named=[];focusLoop=-1;}
    resetSample();
    $('results').hidden=i!==9;
    $('basis').open=false;
    $('jump').value=i;
    const act=acts.findLastIndex(a=>i>=a[1]);
    $('count').textContent=acts[act][0]+' · Step '+(i+1)+' of '+STEPS.length;
    actNodes.forEach((el,j)=>el.classList.toggle('active',j===act));
    dots.forEach((dot,j)=>{
      if(i===j)dot.setAttribute('aria-current','step');else dot.removeAttribute('aria-current');
      dot.classList.toggle('past',j<i);
    });
    $('back').disabled=$('earlier').disabled=i===0;
    const last=i===STEPS.length-1;
    $('go').textContent=last?'Restart':'Next →';
    $('later').textContent=last?'Start again':'Next · '+['Open the torus','Read the map','Look from above','Go up a dimension','Match the loops','Try surgery','Tie a knot','Return to S⁴','Slice the filling','Compare the results'][i]+' →';
    $('more').hidden=!last;
    configure();
    if(!sameSlice){
      v=step.start;
      phase=step.loop?Math.acos(1-2*v)/TAU:0;
    }
    if(i===9)choose(samples.findIndex(r=>r.genus>0&&r.direct!=null));
    else{
      if(sameSlice?running:!still)play();
      show();
    }
    if(push&&location.hash!=='#'+(i+1))history.pushState(null,'','#'+(i+1));
    if(document.querySelector('.chapters').getBoundingClientRect().top<0)window.scrollTo(0,0);
  }
  $('jump').onchange=e=>open(Number(e.target.value));
  $('go').onclick=$('later').onclick=()=>open((at+1)%STEPS.length);
  $('back').onclick=$('earlier').onclick=()=>open(at-1);
  $('s').oninput=e=>seek(e.target.value/1000);
  $('reset').onclick=()=>{rotation=tilt=0;show();};
  $('stage').onpointerdown=e=>{
    if(!e.target.classList.contains('orbit')||!e.isPrimary||e.button!==0)return;
    drag={x:e.clientX,y:e.clientY,rotation,tilt,id:e.pointerId};
    e.target.setPointerCapture(e.pointerId);
  };
  $('stage').onpointermove=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const scale=PI/e.target.clientWidth;
    rotation=drag.rotation+(e.clientX-drag.x)*scale;
    tilt=clamp(drag.tilt+(e.clientY-drag.y)*scale,-1.5,1.5);
    if(!auto)show();
  };
  $('stage').onlostpointercapture=()=>{drag=null;};
  $('stage').onkeydown=e=>{
    if(!e.target.classList.contains('orbit')||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    e.stopPropagation();
    if(e.key==='ArrowUp'||e.key==='ArrowDown')tilt=clamp(tilt+(e.key==='ArrowUp'?-.15:.15),-1.5,1.5);
    else rotation+=e.key==='ArrowRight' ? .15 : -.15;
    if(!auto)show();
  };
  addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||['jump','s'].includes(e.target.id))return;
    if(e.key==='ArrowRight'&&at<STEPS.length-1)open(at+1);
    if(e.key==='ArrowLeft'&&at>0)open(at-1);
  });
  addEventListener('resize',show);
  $('inspect').onclick=()=>{
    $('measurements').focus({preventScroll:true});
    $('measurements').scrollIntoView({block:'start'});
  };
  $('return').onclick=()=>{
    $('s').focus({preventScroll:true});
    $('stage').scrollIntoView({block:'start'});
  };
  const fromHash=()=>open((parseInt(location.hash.slice(1))||1)-1,false);
  addEventListener('hashchange',fromHash);
  window.__story={open,STEPS,set:seek,slice,level,rim,RING,windings,striped,plainSlice,M,EV,film,FILM,paint,sheet,tall,get at(){return at;}};
  fromHash();
})();
