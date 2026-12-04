import { describe, expect, it } from 'vitest';
import { isUsableEnsResolver } from './ens.js';

describe('ENS resolver admission', () => {
  it('rejects zero and missing addresses as unavailable', () => {
    expect(isUsableEnsResolver(null)).toBe(false);
    expect(isUsableEnsResolver(undefined)).toBe(false);
    expect(isUsableEnsResolver('0x0000000000000000000000000000000000000000')).toBe(false);
    expect(isUsableEnsResolver('0xaf8cB708FeeE5EEf9cB0692609060F4E296B510a')).toBe(true);
  });
});
