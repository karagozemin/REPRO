import { describe, expect, it } from 'vitest';
import { databaseConfigState } from './database-config.js';

describe('hosted PostgreSQL configuration', () => {
  it('does not treat a nonempty placeholder as a configured database', () => {
    expect(databaseConfigState(undefined)).toBe('MISSING');
    expect(databaseConfigState('postgresql://...')).toBe('INVALID');
    expect(databaseConfigState('https://user:pass@example.com/repro')).toBe('INVALID');
  });
  it('distinguishes local from syntactically configured hosted URLs', () => {
    expect(databaseConfigState('postgresql://user:pass@localhost:5432/repro')).toBe('LOCAL_ONLY');
    expect(databaseConfigState('postgresql://user:pass@127.0.0.1/repro')).toBe('LOCAL_ONLY');
    expect(databaseConfigState('postgresql://user:pass@db.example.com/repro?sslmode=require')).toBe('HOSTED_CONFIGURED');
  });
});
