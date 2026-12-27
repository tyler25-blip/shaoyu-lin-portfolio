/* Lightfull: the opening leans in once and keeps the hand in view. Below it the periodic table wall works: an origin lights its elements. */
{
  const $ = i => document.getElementById(i);
  const ROWS = ['H,,,,,,,,,,,,,,,,,He', 'Li,Be,,,,,,,,,,,B,C,N,O,F,Ne', 'Na,Mg,,,,,,,,,,,Al,Si,P,S,Cl,Ar', 'K,Ca,Sc,Ti,V,Cr,Mn,Fe,Co,Ni,Cu,Zn,Ga,Ge,As,Se,Br,Kr', 'Rb,Sr,Y,Zr,Nb,Mo,Tc,Ru,Rh,Pd,Ag,Cd,In,Sn,Sb,Te,I,Xe', 'Cs,Ba,*,Hf,Ta,W,Re,Os,Ir,Pt,Au,Hg,Tl,Pb,Bi,Po,At,Rn', 'Fr,Ra,*,Rf,Db,Sg,Bh,Hs,Mt,Ds,Rg,Cn,Nh,Fl,Mc,Lv,Ts,Og', ',,La,Ce,Pr,Nd,Pm,Sm,Eu,Gd,Tb,Dy,Ho,Er,Tm,Yb,Lu,', ',,Ac,Th,Pa,U,Np,Pu,Am,Cm,Bk,Cf,Es,Fm,Md,No,Lr,'].map(r => r.split(','));
  const HUE = [2, 24, 48, 50, 52, 54, 56, 58, 58, 60, 62, 64, 105, 165, 190, 205, 228, 262];
  const FROM = [ // the main origin of each element; body is the short list our bodies are mostly made of
    ['The early universe', 'H He', 'Hydrogen and helium, from the first minutes after the Big Bang.', '<ellipse cx="28" cy="22" rx="25" ry="9"/><ellipse cx="28" cy="22" rx="13" ry="4.5"/><circle cx="28" cy="22" r="2.5" fill="currentColor"/>'],
    ['Fusion in stars', 'C N Sr Y Zr Nb Mo Sn Ba La Ce Pr Nd Hg Tl Pb', 'Carbon, nitrogen and some heavy ones, made slowly inside stars like ours.', '<circle cx="28" cy="22" r="6"/><ellipse cx="28" cy="22" rx="24" ry="9"/><ellipse cx="28" cy="22" rx="24" ry="9" transform="rotate(60 28 22)"/><ellipse cx="28" cy="22" rx="24" ry="9" transform="rotate(-60 28 22)"/>'],
    ['Supernovae', 'O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb', 'Oxygen, iron and most of what the ground is made of, from exploding stars.', '<circle cx="28" cy="22" r="8"/><path d="M28 3V9M28 35V41M9 22H15M41 22H47M14 8L19 13M37 31L42 36M42 8L37 13M19 31L14 36"/>'],
    ['Merging neutron stars', 'Ru Rh Ag Te I Xe Cs Eu Gd Tb Dy Ho Er Tm Lu Re Os Ir Pt Au Bi Th U Pu', 'Gold, platinum and uranium, from two dead stars falling into each other.', '<circle cx="19" cy="22" r="7"/><circle cx="37" cy="22" r="7"/><path d="M4 26C10 40 44 42 52 20M52 18C46 4 12 2 4 24"/>'],
    ['The human body', 'O C H N Ca P K S Na Cl Mg', 'You. Eleven elements make up almost all of a person.', '<circle cx="28" cy="9" r="6"/><path d="M28 16V29M15 21H41M28 29L20 41M28 29L36 41"/>']
  ];
  const pt = $('pt'), cells = new Map();
  ROWS.forEach((r, y) => r.forEach((s, x) => { if (!s) return; const e = document.createElement('i'); e.style.cssText = `grid-area:${y + (y > 6 ? 2 : 1)}/${x + 1};--h:${y > 6 ? (y === 7 ? 312 : 338) : HUE[x]};--w:${x * 14}ms`; e.textContent = s === '*' ? '' : s; pt.append(e); cells.set(s === '*' ? 'gap' + y : s, e); }));
  pt.style.gridTemplateRows = 'repeat(7,auto) clamp(5px,1vw,14px) repeat(2,auto)';
  $('origins').innerHTML = FROM.map(([n, , , art], i) => `<button type="button" data-i="${i}"><svg viewBox="0 0 56 44" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">${art}</svg>${n}</button>`).join('');
  function light(i) { const set = new Set(FROM[i][1].split(' ')); cells.forEach((e, s) => e.classList.toggle('lit', set.has(s))); pt.classList.add('on'); [...$('origins').children].forEach((b, j) => b.setAttribute('aria-pressed', j === i)); $('say').textContent = FROM[i][2]; }
  $('origins').addEventListener('click', e => { const b = e.target.closest('button'); if (b) light(+b.dataset.i); });
  light(1);
  window.CASE = { home: '../index.html#lightfull', top: .36, camera: photoCamera($('photo'), [[.37, .5, .7], [.41, .47, .61], [.41, .47, .61], [.41, .47, .61]], [[.5, .5, 1], [.46, .47, .84], [.46, .47, .84], [.46, .47, .84]]) };
}
