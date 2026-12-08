import { timingSafeEqual } from 'node:crypto';

export const privateHeaders = { 'Cache-Control': 'no-store, private', Vary: 'Authorization' };

export function operatorAuthorized(request: Request, expected: string): boolean {
  const header = request.headers.get('authorization') ?? '';
  if (!header.startsWith('Bearer ')) return false;
  const actual = Buffer.from(header.slice(7));
  const wanted = Buffer.from(expected);
  return actual.length === wanted.length && timingSafeEqual(actual, wanted);
}
