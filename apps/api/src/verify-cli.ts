import { readFile } from 'node:fs/promises';
import { verifyReceipt } from '../../../packages/core/src/index.js';
import { verifyHcsAnchor } from '../../../packages/core/src/hcs.js';

async function main() {
  const path = process.argv[2];
  if (!path) {
    process.stderr.write('Usage: pnpm verify-receipt path/to/receipt.json\n');
    process.exitCode = 2;
  } else {
    try {
      const receipt = JSON.parse(await readFile(path, 'utf8'));
      const roots = JSON.parse(await readFile('docs/receipt-trust-roots.json', 'utf8')) as { publicKey: string; hcsTopicId: string; mirrorNodeUrl: string };
      const result = verifyReceipt(receipt, roots.publicKey);
      const chain = result.integrity === 'VALID' ? await verifyHcsAnchor(receipt, roots.hcsTopicId, roots.mirrorNodeUrl) : 'UNAVAILABLE';
      process.stdout.write(`${JSON.stringify({ ...result, chain }, null, 2)}\n`);
      if (result.integrity !== 'VALID' || result.signerIdentity !== 'MATCHED' || (receipt.anchor && chain !== 'CONFIRMED')) process.exitCode = 1;
    } catch {
      process.stderr.write('Unable to read or parse receipt.\n');
      process.exitCode = 2;
    }
  }
}
void main();
