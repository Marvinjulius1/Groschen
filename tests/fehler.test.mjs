import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deute } from '@/konto/fehler';

const art = (e, s) => deute(e, s).art;
test('Offline heißt es nur ohne Antwort vom Server', () => {
  assert.equal(art({ message: 'TypeError: Network request failed' }, 0), 'offline');
  assert.equal(art({ message: 'TimeoutError: signal timed out' }, 0), 'offline');
  assert.equal(art({ name: 'AuthRetryableFetchError', message: 'Failed to fetch', status: 0 }), 'offline');
});
test('Antwortet der Server mit einem Fehler, liegt es nicht am Netz', () => {
  assert.equal(art({ message: 'canceling statement due to statement timeout', code: '57014' }, 500), 'server');
  assert.equal(art({ message: 'upstream connect error, connection timeout' }, 503), 'server');
  assert.equal(art({ name: 'AuthRetryableFetchError', message: '{}', status: 504 }), 'server');
  assert.equal(art({ message: 'network policy', code: 'X' }, 400), 'unbekannt');
  assert.equal(art({ message: 'Too many requests' }, 429), 'zu_schnell');
});
test('Eigene Kennungen und Anmeldung bleiben erkennbar', () => {
  assert.equal(art({ message: 'zu_schnell' }, 400), 'zu_schnell');
  assert.equal(art({ message: 'Error sending confirmation email', status: 500 }), 'mail');
  assert.equal(art({ message: 'JWT expired', code: 'PGRST303' }, 401), 'nicht_angemeldet');
});
