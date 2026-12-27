const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- Ecotrapod: slice sin x cos y + sin y cos z + sin z cos x = 0 and lay the slices down like the printer does ---------- */
const gyroid = (() => {
  const canvas = document.getElementById('gyroid'), section = document.getElementById('print'), ctx = canvas.getContext('2d');
  const baked = document.createElement('canvas'), bake = baked.getContext('2d');
  const LAYERS = 46, HALF = 6.6, HEIGHT = 7.6, N = 110, BEAD = .62, KEEP = 6, step = HEIGHT / LAYERS, cell = HALF * 2 / N;
  const hex = (x, y) => Math.max(Math.abs(y), Math.abs(x) * .8660254 + Math.abs(y) * .5) < HALF * .82;

  // marching squares, then the loose segments are joined into continuous lines, as a nozzle would travel
  function slice(z) {
    const at = i => -HALF + i * cell, sz = Math.sin(z), cz = Math.cos(z), v = new Float32Array((N + 1) ** 2);
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = at(i), y = at(j); v[j * (N + 1) + i] = Math.sin(x) * Math.cos(y) + Math.sin(y) * cz + sz * Math.cos(x); }
    const pts = new Map(), next = new Map(), V = (i, j) => v[j * (N + 1) + i];
    const cut = (i, j, down) => { // the crossing on the edge that leaves (i, j) to the right or downwards
      const k = (j * (N + 1) + i) * 2 + down; if (!pts.has(k)) { const a = V(i, j), b = down ? V(i, j + 1) : V(i + 1, j), t = a / (a - b); pts.set(k, down ? [at(i), at(j) + t * cell] : [at(i) + t * cell, at(j)]); } return k; };
    const join = (a, b) => { const p = pts.get(a), q = pts.get(b); if (!hex(...p) || !hex(...q)) return; (next.get(a) || next.set(a, []).get(a)).push(b); (next.get(b) || next.set(b, []).get(b)).push(a); };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const a = V(i, j) > 0, b = V(i + 1, j) > 0, c = V(i + 1, j + 1) > 0, d = V(i, j + 1) > 0, e = [];
      if (a !== b) e.push(cut(i, j, 0)); if (b !== c) e.push(cut(i + 1, j, 1)); if (c !== d) e.push(cut(i, j + 1, 0)); if (d !== a) e.push(cut(i, j, 1));
      if (e.length > 1) join(e[0], e[1]); if (e.length > 3) join(e[2], e[3]);
    }
    const path = new Path2D(), seen = new Set();
    const walk = k => { path.moveTo(...pts.get(k)); while (k !== undefined) { seen.add(k); const n = next.get(k).find(m => !seen.has(m)); if (n === undefined) break; path.lineTo(...pts.get(n)); k = n; } };
    for (const [k, n] of next) if (n.length === 1 && !seen.has(k)) walk(k);
    for (const k of next.keys()) if (!seen.has(k)) walk(k);
    return path;
  }

  let slices, W = 0, H = 0, unit = 1, done = 0, shown = -1, saved = [];
  const TURN = .42, TILT = .62, RISE = Math.sqrt(1 - TILT * TILT), c = Math.cos(TURN), s = Math.sin(TURN);
  // the pen lies flat on the layer, so each bead is wide sideways and thin upwards, like a real one
  const flat = (g, z) => g.setTransform(c * unit, s * TILT * unit, -s * unit, c * TILT * unit, W / 2, H * .5 + (HEIGHT / 2 - z) * RISE * unit);
  function lay(g, i, part = 1) {
    const z = i * step, k = i / LAYERS, tone = a => `rgb(${a.map(v => Math.round(v * (.8 + .2 * k))).join()})`;
    g.lineCap = g.lineJoin = 'round'; g.globalAlpha = part;
    [[0, [112, 113, 114], 1], [.3, [176, 177, 176], 1], [.72, [232, 231, 227], .93]].forEach(([up, col, w]) => { flat(g, z + up * step); g.strokeStyle = tone(col); g.lineWidth = BEAD * w; g.stroke(slices[i]); });
    if (i === LAYERS - 1) { flat(g, z + step); g.strokeStyle = '#f6f5f2'; g.lineWidth = BEAD * .74; g.stroke(slices[i]); }
    g.globalAlpha = 1;
  }
  function draw(p) {
    p = clamp(p, 0, 1) * LAYERS; if (!W || p === shown) return; shown = p;
    slices ||= Array.from({ length: LAYERS }, (_, i) => slice(i * step + .4));
    const whole = Math.floor(p);
    if (whole < done) { // going back up: start again from the nearest saved stage instead of from nothing
      const n = Math.floor(whole / KEEP); bake.setTransform(1, 0, 0, 1, 0, 0); bake.clearRect(0, 0, W, H); if (n) bake.drawImage(saved[n], 0, 0); done = n * KEEP;
    }
    while (done < whole) {
      lay(bake, done++);
      if (done % KEEP === 0 && !saved[done / KEEP]) { const c = saved[done / KEEP] = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(baked, 0, 0); }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); ctx.drawImage(baked, 0, 0);
    if (whole < LAYERS && p > whole) lay(ctx, whole, p - whole);
  }
  function size() {
    const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d);
    if (w === W && h === H) return;
    W = canvas.width = baked.width = w; H = canvas.height = baked.height = h; done = 0; shown = -1; saved = [];
    unit = Math.min(W / (HALF * 2.05), H / (HALF * 2 * TILT + HEIGHT * RISE) * 1.02);
  }
  const progress = () => { const b = section.getBoundingClientRect(); if (still) return 1; const enter = clamp((innerHeight - b.top) / (innerHeight - 60), 0, 1), held = clamp((60 - b.top) / (b.height - innerHeight), 0, 1); return .2 * enter + .84 * held; };
  return { near: () => { const b = section.getBoundingClientRect(); return b.top < innerHeight * 1.2 && b.bottom > 0; }, size, draw: () => draw(progress()) };
})();

/* ---------- Ecoshell Track: the two layers part as they come up the screen ---------- */
const layers = document.getElementById('layers');
function part() {
  const b = layers.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight) return;
  const t = still ? 1 : clamp((innerHeight - b.top - b.height * .35) / (innerHeight * .62), 0, 1), ease = t * t * (3 - 2 * t);
  layers.style.setProperty('--gapz', (12 + ease * .26 * layers.firstElementChild.clientHeight).toFixed(1));
}

let queued = false;
const frame = () => { queued = false; if (gyroid.near()) { gyroid.size(); gyroid.draw(); } part(); };
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); addEventListener('load', ask); ask();
