/** Baut die Webseite zum Löschen des Kontos: npm run loeschseite. Das Ergebnis liegt in web/konto-loeschen/fertig/ und kommt nicht ins Git. */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const pfad = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const datei = existsSync(pfad('.env.local')) ? Object.fromEntries(readFileSync(pfad('.env.local'), 'utf8').split('\n').map((z) => z.match(/^\s*([A-Z_]+)\s*=\s*"?([^"\r]*?)"?\s*$/)).filter(Boolean).map((m) => [m[1], m[2]])) : {};
const wert = (n) => process.env[n] || datei[n] || '';
const adresse = wert('EXPO_PUBLIC_SUPABASE_URL'), schluessel = wert('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY'), anbieter = wert('GROSCHEN_ANBIETER'), kontakt = wert('GROSCHEN_KONTAKT');
const halt = (t) => { console.error(t); process.exit(1); };
if (!adresse || !schluessel) halt('In .env.local fehlen die Projekt-Adresse oder der öffentliche Schlüssel.');
if (!/^sb_publishable_[\w-]+$/.test(schluessel)) halt('Auf diese Seite darf nur der öffentliche Schlüssel (sb_publishable_…).');
const server = new URL(adresse).origin;
if (!server.startsWith('https://') && !/^http:\/\/(127\.0\.0\.1|localhost)(:|$)/.test(server)) halt('Die Adresse muss mit https:// beginnen.');
const text = (s) => s.replace(/[&<>"]/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[z]);
const setze = (t, n, w) => t.replaceAll(`__${n}__`, () => w);
let t = readFileSync(pfad('web/konto-loeschen/vorlage.html'), 'utf8');
t = setze(setze(setze(setze(t, 'SERVER', server), 'SCHLUESSEL', schluessel), 'ANBIETER', text(anbieter || '[Anbieter eintragen]')), 'KONTAKT', text(kontakt || '[Kontakt eintragen]'));
const hash = (marke) => createHash('sha256').update(t.match(new RegExp(`<${marke}>([\\s\\S]*?)</${marke}>`))[1]).digest('base64');
t = setze(setze(t, 'STIL', hash('style')), 'SKRIPT', hash('script'));
const ziel = process.argv[2] ?? pfad('web/konto-loeschen/fertig');
mkdirSync(ziel, { recursive: true }); writeFileSync(`${ziel}/index.html`, t);
console.log(`Fertig: ${ziel}/index.html`);
if (!anbieter || !kontakt) console.log('Noch nicht veröffentlichen: In .env.local fehlen GROSCHEN_ANBIETER und GROSCHEN_KONTAKT.');
