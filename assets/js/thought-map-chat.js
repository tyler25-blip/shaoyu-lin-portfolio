/* The chat you can try on the Thought Map page: a shortened recording of the real product.
   Left: chats and people. Middle: messages. Right: the map, which gets a card each time you say yes. */
{
  const $ = i => document.getElementById(i), IMG = '../assets/images/projects/thought-map/', app = $('app');
  const CARDS = {
    boss: ['e', 'What happened', 'Boss messaged: “can you come talk tomorrow at 10.” No details.'],
    next: ['t', 'Thought', 'Next one is me.'],
    mate: ['e', 'What happened', 'Teammate got laid off in March'],
    view: ['v', 'Another view', 'I know he wants to talk at 10. The rest is just a guess.']
  };
  // who: ai or you · card: waits for yes · meet: waits for the invitation · you: waits for send
  const STORY = [
    { ai: 'Is something on your mind lately? Start wherever you like.' },
    { you: 'My boss messaged me this afternoon. He just said “can you come talk tomorrow at 10.” That’s it, no details.' },
    { ai: 'That’s a lot of blank space to sit with overnight. When you read that message, what was the first thing that went through your mind?' },
    { you: 'The first thing was “next one is me.”' },
    { ai: 'Want to put your boss’s message on the map as where this started?', card: 'boss' },
    { ai: 'Okay, your boss’s message is on the map now. I’m still curious about “next one.” Did something happen to someone else at work recently?' },
    { you: 'Um, yeah. My teammate got laid off in March.' },
    { ai: 'Want to put “next one is me” on the map, connected to your boss’s message?', card: 'next' },
    { ai: 'Your teammate getting laid off in March seems to be what gave “next one” its meaning. Want to put that on the map too?', card: 'mate' },
    { ai: 'Okay, your teammate’s layoff is on the map now too.' },
    { you: 'Hey, is there anyone who could help me look at this from a different angle?' },
    { ai: 'I’d suggest Seneca. Seneca is good at separating what you actually know from what you’re bracing for.', meet: true },
    { you: 'What do you think about that thought?', about: 'Next one is me.' },
    { ai: 'What you actually know is one line, “can you come talk tomorrow at 10,” and “next one is me” is your mind filling in the rest. What feels like something you actually know, and what’s a guess?' },
    { you: 'I know he wants to talk at 10. The rest is just a guess.' },
    { ai: 'That’s a real shift. Want to put that on your map?', card: 'view' },
    { ai: 'Nice. You split it into what you actually know and what’s just a guess. You can head back to the map to keep going.', end: true }
  ], MEET = STORY.findIndex(s => s.meet), START = 5;
  let at, said, map, view, friend, typing, no, timer = 0;

  function reset() { clearTimeout(timer); at = START; said = STORY.slice(0, START).map((s, i) => i); map = []; view = 'main'; friend = false; typing = false; no = false; draw(true); }
  const room = i => i > MEET ? 'seneca' : 'main', now = () => STORY[at - 1], open = () => { const s = now(); return s.card && !map.includes(s.card) ? 'card' : s.meet && !friend ? 'meet' : s.end ? 'end' : STORY[at].you ? 'send' : 'wait'; };
  function on() { said.push(at++); no = false; if (now().you) { typing = true; draw(); timer = setTimeout(() => { typing = false; on(); }, 850); return; } draw(); }
  function later() { typing = true; draw(); timer = setTimeout(() => { typing = false; on(); }, 850); }

  const card = (k, extra = '') => { const [c, tag, text] = CARDS[k]; return `<div class="cd ${c}"><i>${tag}</i>${text}${extra}</div>`; };
  function bubble(i) {
    const s = STORY[i]; if (s.you) return `${s.about ? `<p class="re">About this card: “${s.about}”</p>` : ''}<p class="you">${s.you}</p>`;
    let h = `<p>${s.ai}</p>`;
    if (s.card) h += card(s.card, map.includes(s.card) ? '<small>On the map</small>' : no ? '<small>Okay, it stays off the map.</small><span><button class="yes" data-do="yes" type="button">Add it after all</button></span>' : '<span><button data-do="no" type="button">Not really</button><button class="yes" data-do="yes" type="button">Yes</button></span>');
    if (s.meet) h += `<button class="meet" data-do="meet" type="button"><img src="${IMG}face-seneca.svg" alt=""><span><b>Meet Seneca</b>Stoicism</span></button>`;
    return h;
  }
  function draw(first) {
    const wait = open(), chat = view === 'main' || view === 'seneca', next = STORY[at], here = next && room(at) === view, send = !typing && wait === 'send' && here;
    $('rail').innerHTML = `<button type="button" data-do="main" aria-label="Chat with the AI" aria-pressed="${view === 'main'}"><img src="${IMG}icon-chat.svg" alt=""></button>`
      + (friend ? `<button type="button" class="${view === 'invite' ? 'hop' : ''}" data-do="seneca" aria-label="Chat with Seneca" aria-pressed="${view === 'seneca'}"><img src="${IMG}face-seneca.svg" alt=""></button>` : '')
      + `<button type="button" class="inv" data-do="meet" aria-label="Invite" aria-pressed="${view === 'invite'}" ${at > MEET ? '' : 'disabled'}><img src="${IMG}icon-invite.svg" alt=""></button>`;
    $('talk').innerHTML = chat ? `<h3>${view === 'main' ? 'Thought Map' : 'Seneca'}</h3><div class="log" id="log" role="log">${said.filter(i => room(i) === view).map(bubble).join('')}${typing && room(at) === view ? '<p class="dots" aria-label="Writing"><b></b><b></b><b></b></p>' : ''}${wait === 'end' ? '<button class="again" data-do="again" type="button">Start over</button>' : ''}</div>
      <div class="box"><span>${send ? next.you : ''}</span><button type="button" data-do="send" aria-label="Send" ${send ? '' : 'disabled'}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V6M6 11.5L12 5.5L18 11.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>`
      : `<h3>Invite him to see it another way</h3><div class="who"><b>Seneca</b><img src="${IMG}voice-seneca.svg" alt=""><p>Stoicism</p><button class="yes" data-do="${friend ? 'seneca' : 'add'}" type="button">${friend ? 'Chat' : 'Add as a friend'}</button></div>`;
    const log = $('log'); if (log) log.scrollTop = log.scrollHeight;
    Object.keys(CARDS).forEach(k => $('c-' + k).classList.toggle('on', map.includes(k)));
    app.dataset.map = map.join(' '); $('empty').style.opacity = map.length ? 0 : 1; $('count').textContent = map.length ? `Map · ${map.length} card${map.length > 1 ? 's' : ''}` : 'Map · no cards yet';
    if (first) place();
  }
  function place() { // the map keeps its proportions and fills what it gets
    const box = $('land'), w = box.clientWidth, h = box.clientHeight; if (!w) return;
    const small = w < 480, W = small ? 380 : 540, H = 304, x = small ? [6, 206] : [30, 326], cw = small ? 168 : 184, mid = x[1] + cw / 2, s = Math.min(w / W, (h - 40) / H, 1.35);
    const put = (k, X, y, H) => $('c-' + k).style.cssText = `left:${X}px;top:${y}px;width:${cw}px;height:${H}px`;
    put('view', x[0], 8, 100); put('next', x[1], 27, 62); put('mate', x[0], 172, 120); put('boss', x[1], 172, 120);
    $('p-mate').setAttribute('d', `M${x[0] + cw} 232H${x[1] - 3}`); $('p-next').setAttribute('d', `M${mid} 172V92`); $('p-view').setAttribute('d', `M${x[1]} 58H${x[0] + cw + 3}`);
    $('so').setAttribute('x', mid + 9);
    $('land').querySelector('.w').style.transform = `translate(${(w - W * s) / 2}px,${40 + (h - 40 - H * s) / 2}px) scale(${s})`;
  }
  app.addEventListener('click', e => {
    const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; const d = b.dataset.do;
    if (d === 'yes') { map.push(now().card); later(); } else if (d === 'no') { no = true; draw(); }
    else if (d === 'send') on(); else if (d === 'again') reset();
    else { if (d === 'add') friend = true; view = d === 'add' ? 'invite' : d === 'meet' ? 'invite' : d; draw(); }
    const to = app.querySelector('#talk .yes,#talk .meet,.box button:not([disabled])'); if (e.detail === 0 && to) to.focus({ preventScroll: true }); // keyboard users stay in the conversation
  });
  $('land').insertAdjacentHTML('beforeend', `<div class="w"><svg width="1" height="1" aria-hidden="true"><defs><marker id="tip" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M1 1.5L8.5 5L1 8.5" fill="none" stroke="#2f67d8" stroke-width="1.6"/></marker></defs><path id="p-mate"/><path id="p-next"/><path id="p-view"/><text id="so" y="137">so I think</text></svg>${Object.entries(CARDS).map(([k, [c, tag, text]]) => `<div class="cd ${c}" id="c-${k}"><i>${tag}${k === 'view' ? ' · with Seneca' : ''}</i>${text}</div>`).join('')}</div>`);
  new ResizeObserver(place).observe($('land')); reset();
}
