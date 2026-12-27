/* Trash to Treasure: the opening moves from screen to screen. Below it, a milk carton turns into a small farm in four steps, and the loop is drawn to fit the screen. */
{
  const $ = i => document.getElementById(i), still = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const TODO = [['Cut the carton open', 'Cut it open', 'Rubbish? Not for long.'], ['Fill it with soil', 'Add soil', 'Now it’s a pot.'], ['Plant three seeds', 'Plant seeds', 'Soft soil. Push them in with a finger.'], ['Water it and wait', 'Water it', 'All set. It needs a drink.']];
  let step = 0, at = 0, run = 0; // step: how many are done; at: the same, but moving
  function draw() {
    const s = i => ease(at - i), cut = s(0), soil = s(1), seed = s(2), grow = s(3), L = 170, R = 350, T = 190, B = 380;
    const plant = (x, h, d) => { const g = clamp(grow * 1.3 - d, 0, 1), y = T + 20 - h * g; return g ? `<g><path d="M${x} ${T + 22}Q${x + 6} ${(T + y) / 2 + 10} ${x} ${y}" stroke="#6b8f35" stroke-width="6" fill="none" stroke-linecap="round"/>${[[.5, -1], [.68, 1], [1, -1], [1, 1]].map(([k, v]) => `<path d="M0 0C${v * 10}-16 ${v * 32}-18 ${v * 42}-6C${v * 32} 8 ${v * 10} 8 0 0Z" fill="${k === 1 ? '#8fb34a' : '#7aa03e'}" transform="translate(${x} ${T + 20 - h * g * k}) scale(${g})"/>`).join('')}</g>` : ''; };
    const flower = clamp(grow * 2 - 1, 0, 1);
    $('farm').innerHTML = `<ellipse cx="260" cy="388" rx="150" ry="12" fill="#e2dcc0"/>
     ${flower ? `<g transform="translate(436 118) scale(${flower * .82}) rotate(${(1 - flower) * -60})"><g fill="#e9a035">${[0, 60, 120, 180, 240, 300].map(a => `<circle cx="0" cy="-44" r="31" transform="rotate(${a})"/>`).join('')}</g><circle r="46" fill="#f3e9da"/><ellipse cx="-14" cy="-8" rx="4.5" ry="8" fill="#26302a"/><ellipse cx="14" cy="-8" rx="4.5" ry="8" fill="#26302a"/><path d="M-9 8H9Q8 22 0 22Q-8 22-9 8Z" fill="#26302a"/><circle cx="-27" cy="8" r="7" fill="#d9634a"/><circle cx="27" cy="8" r="7" fill="#d9634a"/></g>` : ''}
     ${plant(208, 96, .3)}${plant(260, 128, 0)}${plant(314, 88, .2)}
     <g opacity="${1 - cut}" transform="translate(${cut * 130} ${cut * -70}) rotate(${cut * 38} 260 150)"><path d="M${L} ${T}L200 118H320L${R} ${T}Z" fill="#fff" stroke="#bcc6cc" stroke-width="3" stroke-linejoin="round"/><rect x="200" y="92" width="120" height="28" rx="3" fill="#eef2f4" stroke="#bcc6cc" stroke-width="3"/><circle cx="260" cy="156" r="17" fill="#5b8fd0"/></g>
     <path d="M${L} ${T}H${R}V${B}H${L}Z" fill="#fff" stroke="#bcc6cc" stroke-width="3" stroke-linejoin="round"/>
     ${soil ? `<path d="M${L + 3} ${T + 2}Q260 ${T - 16 * soil} ${R - 3} ${T + 2}V${T + 2 + 34 * soil}Q260 ${T + 2 + 44 * soil} ${L + 3} ${T + 2 + 34 * soil}Z" fill="#6a4a33"/>` : ''}
     ${seed ? [208, 260, 314].map(x => `<ellipse cx="${x}" cy="${T - 46 + 56 * seed}" rx="8" ry="6" fill="#e3b566" opacity="${1 - grow}"/>`).join('') : ''}
     <path d="M${L} 268Q215 250 260 268T${R} 268V${B - 2}H${L}Z" fill="#8fb8e0"/><text x="260" y="330" font-family="F,Arial,sans-serif" font-size="40" font-weight="700" fill="#fff" text-anchor="middle">MILK</text>
     ${grow > 0 && grow < .75 ? [190, 232, 262, 296, 334].map((x, i) => `<path d="M0-9C6 0 7 4 7 7A7 7 0 0 1-7 7C-7 4-6 0 0-9Z" fill="#6aa7d8" transform="translate(${x} ${40 + ((grow * 420 + i * 47) % 140)})"/>`).join('') : ''}`;
  }
  function show(focus) {
    $('todo').innerHTML = TODO.map(([t], i) => `<li class="${i < step ? 'ok' : i === step ? 'now' : ''}">${t}</li>`).join('');
    $('make').textContent = step < 4 ? TODO[step][1] : 'Make another'; $('say').textContent = step < 4 ? TODO[step][2] : 'You completed the project “Plant farm”!';
    $('farm').setAttribute('aria-label', ['A milk carton', 'A milk carton with its top cut off', 'The carton filled with soil', 'Three seeds in the soil', 'Three green plants growing out of the carton, and a smiling flower'][step]);
  }
  $('make').addEventListener('click', () => {
    if (step > 3) { run++; step = at = 0; show(); return draw(); }
    const from = at, to = ++step, id = ++run, t0 = performance.now(), ms = still ? 0 : to === 4 ? 1900 : 650; show();
    const tick = now => { if (id !== run) return; const t = ms ? Math.min(1, (now - t0) / ms) : 1; at = from + (to - from) * t; draw(); if (t < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  });
  show(); draw();

  const loop = $('loop'), NAMES = ['Production', 'Use', 'Recycle', 'Remanufacture', 'Replace', 'Educate']; let shape = null;
  function ring() { // two rows of three; on a phone, three rows of two
    const phone = innerWidth <= 820; if (shape === phone) return; shape = phone;
    const at = phone ? [[90, 40], [270, 40], [270, 150], [270, 260], [90, 260], [90, 150]] : [[160, 50], [600, 50], [1040, 50], [1040, 230], [600, 230], [160, 230]], w = phone ? 158 : 230, h = phone ? 48 : 64;
    loop.setAttribute('viewBox', phone ? '0 0 360 300' : '0 0 1200 280');
    loop.innerHTML = '<defs><marker id="tip" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M1 1L8 5L1 9" fill="none" stroke="#15181d" stroke-width="1.6"/></marker></defs>'
      + at.map((a, i) => { const b = at[(i + 1) % 6], dx = Math.sign(b[0] - a[0]), dy = Math.sign(b[1] - a[1]), g = phone ? 2 : 14; return `<path d="M${a[0] + dx * (w / 2 + g)} ${a[1] + dy * (h / 2 + 8)}L${b[0] - dx * (w / 2 + g)} ${b[1] - dy * (h / 2 + 8)}" stroke="#15181d" stroke-width="2.5" marker-end="url(#tip)"/>`; }).join('')
      + at.map(([x, y], i) => `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${h / 2}" fill="${i < 2 ? '#1f7896' : '#b86f10'}"/><text x="${x}" y="${y + 7}"${phone ? ' style="font-size:19px"' : ''}>${NAMES[i]}</text>`).join('');
  }
  ring(); addEventListener('resize', ring);
  window.CASE = { home: '../index.html#trash-to-treasure', top: .36, camera: photoCamera($('photo'), [[.5, .52, 1.02], [.15, .52, .42], [.54, .56, .4], [.83, .52, .42]], [[.5, .5, 1.02], [.15, .56, .52], [.54, .5, .5], [.8, .5, .56]], false) };
}
