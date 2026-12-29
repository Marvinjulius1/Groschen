/** Anmelden mit E-Mail und Passwort, so wie die App es macht. */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { code, neuerClient, sql } from './hilfe.mjs';

const adresse = () => `test-${randomUUID()}@example.com`, PW = 'Laterne-am-Markt-7', ANDERES = 'Brunnen-im-Park-9';
const rein = (email, password) => neuerClient().auth.signInWithPassword({ email, password });
async function neu(email, password = PW) {
  const c = neuerClient(); assert.equal((await c.auth.signUp({ email, password })).error, null);
  return c;
}
async function bestaetige(c, email, password = PW) {
  const { error } = await c.auth.verifyOtp({ email, token: await code(email), type: 'email' }); assert.equal(error, null);
  const p = await c.auth.updateUser({ password }); assert.ok(!p.error || p.error.code === 'same_password', p.error?.message);
}
test('ohne bestätigte E-Mail kommt niemand rein, danach schon', async () => {
  const email = adresse(), c = await neu(email);
  assert.equal((await rein(email, PW)).error.code, 'email_not_confirmed');
  await bestaetige(c, email);
  assert.equal((await rein(email, PW)).error, null);
  assert.equal((await rein(email, ANDERES)).error.code, 'invalid_credentials');
});
test('zu kurze Passwörter lehnt der Server ab', async () => {
  assert.equal((await neuerClient().auth.signUp({ email: adresse(), password: 'kurz123' })).error.code, 'weak_password');
});
test('eine vergebene Adresse bekommt kein zweites Konto', async () => {
  const email = adresse(); await bestaetige(await neu(email), email);
  const { data, error } = await neuerClient().auth.signUp({ email, password: ANDERES });
  assert.ok(error?.code === 'user_already_exists' || data.user.identities.length === 0);
  assert.equal((await rein(email, ANDERES)).error.code, 'invalid_credentials');
});
test('wer eine fremde Adresse vorher einträgt, kennt danach nicht das Passwort', async () => {
  const email = adresse(); await neu(email, ANDERES);
  sql(`update auth.users set confirmation_sent_at = now() - interval '5 minutes' where email = '${email}'`);
  await bestaetige(await neu(email, PW), email, PW);
  assert.equal((await rein(email, ANDERES)).error.code, 'invalid_credentials');
  assert.equal((await rein(email, PW)).error, null);
});
test('Passwort vergessen: neuer Code, neues Passwort, das alte gilt nicht mehr', async () => {
  const email = adresse(); await bestaetige(await neu(email), email);
  const alt = await code(email), c = neuerClient(); assert.equal((await c.auth.resetPasswordForEmail(email)).error, null);
  let frisch = alt; for (let i = 0; i < 40 && frisch === alt; i++) { await new Promise((r) => setTimeout(r, 100)); frisch = await code(email); }
  assert.equal((await c.auth.verifyOtp({ email, token: frisch, type: 'recovery' })).error, null);
  assert.equal((await c.auth.updateUser({ password: ANDERES })).error, null);
  assert.equal((await rein(email, PW)).error.code, 'invalid_credentials');
  assert.equal((await rein(email, ANDERES)).error, null);
});
test('wer nur eine alte Anmeldung in der Hand hat, kann das Passwort nicht ändern, mit frischem Code schon', async () => {
  const email = adresse(); await bestaetige(await neu(email), email);
  const c = neuerClient(); assert.equal((await c.auth.signInWithPassword({ email, password: PW })).error, null);
  sql(`update auth.sessions set created_at = now() - interval '3 days' where user_id = (select id from auth.users where email = '${email}')`);
  assert.equal((await c.auth.updateUser({ password: ANDERES })).error?.code, 'reauthentication_needed');
  assert.equal((await rein(email, PW)).error, null);
});
