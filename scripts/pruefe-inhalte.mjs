// Prüft alle Inhaltsdateien: Aufbau, richtige Antworten und Beispielrechnungen. Aufruf: npm run inhalte
import { readdirSync, readFileSync } from 'node:fs';
const lies = (p) => JSON.parse(readFileSync(new URL(`../src/content/${p}`, import.meta.url), 'utf8'));
const fehler = [];
const pruefe = (ok, text) => { if (!ok) fehler.push(text); };
const cent = (x) => Math.round(x * 100);
const { werte } = lies('werte.json');
const w = Object.fromEntries(werte.map((x) => [x.id, x]));
for (const x of werte) pruefe(x.quelle && x.url && x.gueltig && ['geprueft', 'PRÜFEN'].includes(x.status), `Wert ${x.id}: Quelle, Stand oder Status fehlt`);

function frage(f, wo) {
  const p = `${wo}/${f.id}`;
  pruefe(f.frage, `${p}: frage fehlt`);
  if (f.art === 'auswahl') {
    pruefe(f.antworten.filter((a) => a.richtig).length === 1, `${p}: genau eine richtige Antwort nötig`);
    pruefe(f.antworten.every((a) => a.warum), `${p}: jede Antwort braucht warum`);
  } else {
    pruefe(f.warum, `${p}: warum fehlt`);
    if (f.art === 'luecke') pruefe(f.satz.includes('___') && f.woerter.includes(f.richtig) && new Set(f.woerter).size === f.woerter.length, `${p}: Lücke oder richtiges Wort fehlt`);
    else if (f.art === 'zuordnen') pruefe(f.paare.length > 1 && new Set(f.paare.map((x) => x[1])).size === f.paare.length, `${p}: Paare nicht eindeutig`);
    else if (f.art === 'sortieren') pruefe(new Set(f.reihenfolge).size === f.reihenfolge.length && f.reihenfolge.length > 1, `${p}: Reihenfolge nicht eindeutig`);
    else pruefe(false, `${p}: unbekannte art ${f.art}`);
  }
}
const FARBEN = ['gruen', 'blau', 'gelb', 'koralle', 'rosa'];
function bild(b, p) {
  if (!b) return;
  if (b.art === 'balken') pruefe(b.teile.length > 1 && b.teile.every((t) => t.betrag > 0 && FARBEN.includes(t.farbe)), `${p}: balken unvollständig`);
  else if (b.art === 'zahl') pruefe(b.wert && b.text && FARBEN.includes(b.farbe), `${p}: zahl unvollständig`);
  else if (b.art === 'liste') pruefe(b.zeilen.every((z) => z.length === 2 && z[0] && z[1]) && b.hell.every((h) => b.zeilen.some((z) => z[0] === h)), `${p}: liste unvollständig`);
  else if (b.art === 'kette') pruefe(b.teile.length > 1 && b.teile.length <= 4, `${p}: kette braucht 2 bis 4 Teile`);
  else if (b.art === 'linie') pruefe(b.linien.every((l) => l.punkte.length > 1 && l.punkte.every(Number.isFinite) && FARBEN.includes(l.farbe)), `${p}: linie unvollständig`);
  else pruefe(['konto', 'abrechnung', 'haelften'].includes(b.art), `${p}: unbekanntes bild ${b.art}`);
}
const ids = new Set();
const haeuser = lies('stadt.json').viertel.flatMap((v) => v.gebaeude.map((g) => g.id)), { ereignisse } = lies('ereignisse.json');
for (const e of ereignisse) {
  pruefe(e.titel && e.text && e.merke && FARBEN.includes(e.farbe) && e.stationen.length >= 3 && e.stationen.length <= 6, `Ereignis ${e.id}: unvollständig oder nicht 3 bis 6 Stationen`);
  for (const s of e.stationen) pruefe(haeuser.includes(s.haus) && s.titel && s.text.length <= 170 && [undefined, 'hoch', 'runter'].includes(s.pfeil), `Ereignis ${e.id}/${s.haus}: Gebäude, Text (höchstens 170 Zeichen) oder Pfeil falsch`);
  frage(e.frage, `Ereignis ${e.id}`);
}
// Nachbarn: jedes Gebäude hat genau ein Kapitel, und eine Geschichte läuft nie rückwärts durch die Stadt.
const { leute } = lies('bewohner.json'), kapitel = leute.flatMap((b) => b.kapitel.map((k) => k.haus));
pruefe(kapitel.length === haeuser.length && haeuser.every((h) => kapitel.includes(h)), 'bewohner.json: Jedes Gebäude braucht genau ein Kapitel');
for (const b of leute) {
  const wo = b.kapitel.map((k) => haeuser.indexOf(k.haus));
  pruefe(/^[a-z]+$/.test(b.id) && b.name && b.text && FARBEN.includes(b.kleid) && [b.haut, b.haar].every((c) => /^#[0-9a-f]{6}$/.test(c)), `Nachbar ${b.id}: unvollständig`);
  pruefe(wo.every((n, i) => !i || n > wo[i - 1]), `Nachbar ${b.id}: Kapitel stehen nicht in Baureihenfolge`);
  for (const k of b.kapitel) {
    pruefe(k.titel && k.ende && k.text.length <= 190 && k.ende.length <= 120, `Nachbar ${b.id}/${k.haus}: Text (höchstens 190 Zeichen) oder Ende (höchstens 120) fehlt oder ist zu lang`);
    pruefe(k.antworten.length === 3 && k.antworten.filter((a) => a.richtig).length === 1 && k.antworten.every((a) => a.text && a.warum), `Nachbar ${b.id}/${k.haus}: braucht 3 Antworten mit Erklärung, genau eine richtig`);
  }
}
const { zettel } = lies('spickzettel.json');
for (const z of zettel) pruefe(z.wann && z.wann.length <= 60 && z.punkte.length >= 3 && z.punkte.length <= 4 && z.punkte.every((p) => p.length <= 120), `Spickzettel ${z.lektion}: braucht eine Situation und 3 bis 4 Punkte mit höchstens 120 Zeichen`);
{ const l = lies('stadt.json').viertel.flatMap((v) => v.gebaeude.map((g) => g.lektion)); pruefe(zettel.length === l.length && l.every((x) => zettel.some((z) => z.lektion === x)), 'spickzettel.json: Jede Lektion braucht genau einen Zettel'); }
const { outfits, selten, leuchten } = lies('besonderes.json');
const zeichnungen = readFileSync(new URL('../src/ui/Outfit.tsx', import.meta.url), 'utf8');
for (const x of outfits) pruefe(['kopf', 'augen', 'ohren', 'hals'].includes(x.platz) && ['kleidung', 'accessoire'].includes(x.art) && zeichnungen.includes(`'${x.id}': `), `besonderes.json: ${x.id} ohne Platz oder Zeichnung`);
for (const x of leuchten) pruefe(x.id === `leucht-${x.viertel}` && x.scheine > 0 && lies('stadt.json').viertel.some((v) => v.id === x.viertel), `besonderes.json: ${x.id} unvollständig`);
for (const [art, liste] of [['outfit', outfits], ['selten', selten]]) for (const x of liste) pruefe(x.id.startsWith(`${art}-`) && x.name && (x.preis > 0) !== (x.scheine > 0), `besonderes.json: ${x.id} unvollständig`);
for (const datei of readdirSync(new URL('../src/content/lektionen', import.meta.url))) {
  const l = lies(`lektionen/${datei}`);
  ids.add(l.id);
  pruefe(l.fragen.length >= 5 && l.fragen.length <= 7, `${l.id}: 5 bis 7 Fragen nötig`);
  pruefe(!ids.has(l.id) || datei === `${l.id}.json`, `${datei}: id und Dateiname passen nicht`);
  pruefe(l.titel && l.minuten >= 3 && l.minuten <= 5 && l.gelernt.length, `${l.id}: Titel, Minuten (3 bis 5) oder gelernt fehlt`);
  pruefe(l.einstieg.length && l.erklaerung.length && l.wiederholung.length && l.profi.length, `${l.id}: ein Abschnitt ist leer`);
  for (const [n, k] of [...l.einstieg, ...l.erklaerung].entries()) {
    pruefe(k.titel && k.text, `${l.id}: Karte ${n + 1} unvollständig`);
    pruefe(k.text.length <= 190, `${l.id}: Karte ${n + 1} ist zu lang (${k.text.length} Zeichen)`);
    bild(k.bild, `${l.id}/Karte ${n + 1}`);
  }
  for (const id of l.werte) pruefe(w[id], `${l.id}: Wert ${id} fehlt in werte.json`);
  for (const teil of ['fragen', 'wiederholung', 'profi']) for (const f of l[teil]) {
    frage(f, `${l.id}/${teil}`);
    pruefe(f.nochmal, `${l.id}/${f.id}: nochmal fehlt`);
    if (f.nochmal) { frage(f.nochmal, `${l.id}/${teil}`); pruefe(f.nochmal.art !== f.art, `${l.id}/${f.id}: nochmal soll eine andere Form haben`); }
  }
  const b = l.beispielrechnung;
  if (b) {
    const soll = { kv: w.kv.arbeitnehmer + w.kvz.arbeitnehmer, pv: w.pv.arbeitnehmer, rv: w.rv.arbeitnehmer, av: w.av.arbeitnehmer };
    for (const [k, satz] of Object.entries(soll)) pruefe(cent(b[k]) === Math.round(b.brutto * satz), `${l.id}: ${k} passt nicht zu werte.json`);
    pruefe(cent(b.kv) + cent(b.pv) + cent(b.rv) + cent(b.av) === cent(b.abzuege), `${l.id}: Summe der Abzüge falsch`);
    pruefe(cent(b.brutto) - cent(b.abzuege) === cent(b.netto), `${l.id}: Netto falsch`);
  }
}
// Doppelte Kennungen oder Plätze würden Fortschritt vermischen oder Häuser ineinander bauen.
const doppelt = (liste) => liste.filter((x, i) => liste.indexOf(x) !== i);
const viertel = lies('stadt.json').viertel;
pruefe(!doppelt(viertel.flatMap((v) => v.gebaeude.map((g) => g.id))).length, `stadt.json: doppelte Kennung ${doppelt(viertel.flatMap((v) => v.gebaeude.map((g) => g.id)))}`);
pruefe(!doppelt(viertel.flatMap((v) => v.gebaeude.map((g) => g.lektion))).length, 'stadt.json: eine Lektion gehört zu zwei Gebäuden');
for (const v of viertel) pruefe(!doppelt(v.gebaeude.map((g) => String(g.platz))).length, `stadt.json: doppelter Platz in ${v.id}`);
for (const [datei, feld] of [['deko.json', 'deko'], ['mythen.json', 'mythen'], ['werte.json', 'werte'], ['ereignisse.json', 'ereignisse'], ['bewohner.json', 'leute'], ['besonderes.json', 'outfits'], ['besonderes.json', 'selten']]) pruefe(!doppelt(lies(datei)[feld].map((x) => x.id)).length, `${datei}: doppelte Kennung`);
// Dach-Deko braucht ein Gebäude mit flachem Dach im selben Viertel, alles andere einen Ort.
for (const d of lies('deko.json').deko) {
  const v = viertel.find((x) => x.id === d.viertel), aufDach = ['fahne', 'dachgarten', 'solar'].includes(d.art);
  pruefe(v, `Deko ${d.id}: Viertel ${d.viertel} fehlt`);
  pruefe(aufDach === !!d.haus, `Deko ${d.id}: haus ist nur für fahne, dachgarten und solar da, dort aber Pflicht`);
  if (d.haus) { const g = v?.gebaeude.find((x) => x.id === d.haus); pruefe(g && !['giebel', 'rund'].includes(g.form), `Deko ${d.id}: ${d.haus} hat kein flaches Dach oder steht nicht im Viertel`); }
  pruefe(Array.isArray(d.ort) && d.ort.length === 2 && d.preis > 0, `Deko ${d.id}: Ort oder Preis fehlt`);
}
for (const v of viertel) for (const g of v.gebaeude) if (g.lektion) pruefe(ids.has(g.lektion), `Gebäude ${g.id}: Lektion ${g.lektion} fehlt`);
for (const datei of readdirSync(new URL('../src/content/fragen', import.meta.url))) {
  const f = lies(`fragen/${datei}`);
  pruefe(ids.has(f.lektion), `fragen/${datei}: Lektion fehlt`);
  for (const v of f.vorschlaege) pruefe(f.antworten.some((a) => a.id === v), `fragen/${datei}: Vorschlag ${v} fehlt`);
}
if (fehler.length) { console.error(fehler.map((f) => `✗ ${f}`).join('\n')); process.exit(1); }
console.log(`Inhalte in Ordnung: ${ids.size} Lektion(en), ${werte.length} Werte.`);
const offen = werte.filter((x) => x.status === 'PRÜFEN');
if (offen.length) console.log(`PRÜFEN vor Veröffentlichung: ${offen.map((x) => x.name).join(', ')}`);
