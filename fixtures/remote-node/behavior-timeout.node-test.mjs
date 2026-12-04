import test from 'node:test';

test('REPRO owned timeout probe', async () => {
  await new Promise(resolve => setTimeout(resolve, 60_000));
});
