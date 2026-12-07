const SUITS = { spades: '♠', hearts: '♥', clubs: '♣', diamonds: '♦' };
const RANK_NAMES = { A: 'Ace', J: 'Jack', Q: 'Queen', K: 'King' };
const DECKS = new Set(['sovereign', 'noir', 'atelier']);
const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

const pipPositions = {
  2: [[90, 74], [90, 186]],
  3: [[90, 72], [90, 130], [90, 188]],
  4: [[60, 73], [120, 73], [60, 187], [120, 187]],
  5: [[60, 73], [120, 73], [90, 130], [60, 187], [120, 187]],
  6: [[60, 73], [120, 73], [60, 130], [120, 130], [60, 187], [120, 187]],
  7: [[60, 73], [120, 73], [90, 101], [60, 130], [120, 130], [60, 187], [120, 187]],
  8: [[60, 73], [120, 73], [90, 101], [60, 130], [120, 130], [90, 159], [60, 187], [120, 187]],
  9: [[60, 70], [120, 70], [60, 110], [120, 110], [90, 130], [60, 150], [120, 150], [60, 190], [120, 190]],
  10: [[60, 70], [120, 70], [90, 90], [60, 110], [120, 110], [60, 150], [120, 150], [90, 170], [60, 190], [120, 190]],
};

function crown(rank) {
  if (rank === 'Q') return '<path d="M32 22 29 9 39 15 50 3 61 15 71 9 68 22Z" fill="currentColor"/><circle cx="50" cy="3" r="2.5"/><path d="M33 25H67" stroke="currentColor" stroke-width="3"/>';
  if (rank === 'J') return '<path d="M30 22Q26 5 47 7Q65 5 69 20L62 23 34 25Z" fill="currentColor"/><path d="M60 14Q68 -2 80 2Q78 15 63 17" fill="none" stroke="currentColor" stroke-width="1.5"/>';
  return '<path d="M31 22 27 8 38 14 43 5 50 13 57 5 62 14 73 8 69 22Z" fill="currentColor"/><path d="M32 25H68M50 5V-1M47 2H53" stroke="currentColor" stroke-width="2"/>';
}

function court(rank, suit) {
  const face = rank === 'Q'
    ? '<path d="M35 29Q23 42 31 63L42 54M65 29Q77 42 69 63L58 54" fill="currentColor"/><path d="M36 29Q35 51 50 57Q65 51 64 29Z" class="card-paper" stroke="currentColor" stroke-width="1.4"/><path d="M41 38H45M55 38H59M50 38 48 45 52 45M46 50Q50 53 54 50" fill="none" stroke="currentColor" stroke-width="1.2"/>'
    : '<path d="M35 28H65V44L59 56 50 61 41 56 35 44Z" class="card-paper" stroke="currentColor" stroke-width="1.5"/><path d="M34 29V43L39 39V28M66 29V43L61 39V28" fill="currentColor"/><path d="M40 36H45M55 36H60M50 37 48 44 52 44M43 49Q50 46 57 49" fill="none" stroke="currentColor" stroke-width="1.4"/>' + (rank === 'K' ? '<path d="M39 47 43 52 50 50 57 52 61 47V55L50 64 39 55Z" fill="currentColor"/><path d="M46 54 50 56 54 54" fill="none" class="card-paper-stroke" stroke-width="1"/>' : '<path d="M43 52Q50 56 57 52" fill="none" stroke="currentColor"/>');
  const prop = rank === 'Q'
    ? '<path d="M19 75V35M19 40 12 33M19 48 26 40" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="19" cy="30" r="5" fill="currentColor"/><circle cx="19" cy="30" r="2" class="card-paper"/>'
    : '<path d="M17 69V11L20 5 23 11V69M12 46H28" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M14 70H26V78H14Z" fill="currentColor"/>';
  const portrait = `${prop}${crown(rank)}${face}<path d="M40 57 50 66 60 57 76 65 87 83H13L24 65Z" fill="currentColor"/><path d="M38 61 50 73 62 61M33 64 47 82M67 64 53 82M24 71 32 78M76 71 68 78" fill="none" class="card-paper-stroke" stroke-width="1.3"/><path d="M30 65 22 82M70 65 78 82" fill="none" class="card-paper-stroke" stroke-width="3"/><text x="50" y="81" text-anchor="middle" class="card-paper" font-size="10">${suit}</text>`;
  return `<g transform="translate(44 48) scale(.92)"><rect x="1" y="0" width="98" height="176" rx="1" fill="none" stroke="currentColor" stroke-width=".65"/><path d="M5 87H95M5 91H95" stroke="currentColor" stroke-width=".65"/><g transform="translate(0 4)">${portrait}</g><g transform="translate(100 172) rotate(180)">${portrait}</g></g>`;
}

