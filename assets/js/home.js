const $ = id => document.getElementById(id), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const NS = 'http://www.w3.org/2000/svg', still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const small = () => innerWidth <= 820, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const el = (tag, at = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); parent?.append(e); return e; };

/* Pinch inside one element: trackpad (Chrome, Edge, Firefox send ctrl + wheel; Safari has its own events) and two fingers.
   move(amount) follows the fingers, 1 being one comfortable pinch; end() comes when they stop. Normal scrolling stays normal. */
function pinch(area, move, end = () => {}) {
  let last = 1, gap = 0, timer = 0;
  area.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); move(-clamp(e.deltaY, -24, 24) * .014); clearTimeout(timer); timer = setTimeout(end, 150); }, { passive: false });
  area.addEventListener('gesturestart', e => { e.preventDefault(); last = 1; });
  area.addEventListener('gesturechange', e => { e.preventDefault(); move(Math.log2(e.scale / last) * 1.3); last = e.scale; });
  area.addEventListener('gestureend', e => { e.preventDefault(); end(); });
  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  area.addEventListener('touchstart', e => { if (e.touches.length === 2) gap = dist(e.touches); }, { passive: true });
  area.addEventListener('touchmove', e => { if (e.touches.length !== 2 || !gap) return; e.preventDefault(); const d = dist(e.touches); move(Math.log2(d / gap) * 1.3); gap = d; }, { passive: false });
  area.addEventListener('touchend', () => { if (gap) { gap = 0; end(); } });
}

/* ---------- Thought Map: a card stays only after a yes ---------- */
{
  const board = $('board'), svg = $('lines'), said = $('said'), queue = ['a2', 'a1', 'a3', 'n1'], paths = new Map();
  let at = 0, kept = 0;
  const box = c => ({ x: c.offsetLeft, y: c.offsetTop, w: c.offsetWidth, h: c.offsetHeight });
  const curve = (a, b) => { const m = (a[1] + b[1]) / 2; return `M${a}C${a[0]} ${m} ${b[0]} ${m} ${b}`; };
  function route(from, to) {
    const a = box(from), b = box(to);
    if (from.id === 'n1') return small() ? `M${b.x + b.w} ${b.y + b.h / 2}H${a.x}` : curve([b.x + b.w / 2, b.y + b.h], [a.x + a.w / 2, a.y]);
    return curve([b.x + b.w / 2, b.y - (to.classList.contains('t') ? 11 : 0)], [a.x + a.w / 2, a.y + a.h]);
  }
  function link(card, draw) {
    let p = paths.get(card); if (!p) { p = el('path', {}, svg); paths.set(card, p); }
    p.setAttribute('d', route(card, $(card.dataset.to)));
    if (draw && !still) { const n = p.getTotalLength(); p.style.transition = 'none'; p.style.strokeDasharray = n; p.style.strokeDashoffset = n; p.getBoundingClientRect(); p.style.transition = ''; p.style.strokeDashoffset = 0; }
  }
  const visible = c => c.offsetParent !== null;
  const line = el('path', {}, svg);
  function lay() {
    if (small()) { const s = Math.min((board.parentElement.clientWidth - 24) / 350, 1.15); board.style.transform = `translateX(${(board.parentElement.clientWidth - 350 * s) / 2}px) scale(${s})`; board.style.marginBottom = 520 * (s - 1) + 'px'; }
    else { board.style.transform = `scale(${board.parentElement.clientWidth / 1340})`; board.style.marginBottom = ''; }
    const ev = $$('.e', board).filter(visible).map(box);
    line.setAttribute('d', small() ? curve([ev[0].x + 40, ev[0].y + ev[0].h], [ev[1].x + ev[1].w / 2, ev[1].y - 11]) : ev.slice(1).map((b, i) => `M${ev[i].x + ev[i].w} ${ev[i].y + ev[i].h / 2}H${b.x}`).join(''));
    $$('.t', board).forEach(c => { if (visible(c)) link(c); });
    $$('.ask.yes', board).forEach(c => link(c));
    paths.forEach((p, c) => p.style.display = visible(c) ? '' : 'none');
  }
  const words = new Map(queue.map(id => [id, $(id).textContent]));
  function ask() {
    if (at >= queue.length) {
      said.innerHTML = (kept ? ['', 'One new card. You chose it.', 'Two new cards. You chose both.', 'Three new cards. You chose them all.', 'Four new cards. You chose every one.'][kept] : 'Nothing added. That’s fine too.') + '<button>Start again</button>';
      said.classList.add('on'); said.querySelector('button').onclick = reset; return;
    }
    const c = $(queue[at]);
    c.innerHTML = `<small>Add this card?</small>${words.get(c.id)}<div class="yn"><button>Not really</button><button>Yes</button></div>`;
    c.classList.add('now'); c.classList.remove('wait');
    const [no, yes] = c.querySelectorAll('button');
    no.onclick = () => next(c, false); yes.onclick = () => next(c, true);
  }
  function next(c, yes) {
    const focus = c.contains(document.activeElement); at++;
    c.classList.remove('now');
    if (yes) { kept++; c.textContent = words.get(c.id); c.classList.add('yes'); link(c, true); } else c.classList.add('wait');
    setTimeout(() => { ask(); if (focus) (board.querySelector('.now button') || said.querySelector('button'))?.focus({ preventScroll: true }); }, still ? 0 : 520);
  }
  function reset() { at = kept = 0; said.classList.remove('on'); queue.forEach(id => { const c = $(id); c.textContent = words.get(id); c.classList.remove('yes', 'now'); c.classList.add('wait'); const p = paths.get(c); if (p) { p.remove(); paths.delete(c); } }); setTimeout(ask, 350); }
  queue.forEach(id => $(id).classList.add('wait'));
  lay(); ask(); addEventListener('resize', lay); document.fonts.ready.then(lay);
  // pinching open on a panel walks into the case, which opens at its five-second level
  for (const id of ['thought-map', 'in-orbit', 'pangolin', 'focus-anchor', 'lively', 'hikari', 'trash-to-treasure', 'lightfull']) { let open = 0; pinch($(id), d => { open += d; if (open > .42) { open = -9; location.href = `projects/${id}.html`; } }, () => open = 0); }
}

