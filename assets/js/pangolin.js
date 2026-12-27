/* Pangolin: from the pouch worn in a photo to a white model that opens as you read deeper. Then a model to turn, and the same one in three colours. */
{
  const $ = i => document.getElementById(i), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const mixed = (a, b, t) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = lerp(a[k] ?? 0, b[k] ?? 0, t); return o; };
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches, tight = () => innerWidth <= 820;
  let pouch = null, lost = false; const dirty = new Set(); let queued = 0;
  const paint = f => { dirty.add(f); if (!queued) queued = requestAnimationFrame(() => { queued = 0; const all = [...dirty]; dirty.clear(); if (pouch) all.forEach(g => g()); }); };
  const seen = new WeakMap(); const io = new IntersectionObserver(es => es.forEach(e => { seen.set(e.target, e.isIntersecting); if (e.isIntersecting) e.target._paint?.(); }), { rootMargin: '120px' });
  function drag(el, from, on) { // sideways drags turn the model; up and down still scrolls on a phone
    let p = null, many = 0;
    el.addEventListener('pointerdown', e => { if (++many > 1) { p = null; return; } p = [e.clientX, e.clientY, ...from()]; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => { if (p) on(p[2] + (e.clientX - p[0]) * .45, clamp(p[3] + (e.clientY - p[1]) * .3, -70, 70)); });
    ['pointerup', 'pointercancel'].forEach(t => el.addEventListener(t, () => { many = Math.max(0, many - 1); p = null; }));
  }

  /* ---------- the opening ---------- */
  const PHOTO = { w: 2000, h: 922, x: 1149, y: 744, tall: 214 }, hero = $('hero'), worn = $('worn'); let depth = 0, own = { yaw: 0, pitch: 0 }; // where the middle pouch sits in the photo
  const keys = () => tight()
    ? [null, { yaw: -28, pitch: 9, size: .72, x: .5, y: .5, ground: 1 }, { yaw: -36, pitch: 11, size: .68, x: .5, y: .5, lift: 46, tilt: 23, ground: 1 }, { yaw: -8, pitch: -12, size: Math.min(.95, .43 * hero.clientWidth / hero.clientHeight), x: .5, y: .5, lift: 180, roll: -90 }]
    : [null, { yaw: -28, pitch: 9, size: .62, x: .715, y: .47, ground: 1 }, { yaw: -36, pitch: 11, size: .6, x: .7, y: .47, lift: 46, tilt: 23, ground: 1 }, { yaw: -16, pitch: -8, size: .43, x: .73, y: .46, lift: 180, roll: -7 }];
  function hers() {
    const W = hero.clientWidth, H = hero.clientHeight, K = keys(), d = lost ? 0 : clamp(depth, 0, 3), wide = tight() ? W * .94 : Math.min(W * .55, H * 1.45), left = tight() ? W * .03 : W * .985 - wide, base = tight() ? H * .56 - wide * PHOTO.h / PHOTO.w / 2 : H * .5 - wide * PHOTO.h / PHOTO.w / 2, s0 = wide / PHOTO.w;
    let v;
    if (d < 1) { // move in on the pouch, then the photo gives way to the model
      const near = ease(d / .62), s1 = K[1].size * H / PHOTO.tall, s = s0 * Math.pow(s1 / s0, near), x = lerp(left + PHOTO.x * s0, K[1].x * W, near), y = lerp(base + PHOTO.y * s0, K[1].y * H, near), gone = ease((d - .3) / .3);
      worn.style.cssText = `width:${PHOTO.w}px;height:${PHOTO.h}px;opacity:${(1 - gone).toFixed(3)};visibility:${gone < 1 ? 'visible' : 'hidden'};transform:translate(${x - PHOTO.x * s}px,${y - PHOTO.y * s}px) scale(${s})`;
      v = { ...mixed({ yaw: 0, pitch: 0, roll: -3, ground: 0 }, K[1], ease((d - .4) / .6)), size: PHOTO.tall * s / H, x: x / W, y: y / H }; hero.style.opacity = ease((d - .24) / .16);
    } else { worn.style.visibility = 'hidden'; hero.style.opacity = 1; const i = Math.min(2, Math.floor(d)), t = ease(d - i); v = mixed(K[i], K[i + 1], t); if (i === 2) v.ground = clamp(1 - t * 4, 0, 1); }
    v.yaw += own.yaw; v.pitch = clamp(v.pitch + own.pitch, -80, 80); return v;
  }
  const paintHero = () => { if (seen.get(hero) !== false) pouch.draw(hero, hers()); };
  hero._paint = () => paint(paintHero);
  drag(hero, () => [own.yaw, own.pitch], (y, p) => { if (depth < .5) return; own = { yaw: y, pitch: p }; hero._paint(); });
  let was = 0;
  function camera(d) {
    depth = d; if (Math.round(d) !== was) { was = Math.round(d); } if (own.yaw || own.pitch) { const k = Math.min(1, Math.abs(d - Math.round(d)) * 4); own = { yaw: own.yaw * (1 - k), pitch: own.pitch * (1 - k) }; }
    $('note').textContent = d < .45 || lost ? 'Concept image made with AI' : tight() ? 'White model' : 'White model. Drag to turn it.'; hers(); hero._paint();
  }

  /* ---------- the one you can turn ---------- */
  const turn = $('turn'), tags = $('tags'), low = () => tight();
  const flat = () => Math.min(low() ? .9 : .66, (low() ? .47 : .42) * turn.clientWidth / turn.clientHeight);
  const POSES = [() => ({ yaw: -30, pitch: 10, size: .7, x: .5, y: .45, ground: 1 }), () => ({ yaw: -38, pitch: 12, size: low() ? .5 : .66, x: .5, y: .45, lift: 58, tilt: 29, ground: 1 }), () => ({ size: flat(), x: .5, y: .46, lift: 180, roll: -90, tag: 1 }), () => ({ size: flat() * (low() ? .9 : .82), x: .5, y: low() ? .4 : .36, lift: 180, roll: -90, out: 1 })];
  const LABELS = [['Coin pouch', 'back', [0, -2.3, -.05], -1], ['Card holder', 'holder', [.45, -.9, -.03], 1], ['Elastic bands', 'back', [-.55, -1.14, -.02], -1, 1], ['Main pocket, zipped', 'front', [-.3, -.42, .06], -1], ['Net pocket', 'front', [.4, -1.9, .06], 1]];
  let pose = 0, at = POSES[0](), run = 0;
  tags.innerHTML = '<svg></svg>' + LABELS.map(l => `<span>${l[0]}</span>`).join('');
  function paintTurn() {
    if (seen.get(turn) === false) return; pouch.draw(turn, at);
    const W = turn.clientWidth, H = turn.clientHeight, on = clamp((at.tag || 0) * 3 - 2, 0, 1); tags.style.opacity = on; if (!on) return; let lines = '';
    [...tags.querySelectorAll('span')].forEach((s, i) => { const [, node, p, side] = LABELS[i], q = pouch.project(at, p, node, W / H, [0, 0, node === 'front' ? -1 : 1]), x = q.x * W, y = q.y * H, half = at.size * H / 3.4 * 1.05, ty = clamp(at.y * H - side * -1 * (half + (low() ? 40 + (LABELS[i][4] || 0) * 26 : 58)), 18, H - 80), show = q.facing > .25;
      s.style.cssText = `left:${clamp(x, 64, W - 64)}px;top:${ty}px;opacity:${show ? 1 : 0}`; if (show) lines += `<line x1="${x}" y1="${y}" x2="${x}" y2="${ty - side * 13}"/><circle cx="${x}" cy="${y}" r="3.5"/>`; });
    tags.firstChild.innerHTML = lines;
  }
  turn._paint = () => paint(paintTurn);
  function take(n, now) { pose = n; [...$('poses').children].forEach((b, i) => b.setAttribute('aria-pressed', i === n)); cancelAnimationFrame(run); const a = { ...at, yaw: ((at.yaw || 0) + 180) % 360 - 180 }, b = POSES[n](), t0 = performance.now(), ms = still || now ? 0 : 900;
    if (a.yaw < -180) a.yaw += 360; const tick = t => { const k = ms ? clamp((t - t0) / ms, 0, 1) : 1; at = mixed(a, b, ease(k)); paintTurn_(); if (k < 1) run = requestAnimationFrame(tick); }; const paintTurn_ = () => pouch && paintTurn(); tick(t0); if (ms) run = requestAnimationFrame(tick); }
  $('poses').addEventListener('click', e => { const i = [...$('poses').children].indexOf(e.target.closest('button')); if (i >= 0) take(i); });
  drag(turn, () => [at.yaw || 0, at.pitch || 0], (y, p) => { cancelAnimationFrame(run); at = { ...at, yaw: y, pitch: p }; turn._paint(); });
  turn.addEventListener('keydown', e => { const d = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key]; if (!d) return; e.preventDefault(); at = { ...at, yaw: (at.yaw || 0) + d[0], pitch: clamp((at.pitch || 0) + d[1], -70, 70) }; turn._paint(); });

  /* ---------- three altitudes ---------- colours read from the coloured sketches */
  const SETS = [{ body: '#c09d7f', webbing: '#45423a', cord: '#c04a3a', net: '#8c6f57', back: '#ead9c8', ink: '#15181d' }, { body: '#a3a79b', webbing: '#a9b2e0', cord: '#96744d', net: '#7b7d73', back: '#dfe2da', ink: '#15181d' }, { body: '#2b3646', webbing: '#bfbdb9', cord: '#c9c7c3', net: '#4a5567', back: '#c3c9d1', ink: '#15181d' }];
  const tone = $('tone'), rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), blend = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(lerp(v, rgb(b)[i], t)).toString(16).padStart(2, '0')).join('');
  let set = 2, colour = { ...SETS[2] }, spin = { yaw: -30, pitch: 9 }, fade = 0;
  const paintTone = () => { if (seen.get(tone) !== false) pouch.draw(tone, { ...spin, size: tight() ? .62 : .74, x: tight() ? .66 : .56, y: .47, ground: 1, tint: colour }); };
  tone._paint = () => paint(paintTone);
  function climb(n) { set = n; [...$('alt').children].forEach((b, i) => b.setAttribute('aria-pressed', i === n)); $('hue').style.background = SETS[n].back; cancelAnimationFrame(fade); const a = colour, y0 = spin.yaw, t0 = performance.now(), tick = t => { const k = still ? 1 : clamp((t - t0) / 700, 0, 1); colour = {}; for (const m of ['body', 'webbing', 'cord', 'net']) colour[m] = blend(a[m], SETS[n][m], ease(k)); tone._paint(); if (k < 1) fade = requestAnimationFrame(tick); }; tick(t0); }
  $('alt').addEventListener('click', e => { const i = [...$('alt').children].indexOf(e.target.closest('button')); if (i >= 0) climb(i); });
  drag(tone, () => [spin.yaw, spin.pitch], (y, p) => { spin = { yaw: y, pitch: p }; tone._paint(); });
  climb(2);

  /* ---------- the map: positions follow the 2024 study, other brands stay unnamed ---------- */
  $('map').innerHTML = '<path d="M320 34V436M52 235H588" stroke="#aab2bd" fill="none"/><rect x="92" y="74" width="196" height="128" rx="16" fill="#2f67d8"/><text x="190" y="145" text-anchor="middle" style="fill:#fff;font-weight:700;font-size:23px">Pangolin</text>'
    + [[206, 50], [320, 168], [520, 96], [448, 180], [328, 262], [386, 258], [430, 262], [326, 330], [374, 330], [248, 328], [176, 364], [420, 404]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#c3cad4"/>`).join('')
    + '<text x="320" y="22" text-anchor="middle">Quiet</text><text x="320" y="460" text-anchor="middle">Obvious</text><text x="44" y="224">Luxury</text><text x="596" y="224" text-anchor="end">Functional</text>';

  [hero, turn, tone].forEach(c => io.observe(c));
  addEventListener('resize', () => { hero._paint(); take(pose, true); tone._paint(); });
  Pouch('../assets/models/pangolin.glb').then(p => { pouch = p; [hero, turn, tone].forEach(c => c._paint()); }).catch(() => { lost = true; document.documentElement.classList.add('no3d'); hers(); $('note').textContent = 'Concept image made with AI'; });
  window.CASE = { home: '../index.html#pangolin', top: .36, camera };
}