function back(deck, miniature) {
  let hatching = '';
  if (!miniature) {
    for (let i = -180; i < 300; i += 14) {
      hatching += `<path d="M${Math.max(18, i)} ${i < 18 ? 18 + (18 - i) : 18}L${Math.min(162, i + 224)} ${i + 224 > 162 ? 242 - (i + 224 - 162) : 242}"/>`;
    }
  }
  return `<rect x="9" y="9" width="162" height="242" rx="5" fill="none" stroke="currentColor" stroke-width="1"/><rect x="15" y="15" width="150" height="230" rx="2" fill="none" stroke="currentColor" stroke-width=".5"/><g opacity=".15" fill="none" stroke="currentColor" stroke-width=".6">${hatching}</g><path d="M90 32 147 130 90 228 33 130Z" class="card-paper" stroke="currentColor" stroke-width="1"/><path d="M90 42 140 130 90 218 40 130Z" fill="none" stroke="currentColor" stroke-width=".6"/><path d="M90 70 117 116 90 163 63 116Z" fill="none" stroke="currentColor" stroke-width=".6"/><text x="90" y="139" text-anchor="middle" font-family="Georgia,serif" font-size="56" fill="currentColor">♠</text><path d="M75 156H105M81 161H99" stroke="currentColor" stroke-width=".7"/><text x="90" y="185" text-anchor="middle" font-family="Arial,sans-serif" font-size="6" letter-spacing="2" fill="currentColor">SLAP CLUB</text><g fill="none" stroke="currentColor" stroke-width="1"><path d="M24 46V25H45M135 25H156V46M24 214V235H45M135 235H156V214"/></g>`;
}

/** Render a self-contained, accessible face or back. The parent controls dimensions. */
export function cardMarkup(card = { rank: 'A', suit: 'spades' }, deck = 'sovereign', options = {}) {
  if (!DECKS.has(deck)) deck = 'sovereign';
  const rank = String(card.rank || 'A');
  const suitName = Object.hasOwn(SUITS, card.suit) ? card.suit : 'spades';
  const suit = SUITS[suitName];
  const miniature = Boolean(options.miniature);
  const label = options.back ? 'Face down card' : `${RANK_NAMES[rank] || rank} of ${suitName}`;
  let art;
  if (options.back) art = back(deck, miniature);
  else {
    const corners = `<g fill="currentColor" text-anchor="middle"><text x="23" y="33" font-family="Georgia,serif" font-size="24">${escape(rank)}</text><text x="23" y="52" font-family="Georgia,serif" font-size="19">${suit}</text></g>`;
    const border = deck === 'noir'
      ? '<path d="M42 13H138L167 42V218L138 247H42L13 218V42Z" fill="none" stroke="currentColor" opacity=".35" stroke-width=".7"/>'
      : deck === 'atelier' ? '<path d="M52 18H128M18 65V195M162 65V195M52 242H128" fill="none" stroke="currentColor" opacity=".22" stroke-width=".75"/>' : '';
    let center;
    if (rank === 'A') center = `<text x="90" y="153" text-anchor="middle" font-family="Georgia,serif" font-size="${deck === 'atelier' ? 98 : 86}" ${deck === 'atelier' ? 'fill="none" stroke="currentColor" stroke-width="1.2"' : 'fill="currentColor"'}>${suit}</text><text x="90" y="183" text-anchor="middle" font-family="Arial,sans-serif" font-size="5.5" letter-spacing="2.3" fill="currentColor">${deck === 'noir' ? 'NOIR EDITION' : deck === 'atelier' ? 'L’ATELIER' : 'THE SOVEREIGN'}</text>`;
    else if (['K', 'Q', 'J'].includes(rank)) center = court(rank, suit);
    else center = (pipPositions[rank] || [[90, 130]]).map(([x, y]) => `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-family="Georgia,serif" font-size="${Number(rank) > 8 ? 27 : 31}" ${deck === 'atelier' ? 'fill="none" stroke="currentColor" stroke-width=".8"' : 'fill="currentColor"'}${y > 130 ? ` transform="rotate(180 ${x} ${y})"` : ''}>${suit}</text>`).join('');
    art = `${border}${corners}<g transform="translate(180 260) rotate(180)">${corners}</g>${center}`;
  }
  return `<div class="playing-card deck-${deck}${options.back ? ' is-back' : ''}${miniature ? ' is-miniature' : ''}" role="img" aria-label="${escape(label)}"><svg viewBox="0 0 180 260" aria-hidden="true" focusable="false">${art}</svg></div>`;
}
