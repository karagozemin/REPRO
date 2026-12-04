import test from 'node:test';
import assert from 'node:assert/strict';

test('REPRO owned remote Node fixture', () => {
  assert.equal(2 + 2, 4);
});