/* ---------- In Orbit: three people, and the point between them picks the music ---------- */
{
  const svg = $('ring'), R = 292, r = 246, TAU = Math.PI * 2;
  const zones = ['Rock', 'Metal', 'Electronic', 'Hip-hop', 'Reggae', 'Pop', 'Folk', 'Classical', 'Latin', 'World', 'Blues', 'Jazz']; // clockwise from three o'clock, as projected
  const step = TAU / 12, mid = i => -step / 2 + i * step, pt = (a, d) => [Math.cos(a) * d, Math.sin(a) * d].map(v => +v.toFixed(1));
  const wedge = (a, b, i, o) => `M${pt(a, i)}L${pt(a, o)}A${o} ${o} 0 0 1 ${pt(b, o)}L${pt(b, i)}A${i} ${i} 0 0 0 ${pt(a, i)}Z`;
  const defs = el('defs', {}, svg), soft = el('filter', { id: 'soft', x: '-60%', y: '-60%', width: '220%', height: '220%' }, defs); el('feGaussianBlur', { stdDeviation: 15 }, soft);
  const beams = el('g', { opacity: .62, filter: 'url(#soft)' }, svg);
  const glow = c => { const id = 'glow' + c.slice(1), g = el('radialGradient', { id }, defs); [[0, .75], [.35, .32], [1, 0]].forEach(([o, a]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }, g)); return `url(#${id})`; };
  el('circle', { r: R, fill: '#fff' }, svg); el('circle', { r, fill: '#0c0e11' }, svg);
  const arcs = el('g', {}, svg), names = el('g', { 'font-size': 18, 'font-weight': 700, 'text-anchor': 'middle', 'letter-spacing': .6 }, svg);
  zones.forEach((z, i) => {
    const a = mid(i), low = Math.sin(a) > .1, d = low ? 276 : 262, p = el('path', { id: 'zone' + i, d: low ? `M${pt(a + step * .5, d)}A${d} ${d} 0 0 0 ${pt(a - step * .5, d)}` : `M${pt(a - step * .5, d)}A${d} ${d} 0 0 1 ${pt(a + step * .5, d)}` }, defs);
    const t = el('text', { fill: '#15181d' }, names), tp = el('textPath', { href: '#zone' + i, startOffset: '50%' }, t); tp.textContent = z;
  });
  const sub = [['blues rock', 10.5, 150], ['hard rock', .35, 196], ['jazz fusion', 11.5, 196], ['bebop', 11, 214], ['cool jazz', 10.8, 176], ['delta blues', 10, 212], ['desert blues', 9.5, 196], ['afrobeat', 9, 206], ['bossa nova', 8.4, 160], ['salsa', 8, 212], ['tango', 7.6, 196], ['baroque', 7, 212], ['minimalism', 6.9, 140], ['chamber folk', 6.5, 186], ['bluegrass', 6, 212], ['country pop', 5.5, 188], ['dream pop', 5, 206], ['synth-pop', 4.7, 128], ['reggae pop', 4.5, 194], ['dub', 4, 212], ['dancehall', 3.6, 190], ['boom bap', 3, 210], ['trip hop', 2.6, 158], ['techno', 2, 212], ['house', 2.2, 120], ['industrial metal', 1.5, 196], ['doom metal', 1, 212], ['indie rock', 0, 148], ['pop rock', .6, 88], ['funk', 10.9, 84], ['soul', 9.4, 96], ['ambient', 7.2, 74], ['art pop', 5.2, 62], ['folk rock', 6.2, 104], ['electro swing', 3.4, 78]]
    .map(([name, k, d], i) => { const [x, y] = pt(mid(0) + k * step, d); return { name, x, y, dot: el('circle', { cx: x, cy: y, r: 4, fill: '#fff', opacity: .7 }, svg) }; });
  const lines = el('g', { stroke: '#a7b0bc', 'stroke-width': 1.4 }, svg);
  const people = [['#2f7be8', 40, 120], ['#de5a55', -120, -60], ['#efb23a', 90, -110]].map(([c, x, y]) => ({ c, x, y, tx: x, ty: y, until: 0, zone: -1,
    beam: el('path', { fill: c }, beams), arc: el('path', { fill: c, opacity: 0 }, arcs), line: el('line', {}, lines) }));
  people.forEach(p => { p.glow = el('circle', { r: 78, fill: glow(p.c) }, svg); p.dot = el('circle', { r: 13, fill: p.c, stroke: '#fff', 'stroke-width': 3 }, svg); });
  const heart = el('g', {}, svg); el('circle', { r: 21, fill: '#3fcf3a', opacity: .28 }, heart); el('circle', { r: 11, fill: '#37c332' }, heart);
  const now = el('text', { 'font-size': 23, 'font-weight': 700, 'text-anchor': 'middle', fill: '#fff', stroke: '#0c0e11', 'stroke-width': 7, 'paint-order': 'stroke', 'stroke-linejoin': 'round' }, svg);
  let playing = null, gx = 0, gy = 0, held = false, running = false, then = 0;
  const wander = (p, t) => { if (t > p.until) { const a = Math.random() * TAU, d = 60 + Math.random() * 165; [p.tx, p.ty] = pt(a, d); p.until = t + 3200 + Math.random() * 3600; } };
  function draw(t) {
    const dt = Math.min(50, t - then || 16); then = t;
    people.forEach((p, i) => {
      if (i || !held) wander(p, t);
      const k = 1 - Math.exp(-dt / (i || !held ? 1100 : 90)); p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k;
      const z = Math.floor((((Math.atan2(p.y, p.x) + step) % TAU) + TAU) % TAU / step) % 12;
      if (z !== p.zone) { p.zone = z; const a = z * step - step, b = a + step; p.arc.setAttribute('d', wedge(a, b, r, R)); p.arc.setAttribute('opacity', .92); p.beam.setAttribute('d', wedge(a, b, R - 20, 385)); }
      for (const e of [p.dot, p.glow]) { e.setAttribute('cx', p.x); e.setAttribute('cy', p.y); }
    });
      const cx = (people[0].x + people[1].x + people[2].x) / 3, cy = (people[0].y + people[1].y + people[2].y) / 3;
    let best = sub[0], low = 1e9; for (const s of sub) { const d = Math.hypot(s.x - cx, s.y - cy) - (s === playing ? 14 : 0); if (d < low) { low = d; best = s; } }
    if (best !== playing) { playing?.dot.setAttribute('r', 4); playing = best; now.textContent = best.name; best.dot.setAttribute('r', 0); }
    gx += (best.x - gx) * (1 - Math.exp(-dt / 160)); gy += (best.y - gy) * (1 - Math.exp(-dt / 160));
    heart.setAttribute('transform', `translate(${gx} ${gy})`); now.setAttribute('x', gx); now.setAttribute('y', gy + 42);
    people.forEach(p => { p.line.setAttribute('x1', p.x); p.line.setAttribute('y1', p.y); p.line.setAttribute('x2', gx); p.line.setAttribute('y2', gy); });
    if (running && !still) requestAnimationFrame(draw);
  }
  const follow = e => { const m = svg.getScreenCTM().inverse(), x = e.clientX * m.a + m.e, y = e.clientY * m.d + m.f, d = Math.hypot(x, y); const s = d > 226 ? 226 / d : 1; if (d > 335) { held = false; return; } held = true; people[0].tx = x * s; people[0].ty = y * s; if (still) { people[0].x = x * s; people[0].y = y * s; draw(0); } };
  svg.addEventListener('pointermove', follow); svg.addEventListener('pointerdown', follow); svg.addEventListener('pointerleave', () => held = false);
  new IntersectionObserver(([e]) => { const on = e.isIntersecting; if (on && !running) { running = on; requestAnimationFrame(draw); } running = on; }).observe(svg);
  draw(0);
}

