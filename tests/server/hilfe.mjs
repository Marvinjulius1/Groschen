/** Hilfen für die Servertests. Laufen nur gegen die lokale Testdatenbank (npx supabase start), nie gegen ein echtes Projekt. */
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const URL_ = process.env.TEST_SUPABASE_URL ?? 'http://127.0.0.1:55321', POST = process.env.TEST_POST_URL ?? 'http://127.0.0.1:55324', DB = process.env.TEST_DB_URL ?? 'postgresql://postgres:postgres@127.0.0.1:55322/postgres';
const KEY = process.env.TEST_SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH'; // für alle lokalen Supabase-Umgebungen gleich
for (const u of [URL_, POST, DB]) if (!['127.0.0.1', 'localhost'].includes(new URL(u).hostname)) throw new Error('Servertests laufen nur lokal.');

export const neuerClient = () => createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
/** Direkt in die Testdatenbank, an allen Regeln vorbei. Nur um Ergebnisse zu prüfen oder Situationen herzustellen. */
const heute = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export const sql = (q) => execFileSync('psql', [DB, '-XAtq', '-v', 'ON_ERROR_STOP=1', '-c', q], { encoding: 'utf8' }).trim();
export const code = async (email) => {
  for (let i = 0; i < 40; i++) {
    const d = await (await fetch(`${POST}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`)).json();
    const c = d.messages?.[0]?.Subject.match(/\d{6}/)?.[0];
    if (c) return c;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`Kein Code für ${email}`);
};
export const AVATAR = { farbe: 'gelb', gesicht: 'froh', hut: 'kappe', grund: 'blau' };
const kurz = () => randomUUID().replaceAll('-', '').slice(0, 9).replace(/[0-9]/g, (z) => 'xkqvwyzjhm'[z]);

export async function anmelden() {
  const c = neuerClient(), email = `test-${randomUUID()}@example.com`;
  const a = await c.auth.signInWithOtp({ email });
  if (a.error) throw a.error;
  const { data, error } = await c.auth.verifyOtp({ email, token: await code(email), type: 'email' });
  if (error) throw error;
  return { c, id: data.user.id, email, name: `t_${kurz()}` };
}
/** Ruft eine Serverfunktion auf und wirft bei Fehlern deren Kennung. */
export const ruf = async (p, f, args) => { const { data, error } = await p.c.rpc(f, args); if (error) throw new Error(error.message); return data; };
export async function person({ oeffentlich = false, aktivitaet = false } = {}) {
  const p = await anmelden();
  await ruf(p, 'konto_anlegen', { name: p.name, avatar: AVATAR, oeffentlich, aktivitaet, mindestens_16: true, regeln: '2026-12-27' });
  return p;
}
export const ereignis = (t, mehr = {}) => ({ id: randomUUID(), t, ...mehr });
export const lerne = (p, lektion, modus = 'lektion') => ruf(p, 'abgleichen', { ereignisse: [ereignis('geschafft', { tag: heute(), lektion, modus })] });
/** Eine geschaffte Sonderaufgabe melden. */
export const hole = (p, ...refs) => ruf(p, 'abgleichen', { ereignisse: refs.map((ref) => ereignis('sonder', { ref })) });
export const lies = async (p, tabelle, spalte, wert) => { const { data, error } = await p.c.from(tabelle).select('*').eq(spalte, wert); if (error) throw new Error(error.message); return data; };
export async function befreunden(a, b) { await ruf(a, 'folgen', { wem: b.id }); await ruf(b, 'anfrage_beantworten', { wer: a.id, ja: true }); }
