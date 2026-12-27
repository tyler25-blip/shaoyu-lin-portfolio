/* Lively: the opening moves from the whole kit to one card. Below it, a bag to seal: five strokes of the pump pull the air out, then the frame goes on. */
{
  const $ = i => document.getElementById(i), lerp = (a, b, t) => a + (b - a) * t, still = matchMedia('(prefers-reduced-motion:reduce)').matches, STROKES = 5;
  const FINDS = {
    leaf: { name: 'A leaf', place: 'Daan Forest Park', land: 'Taiwan', frame: '#f3a63a', ink: '#2f5a2a', edge: [58, 82], art: '<path d="M0 74C-8 40-56 30-50-20C-46-56-14-70 4-84C18-62 52-48 50-10C48 34 8 42 0 74Z" fill="#6f9440"/><path d="M0 92C0 40 2-10 4-70M1 36L-30 8M1 36L32 14M2-2L-26-26M2-2L30-20" fill="none" stroke="#48692a" stroke-width="4" stroke-linecap="round"/>' },
    stone: { name: 'A stone', place: 'Hehuan Mountain', land: 'Taiwan', frame: '#d9b27c', ink: '#234f3c', edge: [62, 62], art: '<path d="M-52 22L-40-30L-6-58L34-40L56 4L38 48L-14 56Z" fill="#a89a80"/><path d="M-40-30L-2-8L34-40M-2-8L-14 56M-2-8L56 4" fill="none" stroke="#857860" stroke-width="3.5" stroke-linejoin="round"/><path d="M-40-30L-6-58L34-40L-2-8Z" fill="#beb197"/>' },
    coral: { name: 'A piece of coral', place: 'The Great Barrier Reef', land: 'Australia', frame: '#2f78c4', ink: '#fff', edge: [60, 72], art: '<path d="M0 70V8M0 34C-22 26-36 8-38-22M0 22C22 14 34-4 36-34M-26 4C-40-2-50-14-52-30M22 0C38 0 50-10 54-24M0 8C-2-18-14-34-12-60M0 0C6-20 14-34 12-64" fill="none" stroke="#e2705a" stroke-width="13" stroke-linecap="round"/>' }
  };
  let find = 'leaf', done = 0, air = 1, push = 0, frame = 0, run = 0;
  const today = (d => `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`)(new Date());
  function draw() {
    const f = FINDS[find], [ex, ey] = f.edge, cx = 260, cy = 235, a = air, W = 94, T = cy - 150, B = cy + 140, puff = 34 * a, n = 1 - a;
    const bag = `M${cx - W} ${T}Q${cx} ${T - 6 * a} ${cx + W} ${T}Q${cx + W + puff} ${cy} ${cx + W} ${B}Q${cx} ${B + 14 * a} ${cx - W} ${B}Q${cx - W - puff} ${cy} ${cx - W} ${T}Z`;
    const folds = [[-1, -1], [1, -1], [-1, 1], [1, 1], [-1, 0], [1, 0], [0, 1], [-.5, 1], [.5, 1], [-1, -.4], [1, .5]].map(([x, y]) => { const l = Math.hypot(x, y); return `M${cx + x / l * (ex + 8)} ${cy + 8 + y / l * (ey + 6)}L${cx + x * W * .94} ${cy + y * (y > 0 ? 128 : 122)}`; }).join('');
    const y = 34 * push * (1 - frame), px = cx + 0, up = T - 6 - 70 * frame;
    $('bag').innerHTML = `<ellipse cx="260" cy="452" rx="${lerp(130, 150, frame)}" ry="13" fill="#b9c8d6" opacity=".6"/>
     ${frame ? `<g opacity="${frame}" transform="translate(0 ${(1 - frame) * 26})"><rect x="140" y="58" width="240" height="388" rx="24" fill="${f.frame}"/><path d="M140 372Q170 330 200 358Q236 296 272 350Q306 312 336 352Q360 336 380 360V422Q380 446 356 446H164Q140 446 140 422Z" fill="${f.frame}"/></g>` : ''}
     <path d="${bag}" fill="#fff" opacity="${lerp(.62, .8, frame)}"/>
     <g transform="translate(${cx} ${cy + 8 + a * 16}) rotate(${a * -9})">${f.art}</g>
     <path d="${folds}" stroke="#93a7ba" stroke-width="2.4" stroke-linecap="round" opacity="${n * .8}"/>
     <path d="M${cx - W + 14 - puff * .5} ${cy + 60}Q${cx - W - 4 - puff * .6} ${cy} ${cx - W + 16 - puff * .4} ${cy - 70}" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity="${.3 + a * .7}"/>
     <path d="${bag}" fill="none" stroke="#9fb3c6" stroke-width="2.5"/>
     <circle cx="${cx}" cy="${T + 26}" r="16" fill="#1f4f9c"/><circle cx="${cx}" cy="${T + 26}" r="5" fill="#dfe8f0"/>
     ${frame ? `<g opacity="${frame}" transform="translate(0 ${(1 - frame) * 26})"><path fill-rule="evenodd" d="M164 58H356Q380 58 380 82V422Q380 446 356 446H164Q140 446 140 422V82Q140 58 164 58ZM172 78Q160 78 160 90V356Q182 330 204 352Q238 300 274 346Q306 316 334 348Q348 336 360 350V90Q360 78 348 78Z" fill="${f.frame}"/><g fill="${f.ink}" font-family="F,Arial,sans-serif" text-anchor="middle"><text x="260" y="388" font-size="18">${today}</text><text x="260" y="410" font-size="18">${f.place},</text><text x="260" y="431" font-size="18">${f.land}</text></g></g>` : ''}
     <g opacity="${1 - frame}" transform="translate(${px} ${up})"><g transform="translate(0 ${y})"><path d="M0 -64V-36" stroke="#f3a63a" stroke-width="14"/><path d="M-32 -104Q-32 -122 0 -122Q32 -122 32 -104Q20 -92 0 -92Q-20 -92 -32 -104Z" transform="translate(0 38)" fill="#fbfaf7" stroke="#cfd6dc" stroke-width="2"/></g><g transform="translate(0 6)" fill="#fbfaf7" stroke="#cfd6dc" stroke-width="2"><rect x="-27" y="-44" width="54" height="21" rx="10"/><rect x="-28" y="-24" width="56" height="21" rx="10"/></g><rect x="-24" y="2" width="48" height="13" rx="5" fill="#f3a63a"/><path d="M-20 15H20L13 34H-13Z" fill="#fff" opacity=".85" stroke="#cfd6dc" stroke-width="2"/></g>`;
    $('air').style.width = (1 - done / STROKES) * 100 + '%';
  }
  function play(ms, step, then) { const id = ++run, t0 = performance.now(); const tick = now => { if (id !== run) return; const t = still || !ms ? 1 : Math.min(1, (now - t0) / ms); step(t); draw(); if (t < 1) requestAnimationFrame(tick); else then?.(); }; requestAnimationFrame(tick); }
  const smooth = t => t * t * (3 - 2 * t), target = n => Math.pow(1 - n / STROKES, 1.15);
  function reset(k) { run++; find = k; done = 0; air = 1; push = 0; frame = 0; [...$('finds').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); $('pump').textContent = 'Pump'; $('say').textContent = 'The bag is full of air. Five strokes should do it.'; draw(); }
  $('finds').innerHTML = Object.entries(FINDS).map(([k, f]) => `<button type="button" data-k="${k}">${f.name}</button>`).join('');
  $('finds').addEventListener('click', e => { const k = e.target.dataset.k; if (k) reset(k); });
  $('pump').addEventListener('click', () => {
    if (done >= STROKES) return reset(find); done++; const from = air, to = target(done);
    $('say').textContent = done < STROKES ? ['', 'One. The bag sinks a little.', 'Two. Keep going.', 'Three. Now it’s getting tight.', 'Four. One more.'][done] : `Sealed. A card from ${FINDS[find].place}, to keep.`;
    if (done === STROKES) $('pump').textContent = 'Seal another';
    play(420, t => { push = Math.sin(Math.PI * t); air = lerp(from, to, smooth(t)); }, () => { if (done === STROKES) play(650, t => frame = smooth(t)); });
  });
  reset('leaf');
  window.CASE = { home: '../index.html#lively', top: .36, camera: photoCamera($('photo'), [[.53, .5, .82], [.47, .58, .5], [.41, .6, .34], [.435, .56, .19]], [[.5, .5, 1], [.44, .58, .58], [.42, .6, .42], [.435, .56, .24]]) };
}
