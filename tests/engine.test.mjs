import test from 'node:test';
import assert from 'node:assert/strict';
import { RULES, createDeck, shuffle, getMatches } from '../engine.mjs';

const cards = (...ranks) => ranks.map((rank, i) => ({ id: `${rank}-${i}`, rank: String(rank), suit: ['spades', 'hearts', 'clubs', 'diamonds'][i % 4] }));
const ids = (ranks, enabled) => getMatches(cards(...ranks), enabled).map(rule => rule.id);
const matches = (rule, ...ranks) => ids(ranks, [rule]).includes(rule);

test('standard deck contains each unique rank and suit once, and calls are independent', () => {
  const deck = createDeck();
  assert.equal(deck.length, 52);
  assert.equal(new Set(deck.map(card => card.id)).size, 52);
  for (const rank of ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']) {
    assert.equal(deck.filter(card => card.rank === rank).length, 4);
  }
  for (const suit of ['spades', 'hearts', 'clubs', 'diamonds']) {
    assert.equal(deck.filter(card => card.suit === suit).length, 13);
  }
  deck[0].rank = 'X';
  assert.equal(createDeck()[0].rank, 'A');
});

test('shuffle preserves cards and source deck, including empty and singleton decks', () => {
  const deck = createDeck();
  const original = structuredClone(deck);
  const result = shuffle(deck, () => 0);
  assert.deepEqual(deck, original);
  assert.notStrictEqual(result, deck);
  assert.notDeepEqual(result, deck);
  assert.deepEqual(result.map(c => c.id).sort(), deck.map(c => c.id).sort());
  assert.deepEqual(shuffle([]), []);
  assert.deepEqual(shuffle([deck[0]]), [deck[0]]);
});

test('shuffle rejects invalid random values', () => {
  for (const value of [-0.1, 1, NaN, Infinity]) assert.throws(() => shuffle([1, 2], () => value), RangeError);
});

test('rules expose all six stable IDs and readable descriptions', () => {
  assert.deepEqual(RULES.map(r => r.id), ['doubles', 'sandwich', 'top-bottom', 'sum10', 'marriage', 'divorce']);
  for (const rule of RULES) assert.ok(rule.name && rule.description && rule.example);
});

test('no single card or empty pile can match, and three-card rules require three cards', () => {
  assert.deepEqual(getMatches([]), []);
  assert.deepEqual(getMatches(cards('A')), []);
  assert.equal(matches('sandwich', '7', '7'), false);
  assert.equal(matches('divorce', 'K', 'Q'), false);
});

test('doubles match the two newest cards only and ignore suits', () => {
  assert.equal(matches('doubles', '2', '7', '7'), true);
  assert.equal(matches('doubles', 'Q', 'Q'), true);
  assert.equal(matches('doubles', '7', '7', '2'), false);
  assert.equal(matches('doubles', '7', '8'), false);
});

test('sandwich accepts exactly one intervening card of any rank', () => {
  assert.equal(matches('sandwich', '8', '3', '8'), true);
  assert.equal(matches('sandwich', 'Q', 'A', 'Q'), true);
  assert.equal(matches('sandwich', '8', '8', '8'), true);
  assert.equal(matches('sandwich', '8', '3', '2', '8'), false);
  assert.equal(matches('sandwich', '8', '3', '8', '7'), false);
});

test('top-bottom compares newest with first, including a two-card pile', () => {
  assert.equal(matches('top-bottom', '6', '2', '3', '9', '6'), true);
  assert.equal(matches('top-bottom', '6', '6'), true);
  assert.equal(matches('top-bottom', '2', '6', '3', '6'), false);
  assert.equal(matches('top-bottom', '6', '6', '2'), false);
});

test('sum10 uses adjacent numeric values, with Ace as one and no face cards', () => {
  for (const pair of [['A', '9'], ['9', 'A'], ['2', '8'], ['3', '7'], ['4', '6'], ['5', '5']]) {
    assert.equal(matches('sum10', ...pair), true, pair.join(','));
  }
  for (const pile of [['K', 'Q'], ['J', 'A'], ['10', 'A'], ['A', 'K', '9'], ['3', '7', '4']]) {
    assert.equal(matches('sum10', ...pile), false, pile.join(','));
  }
});

test('marriage requires adjacent King and Queen in either order', () => {
  assert.equal(matches('marriage', 'K', 'Q'), true);
  assert.equal(matches('marriage', 'Q', 'K'), true);
  assert.equal(matches('marriage', 'J', 'Q'), false);
  assert.equal(matches('marriage', 'K', '4', 'Q'), false);
  assert.equal(matches('marriage', 'K', 'Q', '7'), false);
});

test('divorce requires King and Queen separated by exactly one card in either order', () => {
  assert.equal(matches('divorce', 'K', '5', 'Q'), true);
  assert.equal(matches('divorce', 'Q', 'J', 'K'), true);
  assert.equal(matches('divorce', 'K', 'K', 'Q'), true);
  assert.equal(matches('divorce', 'K', '4', '5', 'Q'), false);
  assert.equal(matches('divorce', 'Q', 'J'), false);
  assert.equal(matches('divorce', 'K', '5', 'J'), false);
});

test('overlapping rules are all returned once in canonical order', () => {
  assert.deepEqual(ids(['5', '5', '5']), ['doubles', 'sandwich', 'top-bottom', 'sum10']);
  assert.deepEqual(ids(['K', 'K', 'Q']), ['marriage', 'divorce']);
});

test('enabled-rule filtering supports none, unknown IDs, duplicates and a Set', () => {
  assert.deepEqual(ids(['5', '5'], []), []);
  assert.deepEqual(ids(['5', '5'], ['unknown']), []);
  assert.deepEqual(ids(['5', '5'], ['sum10', 'sum10', 'doubles']), ['doubles', 'sum10']);
  assert.deepEqual(ids(['5', '5'], new Set(['sum10'])), ['sum10']);
});
