import { RULES, createDeck, shuffle, getMatches } from './engine.mjs';
import { cardMarkup } from './cards.mjs';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const SUITS = { spades:'♠', hearts:'♥', clubs:'♣', diamonds:'♦' };
const DECKS = [
  { id:'sovereign', name:'Sovereign', description:'Classic courts. Timeless character.' },
  { id:'noir', name:'Noir', description:'After-dark elegance. A bolder hand.' },
  { id:'atelier', name:'Atelier', description:'Clean lines. An eye for the essential.' },
];
const PRESETS = { leisure:1800, club:1100, expert:650 };
const EXAMPLES = { doubles:['8','8'], sandwich:['5','?','5'], 'top-bottom':['A','…','A'], sum10:['3','7'], marriage:['Q','K'], divorce:['K','?','Q'] };
const ICONS = { doubles:'Ⅱ', sandwich:'≡', 'top-bottom':'↕', sum10:'＋', marriage:'♔', divorce:'♕' };
const defaults = { speed:1800, deck:'sovereign', sound:false, rules:RULES.map(r=>r.id) };
let saved;
try { saved = JSON.parse(localStorage.getItem('slap-club-preferences') || '{}'); } catch { saved = {}; }
if (!saved || typeof saved !== 'object') saved = {};
const validRules = Array.isArray(saved.rules) ? [...new Set(saved.rules.filter(id=>RULES.some(r=>r.id===id)))] : defaults.rules;
const prefs = {
  speed:Number.isFinite(saved.speed) ? Math.min(3000,Math.max(400,Math.round(saved.speed/50)*50)) : defaults.speed,
  deck:DECKS.some(d=>d.id===saved.deck) ? saved.deck : defaults.deck,
  sound:saved.sound === true,
  rules:validRules.length ? validRules : defaults.rules,
};
let status = 'idle';
let deck = [], pile = [], visiblePile = [];
let index = 0, matches = [], attempted = false;
let hits = 0, misses = 0, falseSlaps = 0, streak = 0, bestStreak = 0;
let reactions = [], byRule = {};
let timer = null, dueAt = 0, dealtAt = 0, pausedAt = 0, remaining = 0;
let audioContext;

