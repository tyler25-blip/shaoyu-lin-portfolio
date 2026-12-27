/* Focus Anchor: the opening moves closer to the card, from the question to a step to the finished task. Below it the same new tab works for one example task. */
{
  const $ = i => document.getElementById(i), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, tight = () => innerWidth <= 820;
  const GOAL = 'Write the project report', STEPS = ['Open a blank document and type the title', 'List three bullet points you already know', 'Turn the first bullet into one sentence', 'Turn the second bullet into one sentence', 'Read it once, then hand it in'];
  const dots = n => `<div class="dots">${STEPS.map((_, i) => `<i class="${i < n ? 'ok' : i === n ? 'on' : ''}"></i>`).join('')}</div>`;
  const step = n => `<div class="inset stp"><small>STEP ${n + 1} OF 5</small><b>${STEPS[n]}</b></div>${dots(n)}`, on = `<div class="lb">YOU’RE WORKING ON</div><div class="go">${GOAL}</div>`;
  const b = (does, text, cls = '') => `<button type="button" data-do="${does}" class="${cls}">${text}</button>`;
  const CARD = {
    add: () => `<div class="hd">What are you here to do?</div><div class="mu">Tell me your goal and I’ll break it into tiny steps.</div><div class="inset field">${GOAL}</div>${b('break', 'Break it down for me', 'btn')}`,
    load: () => '<div class="spin"></div><div class="mu" style="text-align:center;margin-top:26px">Breaking it into tiny steps…</div>',
    step: n => `${on}${step(n)}${b('done', n < 4 ? 'Done, next step' : 'Done', 'btn')}<div class="gh">${b('look', 'Look something up')}${b('snooze', 'Snooze 15 min')}</div>`,
    ask: n => `<div class="hd">Wait — where are you going?</div>${on}${step(n)}${b('back', 'Back to my task', 'btn')}${b('done', 'I finished this step', 'btn q')}<div class="gh">${b('look', 'Look something up')}${b('snooze', 'Snooze 15 min')}</div>`,
    end: () => `<div class="hd" style="font-size:48px">You did it.</div><div class="mu" style="text-decoration:line-through;font-size:25px">${GOAL}</div><div class="inset rv"><b>TODAY YOU FINISHED</b>✓ ${GOAL}</div>${b('again', 'Start a new task', 'btn')}`
  };

  /* ---------- the opening ---------- */
  const scene = $('scene'), SHOW = [['ask', 1], ['step', 0], ['end', 0]]; let win, card, states = [], tall = [], depth = 0, shape = null;
  function build() {
    shape = tight(); scene.innerHTML = `<div class="win${shape ? ' tight' : ''}"><div class="tabs"><button class="tab doc" tabindex="-1">Project report</button><button class="tab" aria-selected="true" tabindex="-1">New tab</button><button class="plus" tabindex="-1">+</button></div><div class="page"></div><div class="card" style="transition:none">${SHOW.map(([k, n]) => `<div class="state">${CARD[k](n)}</div>`).join('')}</div></div>`;
    scene.querySelectorAll('button').forEach(x => x.tabIndex = -1); scene.firstChild.inert = true; win = scene.firstChild; card = win.querySelector('.card'); states = [...card.children]; tall = states.map(s => s.offsetHeight);
  }
  function camera(d) {
    depth = d; if (shape !== tight()) build(); d = clamp(d, 0, 3);
    const W = scene.clientWidth, H = scene.clientHeight, w = win.offsetWidth, h = win.offsetHeight, cw = card.offsetWidth, mid = h / 2 + 31, X = shape ? .5 : lerp(.73, .75, ease(d));
    const show = [1 - ease((d - 1.25) / .22), Math.min(ease((d - 1.5) / .24), 1 - ease((d - 2.25) / .22)), ease((d - 2.5) / .24)], ch = d < 2 ? lerp(tall[0], tall[1], ease((d - 1.2) / .6)) : lerp(tall[1], tall[2], ease((d - 2.2) / .6));
    states.forEach((s, i) => { s.style.opacity = show[i].toFixed(3); s.style.visibility = show[i] ? 'visible' : 'hidden'; }); card.style.height = ch + 'px';
    const fit = (p, q) => Math.min(p * W / cw, q * H / ch), K = shape ? [Math.min(.86 * W / w, .86 * H / h), fit(.8, .84), fit(.9, .8), fit(.84, .76)] : [Math.min(.5 * W / w, .74 * H / h), fit(.37, .74), fit(.43, .8), fit(.38, .7)];
    const i = Math.min(2, Math.floor(d)), t = ease(d - i), s = K[i] * Math.pow(K[i + 1] / K[i], t), near = ease(d), fy = lerp(h / 2, mid, near), y = lerp(shape ? .54 : .47, shape ? .56 : .46, near) * H;
    win.style.transform = `translate(${X * W - w / 2 * s}px,${y - fy * s}px) scale(${s})`;
  }
  build();

  /* ---------- the one that works ---------- */
  const box = $('try'), WRITTEN = ['', '', 'Four interviews, one shared problem', 'What we tried first, and why it failed', 'What we would test next'];
  let at = 'add', n = 0, away = false, timer = 0, size = null; // away: the report is in front
  const SAY = { add: 'Your goal is already filled in. Press “Break it down for me”.', load: 'One moment…', step: 'Do the step, then say you’re done.', doc: 'You’re writing. Now open a new tab, out of habit. Press the plus.', ask: 'It asks. Pick any answer, they’re all fine.', end: 'No score. Only what you finished.', look: 'Off you go. Open another new tab and it asks again.', snooze: 'Quiet for 15 minutes. Here you can press the plus right away.', back: 'And you’re back where you left off.' };
  const say = k => $('say').textContent = SAY[k];
  function draw(key, focus) {
    const old = box.querySelector('.card')?.offsetHeight, doc = n > 0 || away, plain = at === 'look';
    box.innerHTML = `<div class="win${tight() ? ' tight' : ''}"><div class="tabs">${doc ? `<button class="tab doc" type="button" data-do="report" aria-selected="${away}">Project report</button>` : ''}${away ? '' : '<button class="tab" type="button" aria-selected="true" tabindex="-1">New tab</button>'}<button class="plus${away || plain ? ' call' : ''}" type="button" data-do="plus" aria-label="Open a new tab">+</button></div>`
      + (away ? `<div class="page paper"><b>Project report</b>${WRITTEN.slice(2, 2 + Math.max(0, n - 0)).map(t => `<p>• ${t}</p>`).join('')}${n > 1 ? [96, 100, 88, 62].slice(0, n).map(w => `<i style="width:${w}%"></i>`).join('') : ''}</div>` : `<div class="page"></div>${plain ? '' : `<div class="card"><div class="state">${CARD[at](n)}</div></div>`}`) + '</div>';
    fit(); const c = box.querySelector('.card'); if (c && old) { const h = c.offsetHeight; if (h !== old) { c.style.height = old + 'px'; c.offsetHeight; c.style.height = h + 'px'; } }
    if (key) say(key); if (focus) (box.querySelector('.btn') || box.querySelector('.plus')).focus({ preventScroll: true });
  }
  function fit() { size = tight(); const w = box.firstChild, W = box.clientWidth, s = Math.min(1, size ? W * .94 / 640 : Math.min(W * .82 / 1184, innerHeight * .74 / 928)), pad = size ? 22 : 44; box.style.height = w.offsetHeight * s + pad * 2 + 'px'; w.style.transform = `translate(${(W - w.offsetWidth * s) / 2}px,${pad}px) scale(${s})`; }
  box.addEventListener('click', e => {
    const does = e.target.closest('[data-do]')?.dataset.do; if (!does) return; const key = e.detail === 0; clearTimeout(timer);
    if (does === 'break') { at = 'load'; draw('load'); timer = setTimeout(() => { at = 'step'; n = 0; draw('step', key); }, 1100); }
    else if (does === 'done') { n++; if (n > 4) { at = 'end'; n = 5; draw('end', key); } else { at = 'step'; away = true; draw('doc', key); } }
    else if (does === 'plus') { if (at === 'load') { at = 'step'; } const busy = at !== 'add' && at !== 'end'; if (busy) at = 'ask'; away = false; draw(busy ? 'ask' : at, key); }
    else if (does === 'back' || does === 'report') { if (at !== 'end') at = 'ask'; away = true; draw('back', key); }
    else if (does === 'look') { at = 'look'; away = false; draw('look', key); }
    else if (does === 'snooze') { at = 'ask'; away = true; draw('snooze', key); }
    else if (does === 'again') { at = 'add'; n = 0; away = false; draw('add', key); }
  });

  $('stairs').innerHTML = STEPS.map((s, i) => `<li style="--s:${[36, 52, 68, 84, 100][i]}%"><b>${i + 1}</b>${s}</li>`).join('');
  new ResizeObserver(() => { if (!box.clientWidth) return; if (size !== tight() || !box.firstChild) draw(); else fit(); }).observe(box); say('add'); draw();
  addEventListener('resize', () => camera(depth));
  window.CASE = { home: '../index.html#focus-anchor', top: .36, camera };
}
