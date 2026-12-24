// Run from the repository root with node tests/progression.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('balance.js', 'utf8');
const game = vm.runInNewContext(source + '\nOrbitBalance');
const {STAGE_THRESH: goals, stageFor, canOfferSlow} = game;
const original = [0,800,1800,3050,4600,6400,8550,11050,13900,17150,20800,24900,29450,34500,40100,46200,52900,60200,68100,76650];
assert.equal(goals.length, original.length);
assert.equal(goals[1], 804);
for (let k = 1; k < goals.length; k++) {
  const start = goals[k-1], end = goals[k];
  assert.equal(end % 12, 0);
  assert.ok(Math.abs(end - original[k]) <= 6);
  assert.equal(stageFor(end-1), k-1);
  assert.equal(stageFor(end), k);
  const gate = start + Math.ceil((end-start) * 24 / 100);
  assert.equal(canOfferSlow(29.99, k-1, end-1), false);
  assert.equal(canOfferSlow(30, k-1, gate-1), false);
  assert.equal(canOfferSlow(30, k-1, gate), true);
  assert.equal(canOfferSlow(60, k-1, end), false);
}
assert.equal(canOfferSlow(60, goals.length-1, goals.at(-1)), true);
