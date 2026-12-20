import test from 'node:test';
import assert from 'node:assert/strict';
import { nextBid, bidLadder, teamState, blockReason, isValidStep } from './rules.js';

const settings = { purse: 500, squad_size: 8, base_price: 10 };

test('bid steps: +10 to 100, +20 to 200, +25 after', () => {
  assert.equal(nextBid(null), 10);
  assert.equal(nextBid(90), 100);
  assert.equal(nextBid(100), 120);
  assert.equal(nextBid(180), 200);
  assert.equal(nextBid(200), 225);
  assert.equal(nextBid(225), 250);
  assert.ok(isValidStep(425));
  assert.ok(!isValidStep(430));
  assert.equal(bidLadder(440).at(-1), 425);
});

test('max bid keeps ₹10 for each empty slot after this player', () => {
  const team = { id: 't1' };
  const players = [{ id: 'c', team_id: 't1', status: 'captain', gender: 'Male' }];
  assert.equal(teamState(team, players, settings).max, 440);
  const more = players.concat([1, 2, 3].map((i) => ({ id: 'p' + i, team_id: 't1', status: 'sold', price: [100, 60, 40][i - 1], gender: 'Male' })));
  assert.equal(teamState(team, more, settings).max, 270); // purse 300, 3 slots after
});

test('squad full and over max are blocked', () => {
  const team = { id: 't1' };
  const full = Array.from({ length: 8 }, (_, i) => ({ id: 'p' + i, team_id: 't1', status: i ? 'sold' : 'captain', price: 10 }));
  assert.equal(blockReason({ team, amount: 10, player: { id: 'x' }, teams: [team], players: full, settings }), 'Squad full');
  const poor = [{ id: 'c', team_id: 't1', status: 'captain' }, ...Array.from({ length: 6 }, (_, i) => ({ id: 's' + i, team_id: 't1', status: 'sold', price: 70 }))];
  // purse 80, 0 slots after -> max 80
  assert.equal(blockReason({ team, amount: 100, player: { id: 'x' }, teams: [team], players: poor, settings }), 'Over max');
});

test('women rule: 3 women left and 3 teams without one blocks a team that has a woman', () => {
  const teams = ['a', 'b', 'c', 'd'].map((id) => ({ id }));
  const players = [
    { id: 'w0', gender: 'Female', status: 'sold', team_id: 'a', price: 10 },
    { id: 'w1', gender: 'Female', status: 'live' },
    { id: 'w2', gender: 'Female', status: 'pool' },
    { id: 'w3', gender: 'Female', status: 'pool' }
  ];
  const r = blockReason({ team: teams[0], amount: 10, player: players[1], teams, players, settings });
  assert.equal(r, 'Women rule'); // 2 left after this one, 3 teams without
  players.push({ id: 'w4', gender: 'Female', status: 'pool' });
  assert.equal(blockReason({ team: teams[0], amount: 10, player: players[1], teams, players, settings }), null);
  assert.equal(blockReason({ team: teams[1], amount: 10, player: players[1], teams, players: players.slice(0, 4), settings }), null);
});
