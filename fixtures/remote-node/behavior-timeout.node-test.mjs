import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';

test('REPRO owned timeout probe', async () => {
  await delay(60_000);
});
