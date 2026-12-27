/* TextTune: a pile of four sheets, one per level. Reading deeper flies through them. Then the eight sections of the paper across its levels. */
{
  const $ = i => document.getElementById(i), sheets = [...$('pile').children], clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, pile = $('pile');

  function camera(d) {
    const k = ease(d), tight = innerWidth <= 820, turn = lerp(tight ? -17 : -23, tight ? -8 : -11, k), tip = lerp(9, 4, k);
    pile.style.transform = `translate(-50%,-50%) rotateX(${tip}deg) rotateY(${turn}deg)`;
    sheets.forEach((s, i) => {
      const n = i - d, c = s.style; // 0 is the sheet you are reading, 1 the next one behind it, below 0 it has passed you
      if (n < -.75) { c.visibility = 'hidden'; return; }
      c.visibility = ''; c.zIndex = 9 - i;
      if (n >= 0) { c.transform = `translate3d(${n * 6.6}%,${n * 2.6}%,${-n * 120}px)`; c.opacity = 1; }
      else { c.transform = `translate3d(${n * 14}%,${n * 5}%,${-n * 420}px)`; c.opacity = (1 - ease(-n / .62)).toFixed(3); }
    });
  }

  /* words in each section, counted from the text of every level */
  const SECTIONS = ['Introduction', 'Discovery', 'Efficiency', 'Comprehension', 'Synthesis', 'Accessibility', 'Discussion', 'Conclusion'];
  const WORDS = { 5: [79, 66, 61, 59, 41, 39, 52, 46], 25: [131, 83, 89, 98, 72, 73, 90, 53], 50: [134, 127, 115, 117, 92, 90, 154, 62], 75: [342, 263, 276, 346, 113, 80, 129, 58], 100: [529, 504, 402, 474, 422, 216, 507, 178] };
  let shape = '', picked = 2;
  function pick(i) {
    picked = i; [...$('flow').querySelectorAll('.sec')].forEach((g, n) => { g.classList.toggle('on', n === i); g.setAttribute('aria-pressed', n === i); });
    const w = l => WORDS[l][i]; $('say').textContent = `${SECTIONS[i]} takes ${w(5)} words at 5%, ${w(50)} at 50% and ${w(100)} at 100%.`;
  }
  function flow() {
    const tight = innerWidth <= 820; if (shape === String(tight)) return; shape = String(tight);
    const levels = tight ? [5, 50, 100] : [5, 25, 50, 75, 100], W = tight ? 640 : 1200, H = tight ? 640 : 560, bar = tight ? 40 : 46, right = tight ? 236 : 176, top = tight ? 84 : 76, gap = 5, size = tight ? 27 : 18;
    const unit = (H - top - 7 * gap) / 3232, X = levels.map((_, i) => i * (W - right - bar) / (levels.length - 1)), mid = top + (H - top) / 2;
    const at = levels.map(l => { const w = WORDS[l], all = w.reduce((a, b) => a + b); let y = mid - (all * unit + 7 * gap) / 2; return w.map(n => { const r = [y, n * unit]; y += n * unit + gap; return r; }); });
    const f = n => n.toFixed(1), svg = $('flow'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = levels.map((l, i) => `<text class="t" style="font-size:${tight ? 32 : 24}px" x="${X[i]}" y="${tight ? 26 : 20}">${l}%</text><text class="s" style="font-size:${tight ? 24 : 16}px" x="${X[i]}" y="${tight ? 58 : 44}">${WORDS[l].reduce((a, b) => a + b).toLocaleString('en')}${i ? '' : ' words'}</text>`).join('')
      + SECTIONS.map((name, s) => { const last = at.at(-1)[s];
        return `<g class="sec" role="button" tabindex="0" aria-label="${name}">` + X.slice(1).map((x, i) => { const [a, h] = at[i][s], [b, k] = at[i + 1][s], p = X[i] + bar, m = (p + x) / 2; return `<path class="r" d="M${p} ${f(a)}C${m} ${f(a)} ${m} ${f(b)} ${x} ${f(b)}V${f(b + k)}C${m} ${f(b + k)} ${m} ${f(a + h)} ${p} ${f(a + h)}Z"/>`; }).join('')
          + X.map((x, i) => `<rect class="c" x="${x}" y="${f(at[i][s][0])}" width="${bar}" height="${f(at[i][s][1])}" rx="3"/>`).join('')
          + `<rect x="${X.at(-1) + bar}" y="${f(last[0])}" width="${right}" height="${f(last[1])}" fill="transparent"/><text style="font-size:${size}px" x="${X.at(-1) + bar + 14}" y="${f(last[0] + last[1] / 2 + size * .34)}">${name}</text></g>`; }).join('');
    [...svg.querySelectorAll('.sec')].forEach((g, i) => { g.addEventListener('pointerenter', () => pick(i)); g.addEventListener('click', () => pick(i)); g.addEventListener('focus', () => pick(i)); });
    pick(picked);
  }
  flow(); addEventListener('resize', flow);

  $('kinds').innerHTML = [['Words', 9], ['Ideas', 6], ['Numbers', 6], ['Background', 5], ['Its role in the argument', 4]].map(([t, n]) => `<dt>${t}</dt><dd>${'<span></span>'.repeat(n)}<em>${n}</em></dd>`).join('');

  window.CASE = { home: '../index.html#texttune', top: .36, camera };
}
