import { readFile } from 'node:fs/promises';
import { verifyReceipt } from '../../../packages/core/src/index.js';

async function main() {
  const path = process.argv[2];
  if (!path) {
    process.stderr.write('Usage: pnpm verify-receipt path/to/receipt.json\n');
    process.exitCode = 2;
  } else {
    try {
      const receipt = JSON.parse(await readFile(path, 'utf8'));
      const result = verifyReceipt(receipt);
      process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
      if (result.integrity !== 'VALID') process.exitCode = 1;
    } catch {
      process.stderr.write('Unable to read or parse receipt.\n');
      process.exitCode = 2;
    }
  }
}
void main();
