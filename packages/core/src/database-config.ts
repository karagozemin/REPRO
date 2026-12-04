export type DatabaseConfigState = 'MISSING' | 'INVALID' | 'LOCAL_ONLY' | 'HOSTED_CONFIGURED';

export function databaseConfigState(raw: string | undefined): DatabaseConfigState {
  if (!raw) return 'MISSING';
  try {
    const url = new URL(raw);
    if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || !url.username || !url.pathname || url.pathname === '/') return 'INVALID';
    const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (['localhost', '127.0.0.1', '::1'].includes(host) || host.endsWith('.localhost')) return 'LOCAL_ONLY';
    return 'HOSTED_CONFIGURED';
  } catch { return 'INVALID'; }
}