/* ---------- TextTune: one paragraph at four depths, moving with the fingers ----------
   Every word is its own box. Between two depths, three beats overlap: words that leave dissolve from top to bottom,
   words both depths share glide to their new place and size, and new words come up. A spring follows the pinch. */
{
  const sheet = $('sheet'), input = $('depth'), marks = $$('span', $('marks')), MAX = 3;
  // {words} stay together, [words] also get an underline, *words* are explanations
  const text = [
    ['gist', 'Academic writing is hard to read. TextTune makes it easier, so you can start where you are.'],
    ['', 'Academic writing is made for a reader who already knows the words. TextTune changes how much detail you get: as you zoom, the text shifts from a plain summary to the original, and you never lose your place.'],
    ['o', 'Academic writing presumes a reader who already commands its vocabulary. {Semantic zooming} decouples the amount of detail on display from its physical size: as the reader zooms, the {register} of the text shifts continuously, from a plain-language summary to the original prose, while its {position in the argument} is preserved.'],
    ['o', 'Academic writing presumes a reader who already commands its vocabulary. [Semantic zooming] *zoom that changes the meaning shown, not the size* decouples the amount of detail on display from its physical size: as the reader zooms, the [register] *how formal or simple the words are* of the text shifts continuously, from a plain-language summary to the original prose, while its [position in the argument] *you never lose your place* is preserved.']];
  sheet.textContent = '';
  const layers = text.map(([cls, s]) => {
    const p = document.createElement('p'); p.className = cls; const words = [];
    for (const m of s.matchAll(/\{([^}]+)\}|\[([^\]]+)\]|\*([^*]+)\*|\S+/g)) for (const w of m[3] ? m[3].split(' ') : [m[1] || m[2] || m[0]]) {
      const e = document.createElement('span'); e.textContent = w; if (m[2]) e.className = 'u'; if (m[3]) e.className = 'g';
      p.append(e, ' '); words.push({ e, key: m[3] ? '' : w.toLowerCase().replace(/[^a-z’-]/g, '') });
    }
    sheet.append(p); return { p, words };
  });
  const smooth = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };

  /* where every word sits at each depth, and which words two neighbouring depths share (longest common run of words) */
  let pairs = [], width = 0; const pen = document.createElement('canvas').getContext('2d');
  function measure() {
    clear(); width = sheet.clientWidth; const o = sheet.getBoundingClientRect(), H = o.height || 1;
    layers.forEach(l => {
      const c = getComputedStyle(l.p), lh = parseFloat(c.lineHeight); l.size = parseFloat(c.fontSize); pen.font = `${c.fontSize} ${c.fontFamily}`; const m = pen.measureText('x');
      const base = (lh - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent; l.p.style.setProperty('--base', base.toFixed(2) + 'px'); // words change size on their baseline
      l.words.forEach(w => { const b = w.e.getBoundingClientRect(); w.x = b.left - o.left; w.y = b.top - o.top + base; w.w = b.width; w.r = clamp((w.y + w.x * .06) / H, 0, 1); }); });
    pairs = layers.slice(1).map((B, i) => {
      const a = layers[i].words, b = B.words, n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
      const same = layers[i].p.className === B.p.className;
      // a word may glide along its line or a little way down; it never flies across the paragraph
      const near = (p, q) => p.key && p.key === q.key && (same ? Math.abs(p.y - q.y) < 3 || Math.abs(p.x - q.x) < width * .1 : Math.abs(p.x - q.x) < width * .34 && Math.abs(p.y - q.y) < 80);
      for (let y = n - 1; y >= 0; y--) for (let x = m - 1; x >= 0; x--) L[y][x] = near(a[y], b[x]) ? L[y + 1][x + 1] + 1 : Math.max(L[y + 1][x], L[y][x + 1]);
      const to = new Map(), from = new Map(); let y = 0, x = 0;
      while (y < n && x < m) { if (near(a[y], b[x]) && L[y][x] === L[y + 1][x + 1] + 1) {
        let run = 1; while (y + run < n && x + run < m && near(a[y + run], b[x + run])) run++;
        if (same || run > 1 || a[y].key.length > 4) for (let k = 0; k < run; k++) { to.set(a[y + k], b[x + k]); from.set(b[x + k], a[y + k]); } // a lone "the" is not worth following
        y += run; x += run; } else if (L[y + 1][x] >= L[y][x + 1]) y++; else x++; }
      return { to, from, same, k: B.size / layers[i].size };
    });
  }

  /* draw any depth between 0 and 3, whole or in between */
  let level = -1, live = -1;
  const put = (w, x, y, sx, sy, o) => { const c = w.e.style; c.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${sx.toFixed(4)},${sy.toFixed(4)})`; c.opacity = o.toFixed(3); };
  function clear() { layers.forEach(l => { l.p.classList.remove('live'); l.words.forEach(w => { w.e.style.transform = w.e.style.opacity = ''; }); }); live = -1; sheet.style.setProperty('--u', 1); }
  function draw(pos) {
    const now = Math.round(pos), i = Math.min(Math.floor(pos), MAX - 1), f = pos - i;
    if (now !== level) { level = now; layers.forEach((l, n) => l.p.setAttribute('aria-hidden', n !== now)); marks.forEach((m, n) => m.classList.toggle('on', n === now)); input.setAttribute('aria-valuetext', marks[now].textContent); }
    if (Math.abs(pos - now) < .0005) { clear(); layers.forEach((l, n) => l.p.style.visibility = n === now ? '' : 'hidden'); return; }
    const P = pairs[i], A = layers[i], B = layers[i + 1];
    if (live !== i) { clear(); live = i; layers.forEach((l, n) => { const on = n === i || n === i + 1; l.p.style.visibility = on ? '' : 'hidden'; l.p.classList.toggle('live', on); }); }
    const e = smooth((f - .12) / .76), mix = smooth((f - .36) / .28), z = .05, drift = (w, v) => [w.x * v, w.y * v];
    for (const w of A.words) {
      const t = P.to.get(w);
      if (t) put(w, (t.x - w.x) * e, (t.y - w.y) * e, 1 + (t.w / w.w - 1) * e, 1 + (P.k - 1) * e, P.same ? 0 : Math.min(1, (1 - mix) * 1.6));
      else { const v = z * f, [x, y] = drift(w, v); put(w, x, y, 1 + v, 1 + v, 1 - smooth((f - .2 * w.r) / .42)); }
    }
    for (const w of B.words) {
      const s = P.from.get(w);
      if (s) put(w, (s.x - w.x) * (1 - e), (s.y - w.y) * (1 - e), 1 + (s.w / w.w - 1) * (1 - e), 1 + (1 / P.k - 1) * (1 - e), P.same ? 1 : Math.min(1, mix * 1.6));
      else { const v = -z * (1 - f), [x, y] = drift(w, v); put(w, x, y, 1 + v, 1 + v, smooth((f - .38 - .2 * w.r) / .42)); }
    }
    if (P.same) sheet.style.setProperty('--u', e.toFixed(3));
  }

  /* one critically damped spring carries the text, a second, quicker one carries the knob */
  let pos = 0, vel = 0, goal = 0, knob = 0, loose = false, drag = false, from = 0, running = false, then = 0;
  function frame(t) {
    let dt = Math.min(.034, (t - then) / 1000 || .016); then = t; const w = loose ? 24 : 11.5;
    for (let n = Math.ceil(dt / .004), h = dt / n; n--;) { vel += (w * w * (goal - pos) - 2 * w * vel) * h; pos += vel * h; }
    pos = clamp(pos, 0, MAX); knob += (goal - knob) * (1 - Math.exp(-dt * 14));
    const done = Math.abs(goal - pos) < .0006 && Math.abs(vel) < .004; if (done && !loose) { pos = knob = goal; vel = 0; }
    draw(pos); if (!drag) input.value = knob;
    if (done && !loose) running = false; else requestAnimationFrame(frame);
  }
  function start() { if (still) { pos = knob = goal = Math.round(goal); draw(pos); if (!drag) input.value = goal; return; } if (!running) { running = true; then = 0; requestAnimationFrame(frame); } }
  const go = n => { loose = false; goal = clamp(n, 0, MAX); start(); };
  const settle = () => { if (loose) go(Math.round(goal + Math.sign(goal - from) * .24)); };
  const grip = () => { if (!loose) { loose = true; from = Math.round(goal); goal = pos; } };
  pinch($('texttune'), d => { grip(); goal = clamp(goal + d, 0, MAX); start(); }, settle);
  input.addEventListener('input', () => { if (!drag) { grip(); drag = true; } goal = knob = +input.value; start(); });
  input.addEventListener('change', () => { drag = false; knob = +input.value; loose = false; go(Math.round(goal)); });
  input.addEventListener('keydown', e => { const n = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 1, PageDown: -1 }[e.key], end = { Home: 0, End: MAX }[e.key]; if (n === undefined && end === undefined) return; e.preventDefault(); go(end ?? Math.round(goal) + n); });
  marks.forEach((m, n) => m.addEventListener('click', () => go(n)));
  new ResizeObserver(() => { if (sheet.clientWidth !== width) { measure(); draw(pos); } }).observe(sheet);
  document.fonts.ready.then(() => { measure(); draw(pos); });
  measure(); draw(0);
}

/* arriving here by pinching out of a case: let the rest of that pinch fade instead of shrinking the browser page */
const rest = e => e.ctrlKey && e.preventDefault(); addEventListener('wheel', rest, { passive: false }); setTimeout(() => removeEventListener('wheel', rest), 900);

/* films play only while they are on screen */
const films = new IntersectionObserver(list => list.forEach(({ target: v, isIntersecting: on }) => on && !still ? v.play().catch(() => {}) : v.pause()), { threshold: .3 });
$$('video').forEach(v => films.observe(v));
