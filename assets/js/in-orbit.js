/* In Orbit: the floor, drawn on a canvas and seen from above. Reading deeper flies the camera from the whole ring to people's feet.
   Loads before case.js, which moves the camera through window.CASE. */
(() => {
  const TAU = Math.PI * 2, STEP = TAU / 12, R = 292, IN = 246, $ = id => document.getElementById(id);
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches, small = () => innerWidth <= 820;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ease = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
  const BLUE = '#2f7be8', RED = '#de5a55', YELLOW = '#efb23a', GREEN = '#37c332', DARK = '#0c0e11';
  const ZONES = ['Rock', 'Metal', 'Electronic', 'Hip-hop', 'Reggae', 'Pop', 'Folk, country', 'Classical', 'Latin', 'World', 'Blues', 'Jazz']; // clockwise from three o'clock, as projected
  const mid = i => -STEP / 2 + i * STEP;

  /* Sub-genres and how many of 100 releases carried the tag (MusicBrainz, 11 May 2026, from the prototype's own data).
     A tag found on both sides sits between them, pulled towards the side that uses it more. */
  const TAGS = {
    0: 'classic rock 57,hard rock 54,psychedelic rock 42,alternative rock 34,progressive rock 34', 1: 'death metal 73,black metal 71,heavy metal 59,doom metal 57,thrash metal 55,power metal 19',
    2: 'experimental electronic 62,ambient electronic 25,electronic rock 16,ambient 8,indie electronic 6', 3: 'underground hip hop 24,alternative hip hop 23,conscious hip hop 18,experimental hip hop 16,political hip hop 8',
    4: 'roots reggae 65,reggae-pop 16,latin reggae 9,pacific reggae 6,dancehall reggae 3', 5: 'indie pop 49,synth-pop 45,alternative pop 32,pop punk 23,dream pop 19,folk pop 11',
    6: 'traditional country 54,classic country 53,contemporary country 18,country rock 18,country folk 12', 7: 'modern classical 43,contemporary classical 42,classical crossover 28,romantic classical 18,neo-classical 6',
    8: 'latin pop 77,latin ballad 24,reggaeton 6', 9: 'world fusion 17,world beat 10,world groove 9', 10: 'electric blues 61,chicago blues 47,delta blues 25,harmonica blues 13', 11: 'contemporary jazz 39,smooth jazz 34,jazz fusion 28,jazz-funk 25,soul jazz 19' };
  const BOTH = [['blues rock', 10, 56, 0, 41], ['pop rock', 5, 31, 0, 33], ['latin rock', 8, 23, 0, 22], ['country blues', 6, 11, 10, 21], ['latin jazz', 8, 14, 11, 9]];
  const dots = [], size = n => 2.6 + Math.sqrt(n) * .78;
  for (const z in TAGS) TAGS[z].split(',').forEach((s, i, all) => {
    const [, name, n] = s.match(/(.+) (\d+)$/), a = mid(+z) + (i / (all.length - 1) - .5) * STEP * .82, d = [206, 152, 186, 118, 212, 168][i];
    dots.push({ name, n: +n, zones: [+z], x: Math.cos(a) * d, y: Math.sin(a) * d, r: size(+n), on: 0 });
  });
  BOTH.forEach(([name, a, n, b, m]) => {
    const x = (Math.cos(mid(a)) * n + Math.cos(mid(b)) * m) / (n + m), y = (Math.sin(mid(a)) * n + Math.sin(mid(b)) * m) / (n + m), k = Math.hypot(x, y), d = Math.max(k * 205, 46);
    dots.push({ name, n: Math.max(n, m), zones: [a, b], x: x / k * d, y: y / k * d, r: size(Math.max(n, m)), on: 0 });
  });

  const sorted = [...dots].sort((a, b) => b.n - a.n);
  const people = [[BLUE, 96, 74], [RED, -128, -18], [YELLOW, 40, -138]].map(([c, x, y], i) => ({ c, x, y, tx: x, ty: y, until: performance.now() + 2600 + i * 1900, turn: Math.atan2(-y, -x), walk: i, zone: 0, glow: 1 }));
  const beams = new Map(), heart = { x: 14, y: -13, on: dots[0] }, eye = { x: 14, y: -13 };
  const c = $('floor'), g = c.getContext('2d'); let W = 0, H = 0, dpr = 1, depth = 0, held = false, running = false, then = 0, view = { s: 1, x: 0, y: 0 };
  function fit() { dpr = Math.min(2, devicePixelRatio || 1); W = c.clientWidth; H = c.clientHeight; c.width = W * dpr; c.height = H * dpr; }

  // how close you are at each depth: what half-width of floor fits, and how much the camera follows the people
  const NEAR = [330, 292, 172, 108], FOLLOW = [0, .18, .8, 1];
  function look() {
    const k = clamp(depth, 0, 3), i = Math.min(2, Math.floor(k)), t = k - i, tight = small();
    const px = W * (tight ? .5 : .735), box = tight ? Math.min(W, H) * .5 : Math.min(px - W * .475, H * .44), half = Math.exp(lerp(Math.log(NEAR[i]), Math.log(NEAR[i + 1]), t)) * (1 - (depth - k) * .25);
    const f = lerp(FOLLOW[i], FOLLOW[i + 1], t);
    // past the first minute the floor keeps growing inside a round window, so it never runs into the text
    view = { s: box / half * (tight && k < 1 ? .98 : 1), x: px, y: H * (tight ? .5 : .47), cx: eye.x * f, cy: eye.y * f, lens: tight || k <= 1 ? 0 : box * lerp(1.5, 1, ease((k - 1) / .4)), rim: ease((k - 1.15) / .3) };
  }
  const zoneOf = p => Math.floor((((Math.atan2(p.y, p.x) + STEP) % TAU) + TAU) % TAU / STEP) % 12;

  function step(t, dt) {
    const calm = 1 + depth * .5; // people walk slower on screen the closer you look
    people.forEach((p, i) => {
      if (!(i === 0 && held) && t > p.until) { const a = Math.random() * TAU, d = 50 + Math.random() * 150; p.tx = Math.cos(a) * d; p.ty = Math.sin(a) * d; p.until = t + (3600 + Math.random() * 3800) * calm;
        people.forEach(q => { if (q === p) return; const dx = p.tx - q.tx, dy = p.ty - q.ty, l = Math.hypot(dx, dy) || 1; if (l < 62) { p.tx = q.tx + dx / l * 62; p.ty = q.ty + dy / l * 62; } }); }
      const k = 1 - Math.exp(-dt / (i === 0 && held ? 130 : 1300 * calm)), dx = (p.tx - p.x) * k, dy = (p.ty - p.y) * k, v = Math.hypot(dx, dy); p.x += dx; p.y += dy; p.walk += v * .115;
      const aim = v > .12 ? Math.atan2(dy, dx) : Math.atan2(heart.y - p.y, heart.x - p.x); let turn = aim - p.turn; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); p.turn += turn * (1 - Math.exp(-dt / 420));
      p.zone = zoneOf(p); const key = p.zone * 3 + i; if (!beams.has(key)) beams.set(key, { z: p.zone, c: p.c, i, on: 0 });
    });
    beams.forEach((b, key) => { const lit = people[b.i].zone === b.z; b.on += ((lit ? 1 : 0) - b.on) * (1 - Math.exp(-dt / 260)); if (!lit && b.on < .01) beams.delete(key); });
    const mx = people.reduce((s, p) => s + p.x, 0) / 3, my = people.reduce((s, p) => s + p.y, 0) / 3, active = new Set(people.map(p => p.zone));
    let best = null, low = 1e9;
    dots.forEach(d => { const lit = d.zones.some(z => active.has(z)); d.on += ((lit ? 1 : 0) - d.on) * (1 - Math.exp(-dt / 420)); if (!lit) return; const l = Math.hypot(d.x - mx, d.y - my) - (d === heart.on ? 16 : 0); if (l < low) { low = l; best = d; } });
    if (best) heart.on = best; const k = 1 - Math.exp(-dt / 190); heart.x += (mx - heart.x) * k; heart.y += (my - heart.y) * k;
    const e = 1 - Math.exp(-dt / 900); const near = ease(depth - 2) * .74, me = people[0]; eye.x += (lerp(heart.x, me.x, near) - eye.x) * e; eye.y += (lerp(heart.y, me.y, near) - eye.y) * e; // the last level walks with the blue person
  }

  const wedge = (z, a, b) => { g.beginPath(); g.arc(0, 0, b, mid(z) - STEP / 2, mid(z) + STEP / 2); g.arc(0, 0, a, mid(z) + STEP / 2, mid(z) - STEP / 2, true); g.closePath(); };
  let widths = {};
  function label(text, a, px) { // along the ring, always readable from outside or inside
    g.font = `700 ${px}px F,sans-serif`; const low = Math.sin(a) > .1, rad = (R + IN) / 2, w = widths[text] ||= [...text].map(ch => g.measureText(ch).width + .7), sum = w.reduce((s, x) => s + x, 0); let at = a - (low ? -1 : 1) * sum / 2 / rad;
    [...text].forEach((ch, i) => { const half = w[i] / 2 / rad * (low ? -1 : 1); at += half; g.save(); g.rotate(at); g.translate(rad, 0); g.rotate(low ? -Math.PI / 2 : Math.PI / 2); g.fillText(ch, 0, 0); g.restore(); at += half; });
  }
  const FOOT = new Path2D('M-5-15C2-17 7-10 6-2C5 5 7 10 4 15C1 19-6 18-7 12C-8 5-11-13-5-15Z');
  function feet(p, s, o) {
    g.save(); g.translate(p.x, p.y); g.rotate(p.turn + Math.PI / 2); g.globalAlpha = o; const lift = Math.sin(p.walk) * 5.5;
    for (const m of [1, -1]) { g.save(); g.translate(-m * 8.5, lift * m); g.scale(m * .82, .82); g.save(); g.translate(1.5, 2.5); g.fillStyle = 'rgba(0,0,0,.45)'; g.fill(FOOT); g.restore(); g.fillStyle = '#f4f2ee'; g.fill(FOOT); g.lineWidth = 1.3; g.strokeStyle = p.c; g.stroke(FOOT); g.restore(); }
    g.restore();
  }
  function paint() {
    look(); const { s, x, y, cx, cy } = view; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    g.save(); if (view.lens) { g.beginPath(); g.arc(x, y, view.lens, 0, TAU); g.clip(); }
    g.translate(x, y); g.scale(s, s); g.translate(-cx, -cy); g.textAlign = 'center'; g.textBaseline = 'middle';
    beams.forEach(b => { const l = g.createRadialGradient(0, 0, R - 4, 0, 0, 410); l.addColorStop(0, b.c); l.addColorStop(1, b.c + '00'); g.globalAlpha = .42 * ease(b.on); g.fillStyle = l; wedge(b.z, R - 4, 410); g.fill(); });
    g.globalAlpha = 1; const soft = g.createRadialGradient(0, 0, R - 8, 0, 0, R + 26); soft.addColorStop(0, 'rgba(40,55,80,.13)'); soft.addColorStop(1, 'rgba(40,55,80,0)'); g.fillStyle = soft; g.beginPath(); g.arc(0, 0, R + 26, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
    beams.forEach(b => { g.globalAlpha = .92 * ease(b.on); g.fillStyle = b.c; wedge(b.z, IN, R); g.fill(); }); g.globalAlpha = 1;
    g.fillStyle = DARK; g.beginPath(); g.arc(0, 0, IN, 0, TAU); g.fill();
    g.fillStyle = '#15181d'; if (depth < 2.6) ZONES.forEach((z, i) => label(z, mid(i), z.length > 11 ? 17 : 19));
    people.forEach(p => { const l = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, 82); l.addColorStop(0, p.c + 'c0'); l.addColorStop(.35, p.c + '55'); l.addColorStop(1, p.c + '00'); g.fillStyle = l; g.save(); g.beginPath(); g.arc(0, 0, IN, 0, TAU); g.clip(); g.fillRect(p.x - 82, p.y - 82, 164, 164); g.restore(); });
    const names = ease((depth - 1.25) / .6), px = Math.min(11.5, 15 / s), big = Math.min(23, 25 / s);
    dots.forEach(d => { const on = ease(d.on); g.globalAlpha = .13 + .82 * on; g.fillStyle = '#fff'; g.beginPath(); g.arc(d.x, d.y, d.r * (.55 + .45 * on), 0, TAU); g.fill(); });
    if (names > .01) { // the bigger sub-genres get their name first; a name that would touch another one fades out
      g.font = `400 ${px}px F,sans-serif`; const taken = [[heart.x - 62 * big / 15, heart.y - 14, 124 * big / 15, 34 + big]];
      sorted.forEach(d => { const w = (d.w ||= g.measureText(d.name).width / px) * px + px * .6, b = [d.x - w / 2, d.y + d.r, w, px * 1.5], hit = d === heart.on || d.on < .3 || taken.some(q => b[0] < q[0] + q[2] && q[0] < b[0] + b[2] && b[1] < q[1] + q[3] && q[1] < b[1] + b[3]);
        if (!hit) taken.push(b); d.name1 = (d.name1 || 0) + ((hit ? 0 : 1) - (d.name1 || 0)) * .09; if (d.name1 > .02) { g.globalAlpha = names * ease(d.on) * d.name1 * .85; g.fillText(d.name, d.x, d.y + d.r + px * .8); } });
    }
    g.globalAlpha = .75; g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.beginPath(); people.forEach(p => { g.moveTo(p.x, p.y); g.lineTo(heart.x, heart.y); }); g.stroke();
    g.setLineDash([3, 4]); g.strokeStyle = GREEN; g.globalAlpha = .9; g.beginPath(); g.moveTo(heart.x, heart.y); { const dx = heart.on.x - heart.x, dy = heart.on.y - heart.y, l = Math.hypot(dx, dy) || 1, q = Math.max(0, l - heart.on.r - 4) / l; g.lineTo(heart.x + dx * q, heart.y + dy * q); } g.stroke(); g.setLineDash([]);
    g.globalAlpha = 1; g.strokeStyle = GREEN; g.lineWidth = 2.4; g.beginPath(); g.arc(heart.on.x, heart.on.y, heart.on.r + 4, 0, TAU); g.stroke();
    const f = ease((depth - .35) / .7);
    people.forEach(p => { if (f < 1) { g.globalAlpha = 1 - f; g.fillStyle = p.c; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, 13, 0, TAU); g.fill(); g.stroke(); } if (f > 0) feet(p, s, f); });
    g.globalAlpha = .28; g.fillStyle = GREEN; g.beginPath(); g.arc(heart.x, heart.y, 19, 0, TAU); g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(heart.x, heart.y, 10, 0, TAU); g.fill();
    g.font = `700 ${big}px F,sans-serif`; g.lineJoin = 'round'; g.strokeStyle = DARK; g.lineWidth = big * .34; g.fillStyle = '#fff'; g.strokeText(heart.on.name, heart.x, heart.y + 16 + big * .7); g.fillText(heart.on.name, heart.x, heart.y + 16 + big * .7);
    g.restore(); if (view.rim > 0 && view.lens) { g.globalAlpha = view.rim; g.strokeStyle = '#fff'; g.lineWidth = 10; g.beginPath(); g.arc(x, y, view.lens - 4, 0, TAU); g.stroke(); }
  }
  function frame(t) { const dt = Math.min(50, t - then || 16); then = t; step(t, dt); paint(); if (running) requestAnimationFrame(frame); }
  const once = () => { for (let i = 0; i < 160; i++) { people.forEach(p => p.until = 1e12); step(0, 50); } paint(); }; // reduced motion: only the pointer moves anything
  function follow(e) {
    const b = c.getBoundingClientRect(), x = (e.clientX - b.left - view.x) / view.s + view.cx, y = (e.clientY - b.top - view.y) / view.s + view.cy, d = Math.hypot(x, y); if (d > R + 40) { held = false; return; }
    held = true; const k = d > 214 ? 214 / d : 1; people[0].tx = x * k; people[0].ty = y * k; if (still) once();
  }
  c.addEventListener('pointermove', follow); c.addEventListener('pointerdown', follow); c.addEventListener('pointerleave', () => held = false); addEventListener('pointercancel', () => held = false);
  addEventListener('resize', () => { fit(); if (!running) paint(); });
  fit(); for (let i = 0; i < 60; i++) step(0, 50); document.fonts.ready.then(() => { widths = {}; dots.forEach(d => d.w = 0); if (!running) paint(); });
  new IntersectionObserver(([e]) => { if (still) { paint(); return; } const on = e.isIntersecting; if (on && !running) { running = true; then = 0; requestAnimationFrame(frame); } running = on; }).observe(c);

  window.CASE = { home: '../index.html#in-orbit', top: .36, camera(d) { depth = d; if (!running) paint(); } };

  /* ---------- the still drawings ---------- */
  const foot = 'M-5-15C2-17 7-10 6-2C5 5 7 10 4 15C1 19-6 18-7 12C-8 5-11-13-5-15Z';
  const pair = (x, y, turn, col, k = 1, line = '#fff') => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})" fill="${col}" stroke="${line}" stroke-width="1.5"><path d="${foot}" transform="translate(-10 3)"/><path d="${foot}" transform="translate(10 -4) scale(-1 1)"/></g>`;
  $('walkers').innerHTML = [[116, 194, 62, BLUE], [262, 72, 218, RED], [286, 214, 304, YELLOW]].map(([x, y, a, col]) => pair(x, y, a, col, 1.7)).join('');
  $('crowd').innerHTML = pair(200, 150, 20, '#15181d', 2, '#cfd5dc');

  // 100 blues releases and 100 rock releases
  const grid = (x, n) => Array.from({ length: 100 }, (_, i) => `<circle cx="${x + i % 10 * 23.5 + 10}" cy="${92 + Math.floor(i / 10) * 23.5}" r="8" fill="${i < n ? '#2f67d8' : '#dbe1e8'}"/>`).join('');
  $('between').innerHTML = `<text class="n" x="0" y="40">56</text><text x="62" y="40">of 100 blues</text><text class="n" x="325" y="40">41</text><text x="387" y="40">of 100 rock</text>${grid(0, 56)}${grid(325, 41)}`;

  // in-between tags as pairs of bars, sharing the middle
  function flys() {
    const w = $('flys').parentElement.clientWidth || 1000, s = small(), VW = s ? 720 : 1200, row = s ? 74 : 58, gap = s ? 104 : 96, k = (VW / 2 - gap - (s ? 118 : 150)) / 60, name = { 10: 'Blues', 0: 'Rock', 5: 'Pop', 8: 'Latin', 6: 'Country', 11: 'Jazz' }, svg = $('flys'), m = VW / 2;
    svg.setAttribute('viewBox', `0 0 ${VW} ${BOTH.length * row}`);
    svg.innerHTML = BOTH.map(([n, a, x, b, y], i) => { const t = i * row + row / 2, h = s ? 30 : 26; return `<text class="b" x="${m}" y="${t + 6}" text-anchor="middle">${n}</text><rect x="${m - gap - x * k}" y="${t - h / 2}" width="${x * k}" height="${h}" rx="4" fill="#2f67d8"/><rect x="${m + gap}" y="${t - h / 2}" width="${y * k}" height="${h}" rx="4" fill="#2f67d8"/><text x="${m - gap - x * k - 12}" y="${t + 6}" text-anchor="end">${name[a]} <tspan class="b">${x}</tspan></text><text x="${m + gap + y * k + 12}" y="${t + 6}"><tspan class="b">${y}</tspan> ${name[b]}</text>`; }).join('');
  }
  flys(); addEventListener('resize', flys);
})();
