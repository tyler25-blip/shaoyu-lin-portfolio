/* Hikari: the opening moves over the app screens. Below it, one round of 4-7-8 breathing with kāri, and the colour that darkens with stress. */
{
  const $ = i => document.getElementById(i), lerp = (a, b, t) => a + (b - a) * t, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const face = (mouth, eyes = 'closed') => `<svg viewBox="0 0 120 80" aria-hidden="true"><g fill="none" stroke="#1b1630" stroke-width="4" stroke-linecap="round">${eyes === 'closed' ? '<path d="M18 30Q28 38 38 30M82 30Q92 38 102 30"/>' : '<circle cx="28" cy="30" r="4.5" fill="#1b1630" stroke="none"/><circle cx="92" cy="30" r="4.5" fill="#1b1630" stroke="none"/>'}${mouth}</g></svg>`;
  const SMILE = '<path d="M50 50Q60 60 70 50"/>', OPEN = '<ellipse cx="60" cy="54" rx="7" ry="8" fill="#1b1630"/>', LINE = '<path d="M53 54H67"/>';
  const orb = $('orb'), cue = $('cue'), go = $('go'), PHASE = [['Breathe in', 4, 1.42, '#b9a8dc', OPEN], ['Hold', 7, 1.42, '#8b74b8', LINE], ['Breathe out', 8, .82, '#9db0d6', OPEN]];
  let timer = 0;
  const rest = (text, label) => { clearTimeout(timer); timer = 0; orb.style.transitionDuration = '1s'; orb.style.transform = ''; orb.style.background = ''; orb.innerHTML = face(SMILE, 'open'); cue.textContent = text; go.textContent = label; };
  function phase(i) { if (i > 2) return rest('Nice. How was that?', 'Once more'); const [text, secs, size, colour, mouth] = PHASE[i]; orb.style.transitionDuration = secs + 's'; if (!still) orb.style.transform = `scale(${size})`; orb.style.background = colour; orb.innerHTML = face(mouth); count(i, secs, text); }
  function count(i, left, text) { if (!left) return phase(i + 1); cue.textContent = `${text}… ${left}`; timer = setTimeout(() => count(i, left - 1, text), 1000); }
  go.addEventListener('click', () => { if (timer) return rest('Ready when you are.', 'Start'); go.textContent = 'Stop'; phase(0); });
  rest('Ready when you are.', 'Start');

  const STOPS = [[[222, 230, 240], [206, 196, 232]], [[178, 196, 222], [169, 150, 203]], [[104, 134, 182], [124, 98, 172]], [[44, 66, 112], [82, 56, 132]]], mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t)))})`;
  function mood() {
    const v = +$('phase').value - 1, i = Math.min(2, Math.floor(v)), t = v - i, [a, b] = [STOPS[i], STOPS[i + 1]], m = $('mood'), k = v / 3;
    m.style.background = mix(a[0], b[0], t); m.style.color = v > 1.6 ? '#fff' : ''; $('phase').style.accentColor = v > 1.6 ? '#ffd27a' : '';
    $('face').style.background = `linear-gradient(200deg,${mix(a[1], b[1], t)} 55%,${mix([238, 240, 250], [150, 140, 190], k)})`;
    $('face').innerHTML = face(`<path d="M48 ${lerp(50, 58, k)}Q60 ${lerp(66, 47, k)} 72 ${lerp(50, 58, k)}"/>`, 'open');
  }
  $('phase').addEventListener('input', mood); mood();
  window.CASE = { home: '../index.html#hikari', top: .36, camera: photoCamera($('photo'), [[.52, .42, .96], [.3, .42, .5], [.82, .3, .46], [.76, .68, .5]], [[.5, .4, 1], [.3, .4, .56], [.8, .26, .5], [.76, .68, .52]]) };
}
