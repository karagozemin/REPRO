import test from 'node:test';
import process from 'node:process';

test('REPRO owned output pressure probe', () => {
  process.stdout.write('X'.repeat(100_000));
});
