/**
 * The Slap Club's explicit house rules for a solo recognition trainer.
 * Card-maker references: bicyclecards.com/how-to-play/egyptian-rat-screw/
 * and copagusa.com/blogs/card-games/two-person-card-games-that-dont-suck.
 * House variations: sum10 requires adjacent cards; sandwich accepts any middle
 * card; divorce means K and Q separated by exactly one card, in either order.
 * Piles are chronological: the bottom card is first and the latest card last.
 */
export const RULES = Object.freeze([
  Object.freeze({ id: 'doubles', name: 'Doubles', description: 'Two consecutive cards of the same rank. Suits do not matter.', example: '7 · 7' }),
  Object.freeze({ id: 'sandwich', name: 'Sandwich', description: 'Two cards of the same rank with exactly one card between them. The middle card can be any rank.', example: '8 · 3 · 8' }),
  Object.freeze({ id: 'top-bottom', name: 'Top & bottom', description: 'The newest card matches the rank of the first card in the current pile. At least two cards are required.', example: '6 · … · 6' }),
  Object.freeze({ id: 'sum10', name: 'Sum of 10', description: 'The two newest cards add up to 10. Ace counts as 1; Jacks, Queens, and Kings do not count. Cards must be adjacent.', example: '4 + 6 = 10' }),
  Object.freeze({ id: 'marriage', name: 'Marriage', description: 'A King and Queen next to each other, in either order. Suits do not matter.', example: 'K · Q' }),
  Object.freeze({ id: 'divorce', name: 'Divorce', description: 'A King and Queen with exactly one card between them, in either order. This is our divorce house rule.', example: 'K · 5 · Q' }),
]);

const RANKS = Object.freeze(['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']);
const SUITS = Object.freeze(['spades', 'hearts', 'clubs', 'diamonds']);

/** Return a fresh, standard 52-card deck without jokers. */
export function createDeck() {
  return SUITS.flatMap(suit => RANKS.map(rank => ({ id: `${rank}-${suit}`, rank, suit })));
}

/** Fisher–Yates shuffle. Returns a copy and never mutates the supplied deck. */
export function shuffle(deck, rng = Math.random) {
  const result = [...deck];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const random = rng();
    if (!Number.isFinite(random) || random < 0 || random >= 1) {
      throw new RangeError('Shuffle RNG must return a number from 0 (inclusive) to 1 (exclusive).');
    }
    const j = Math.floor(random * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function numericValue(rank) {
  if (rank === 'A') return 1;
  if (/^(?:[2-9]|10)$/.test(rank)) return Number(rank);
  return null;
}

function royalPair(a, b) {
  return (a === 'K' && b === 'Q') || (a === 'Q' && b === 'K');
}

/** Return every enabled rule matched by the newest card, in RULES order. */
export function getMatches(pile, enabledIds = RULES.map(rule => rule.id)) {
  if (pile.length < 2) return [];
  const enabled = new Set(enabledIds);
  const newest = pile.at(-1).rank;
  const previous = pile.at(-2).rank;
  const third = pile.at(-3)?.rank;
  const currentValue = numericValue(newest);
  const previousValue = numericValue(previous);
  const matches = {
    doubles: newest === previous,
    sandwich: pile.length >= 3 && newest === third,
    'top-bottom': newest === pile[0].rank,
    sum10: currentValue !== null && previousValue !== null && currentValue + previousValue === 10,
    marriage: royalPair(newest, previous),
    divorce: pile.length >= 3 && royalPair(newest, third),
  };
  return RULES.filter(rule => enabled.has(rule.id) && matches[rule.id]);
}