function persist() { try { localStorage.setItem('slap-club-preferences', JSON.stringify(prefs)); } catch { /* Practice works without storage. */ } }
function sound(kind) {
  if (!prefs.sound) return;
  try {
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audioContext.state === 'suspended') audioContext.resume();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const time = audioContext.currentTime;
    oscillator.type = kind === 'wrong' ? 'triangle' : 'sine';
    oscillator.frequency.setValueAtTime(kind === 'correct' ? 620 : kind === 'wrong' ? 160 : 300, time);
    oscillator.frequency.exponentialRampToValueAtTime(kind === 'correct' ? 960 : 90, time + .09);
    gain.gain.setValueAtTime(kind === 'flip' ? .018 : .06, time);
    gain.gain.exponentialRampToValueAtTime(.001, time + .12);
    oscillator.connect(gain); gain.connect(audioContext.destination);
    oscillator.start(time); oscillator.stop(time+.13);
  } catch { /* Audio is optional. */ }
}
function renderSettings() {
  const focusedRule = document.activeElement?.matches('#rule-options input') ? document.activeElement.value : null;
  $('#speed').value = prefs.speed;
  const preset = Object.entries(PRESETS).find(([,speed])=>speed===prefs.speed)?.[0];
  $$('#difficulty-options button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.difficulty===preset)));
  $('#difficulty-caption').textContent = ({leisure:'Find your rhythm',club:'Stay sharp',expert:'Trust your instinct'})[preset] || 'Your own pace';
  $('#speed-output').innerHTML = `${(prefs.speed/1000).toFixed(2).replace(/0$/,'')}<span>s / card</span>`;
  const position = ((prefs.speed-400)/2600)*100;
  $('#speed').style.background = `linear-gradient(to right,#363635 ${position}%,#dededb ${position}%)`;
  $('#rule-options').innerHTML = RULES.map(rule=>`<label class="rule-toggle"><input type="checkbox" value="${rule.id}" ${prefs.rules.includes(rule.id)?'checked':''}><span>${rule.name}</span></label>`).join('');
  $('#toggle-rules').textContent = prefs.rules.length === RULES.length ? 'Doubles only' : 'Select all';
  $('#rule-strip-items').innerHTML = RULES.map(rule=>`<span class="strip-rule ${prefs.rules.includes(rule.id)?'':'disabled'}"><span aria-hidden="true">${ICONS[rule.id]}</span>${rule.name}</span>`).join('');
  renderDecks();
  if (focusedRule) $(`#rule-options input[value="${focusedRule}"]`)?.focus({preventScroll:true});
}
function renderDecks() {
  const focusedDeck = document.activeElement?.closest('[data-deck]');
  const focusedContainer = focusedDeck?.closest('#collection-grid') ? '#collection-grid' : '#deck-options';
  const focusedId = focusedDeck?.dataset.deck;
  $('#deck-options').innerHTML = DECKS.map(d=>`<button class="deck-option" data-deck="${d.id}" aria-label="Use ${d.name} deck" aria-pressed="${prefs.deck===d.id}"><div class="deck-preview">${cardMarkup({rank:'K',suit:'spades'},d.id,{back:true,miniature:true})}</div><span>${d.name}</span></button>`).join('');
  $('#collection-grid').innerHTML = DECKS.map(d=>`<article class="collection-item"><div class="collection-cards"><div>${cardMarkup({rank:'K',suit:'spades'},d.id,{back:true})}</div><div>${cardMarkup({rank:'K',suit:'spades'},d.id)}</div></div><h3>${d.name}</h3><p>${d.description}</p><button data-deck="${d.id}" aria-pressed="${prefs.deck===d.id}">${prefs.deck===d.id?'Selected':'Choose deck'}</button></article>`).join('');
  if (focusedId) $(`${focusedContainer} [data-deck="${focusedId}"]`)?.focus({preventScroll:true});
}
function renderCards(animate=false) {
  $('#stock-card').innerHTML = cardMarkup({rank:'A',suit:'spades'},prefs.deck,{back:true,miniature:true});
  const show = visiblePile.length ? visiblePile : [{rank:'Q',suit:'clubs'},{rank:'J',suit:'diamonds'},{rank:'K',suit:'spades'}];
  $('#pile-front').innerHTML = cardMarkup(show.at(-1),prefs.deck);
  $('#pile-middle').innerHTML = cardMarkup(show.at(-2)||show.at(-1),prefs.deck,{back:!show.at(-2)});
  $('#pile-back').innerHTML = cardMarkup(show.at(-3)||show.at(-1),prefs.deck,{back:!show.at(-3)});
  $('#pile-middle').style.visibility = status==='idle'||visiblePile.length>1 ? 'visible' : 'hidden';
  $('#pile-back').style.visibility = status==='idle'||visiblePile.length>2 ? 'visible' : 'hidden';
  if (animate) animateCard('dealing');
  const bottom = pile[0];
  $('#bottom-card').classList.toggle('has-card',Boolean(bottom));
  $('#bottom-card').innerHTML = bottom ? `<span>${bottom.rank}</span><small>${SUITS[bottom.suit]}</small>` : '<span>—</span>';
  $('#bottom-card').setAttribute('aria-label',bottom ? `Bottom card: ${bottom.rank} of ${bottom.suit}` : 'The pile is empty');
  $('#pile-count').textContent = pile.length ? `${pile.length} in pile` : 'Pile is empty';
  $('#card-count').textContent = String(index).padStart(2,'0');
  $('#stock-count').textContent = `${52-index} cards`;
}
function animateCard(name) {
  const card = $('#pile-front');
  card.classList.remove('dealing','slap-correct','slap-wrong');
  void card.offsetWidth;
  card.classList.add(name);
}
function renderStats() {
  const total = hits + misses + falseSlaps;
  $('#stat-accuracy').innerHTML = `${total ? Math.round(hits/total*100) : '—'}<small>%</small>`;
  $('#stat-reaction').innerHTML = `${reactions.length ? Math.round(reactions.reduce((a,b)=>a+b,0)/reactions.length) : '—'}<small>ms</small>`;
  $('#stat-streak').innerHTML = `${bestStreak}<small>slaps</small>`;
  $('#accuracy-detail').textContent = total ? `${hits} correct · ${misses} missed · ${falseSlaps} false` : 'Make every slap count';
  $('#streak-detail').textContent = streak ? `${streak} in your current streak` : 'One good instinct at a time';
}
function feedback(title, description) { $('#feedback').textContent=title; $('#table-instruction').textContent=description; }
function renderStatus() {
  const active = status === 'running' || status === 'paused';
  $('#session-settings').disabled = active;
  $('#settings-hint').textContent = active ? 'Finish or reset to change your table.' : 'Six patterns. One sharp instinct.';
  $('#table-status').textContent = ({idle:'TABLE READY',running:'SESSION IN PLAY',paused:'SESSION PAUSED',finished:'SESSION COMPLETE'})[status];
  $('#status-dot').classList.toggle('running',status==='running');
  $('#pause-button').disabled = !active;
  $('#pause-button').setAttribute('aria-label',status==='paused'?'Resume session':'Pause session');
  $('#pause-button').title = status==='paused'?'Resume session (P)':'Pause session (P)';
  $('#main-action-label').textContent = ({idle:'Begin session',running:'SLAP THE PILE',paused:'Resume session',finished:'Another round'})[status];
  $('#main-action').classList.toggle('active',status==='running');
  $('#pause-overlay').hidden = status!=='paused';
}
function stopClock() { clearTimeout(timer); timer=null; }
function progress(duration, continuing=false) {
  const bar = $('#flip-progress-bar');
  bar.style.transition = 'none';
  bar.style.width = `${continuing ? (1-duration/prefs.speed)*100 : 0}%`;
  void bar.offsetWidth;
  bar.style.transition = `width ${duration}ms linear`;
  bar.style.width = '100%';
}
function schedule(delay=prefs.speed, continuing=false) {
  stopClock(); dueAt=performance.now()+delay;
  progress(delay,continuing);
  timer=setTimeout(flip,delay);
}
function resolveMiss() {
  if (matches.length && !attempted) {
    misses++; streak=0;
    matches.forEach(rule=>byRule[rule.id].misses++);
    feedback(`Missed: ${matches.map(r=>r.name).join(' + ')}.`, 'Reset your focus. The next opportunity is coming.');
  }
}
function flip() {
  if (status!=='running') return;
  resolveMiss();
  if(index===deck.length) { finish(); return; }
  const card=deck[index++];
  pile.push(card); visiblePile=[...pile];
  matches=getMatches(pile,prefs.rules); attempted=false; dealtAt=performance.now();
  renderCards(true); renderStats(); sound('flip');
  schedule();
}
function reset() {
  stopClock(); status='idle'; deck=[];pile=[];visiblePile=[];index=0;matches=[];attempted=false;
  hits=0;misses=0;falseSlaps=0;streak=0;bestStreak=0;reactions=[];
  byRule=Object.fromEntries(RULES.map(r=>[r.id,{hits:0,misses:0}]));
  $('#flip-progress-bar').style.transition='none';$('#flip-progress-bar').style.width='0';
  renderCards(); renderStats(); renderStatus();
  feedback('A little composure. A quicker hand.','Begin your session. Slap only when a pattern appears.');
}
function start() {
  reset(); deck=shuffle(createDeck()); status='running';
  renderStatus(); feedback('Eyes on the cards.','Tap SLAP THE PILE or press SPACE when you see a pattern.');
  // Initialize optional audio within the user's click/keypress gesture.
  sound('flip'); flip();
}
function slap() {
  if (status!=='running' || attempted || !index) return;
  // Resolve an expired card first if the browser delayed its timer callback.
  if (performance.now() >= dueAt) { stopClock(); flip(); return; }
  attempted=true;
  if(matches.length) {
    const reaction=Math.round(performance.now()-dealtAt);
    hits++;streak++;bestStreak=Math.max(streak,bestStreak);reactions.push(reaction);
    matches.forEach(rule=>byRule[rule.id].hits++);
    feedback(`${matches.map(r=>r.name).join(' + ')}. Well played.`,`${reaction} ms · ${streak>1?`${streak} in a row. `:''}Pile cleared. Stay ready.`);
    pile=[]; animateCard('slap-correct');sound('correct');
    $('#bottom-card').classList.remove('has-card');$('#bottom-card').innerHTML='<span>—</span>';
    $('#bottom-card').setAttribute('aria-label','The pile is empty');$('#pile-count').textContent='Pile cleared';
  } else {
    falseSlaps++;streak=0;
    feedback('A little too eager.','No enabled pattern on that card. Wait for the next flip.');
    animateCard('slap-wrong');sound('wrong');
  }
  renderStats();
}
function pause() {
  if(status!=='running') return;
  pausedAt=performance.now();remaining=Math.max(0,dueAt-pausedAt);stopClock();status='paused';
  const bar=$('#flip-progress-bar');bar.style.transition='none';bar.style.width=`${(1-remaining/prefs.speed)*100}%`;
  renderStatus();
}
function resume() {
  if(status!=='paused') return;
  dealtAt+=performance.now()-pausedAt; status='running';renderStatus();schedule(remaining,true);
}
function finish() {
  stopClock();status='finished';matches=[];renderStatus();renderStats();
  const total=hits+misses+falseSlaps, accuracy=total ? Math.round(hits/total*100) : null;
  $('#results-title').textContent = accuracy===null ? 'A quiet hand.' : accuracy>=80?'A fine hand.':accuracy>=50?'Your instinct is sharpening.':'Every hand is practice.';
  $('#results-copy').textContent = total ? 'The deck is done. Take a breath, review your hand, and come back sharper.' : 'No enabled patterns appeared in this shuffle. Try another round or enable more rules.';
  $('#results-score').innerHTML=`${accuracy ?? '—'}<small>% accuracy</small>`;
  $('#results-breakdown').innerHTML = `<div><strong>${hits}</strong><span>Correct slaps</span></div><div><strong>${misses}</strong><span>Missed patterns</span></div><div><strong>${falseSlaps}</strong><span>False slaps</span></div>`;
  feedback('A session well spent.',`${hits} correct · ${misses} missed · ${falseSlaps} false. Ready for another round?`);
  if (!$$('dialog[open]').length) $('#results-dialog').showModal();
}
function openDialog(name) { if(status==='running') pause(); $(`#${name}-dialog`).showModal(); }
function setDeck(id) { if(!DECKS.some(d=>d.id===id)) return; prefs.deck=id;persist();renderDecks();renderCards(); }
function renderSound() {
  $('#sound-button').innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4Z"/>${prefs.sound?'<path d="M16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/>':'<path d="m17 9 5 6m0-6-5 6"/>'}</svg>`;
  $('#sound-button').setAttribute('aria-pressed',String(prefs.sound));
  $('#sound-button').setAttribute('aria-label',prefs.sound?'Mute sound':'Enable sound');
  $('#sound-button').title=prefs.sound?'Mute sound':'Enable sound';
}
$('#rulebook-grid').innerHTML=RULES.map(rule=>`<article class="rulebook-entry"><h3>${rule.name}</h3><div class="example-cards" aria-label="Example: ${EXAMPLES[rule.id].join(', ')}">${EXAMPLES[rule.id].map(rank=>`<span class="example-card ${rank==='?'||rank==='…'?'wild':''}">${rank}</span>`).join('')}</div><p>${rule.description}</p></article>`).join('');
$('#difficulty-options').addEventListener('click',event=>{const button=event.target.closest('[data-difficulty]');if(!button)return;prefs.speed=PRESETS[button.dataset.difficulty];persist();renderSettings();});
$('#speed').addEventListener('input',event=>{prefs.speed=Number(event.target.value);persist();renderSettings();});
$('#rule-options').addEventListener('change',event=>{
  const input=event.target;
  if(input.checked) prefs.rules.push(input.value); else prefs.rules=prefs.rules.filter(id=>id!==input.value);
  if(!prefs.rules.length) { prefs.rules=[input.value];input.checked=true;$('#settings-hint').textContent='Keep at least one rule at your table.';return; }
  persist();renderSettings();
});
$('#toggle-rules').addEventListener('click',()=>{prefs.rules=prefs.rules.length===RULES.length?['doubles']:RULES.map(r=>r.id);persist();renderSettings();});
document.addEventListener('click',event=>{
  const deckButton=event.target.closest('[data-deck]');if(deckButton)setDeck(deckButton.dataset.deck);
  const openButton=event.target.closest('[data-open]');if(openButton)openDialog(openButton.dataset.open);
  const closeButton=event.target.closest('[data-close]');if(closeButton)closeButton.closest('dialog').close();
});
$$('dialog').forEach(dialog=>dialog.addEventListener('click',event=>{if(event.target===dialog){const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();}}));
$('#main-action').addEventListener('click',()=>{if(status==='running')slap();else if(status==='paused')resume();else start();});
$('#pause-button').addEventListener('click',()=>status==='paused'?resume():pause());
$('#resume-button').addEventListener('click',resume);
$('#reset-button').addEventListener('click',reset);
$('#sound-button').addEventListener('click',()=>{prefs.sound=!prefs.sound;persist();renderSound();if(prefs.sound)sound('correct');});
$('#play-again').addEventListener('click',()=>{$('#results-dialog').close();start();});
document.addEventListener('keydown',event=>{
  if(event.repeat||event.altKey||event.ctrlKey||event.metaKey||$$('dialog[open]').length) return;
  if(event.target.matches('input,select,textarea,[contenteditable=true]')) return;
  if(event.code==='Space') {
    if(event.target.closest('button,a') && event.target!==$('#main-action')) return;
    event.preventDefault();if(status==='running')slap();else if(status==='paused')resume();else start();
  }
  if(event.code==='KeyP') {event.preventDefault();if(status==='running')pause();else if(status==='paused')resume();}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
renderSettings();renderSound();reset();
