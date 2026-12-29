import assert from 'node:assert/strict';
import test from 'node:test';
import { DEKO, EREIGNISSE, GEBAEUDE, LEKTIONEN, LEXIKON, MYTHEN, SPIELBAR } from '@/content';
import { mixPlan, MIX_LAENGE, nachAntwort, planAus, startPlan, sonderPlan } from '@/lesson/ablauf';
import { ereignisHeute } from '@/lesson/ereignis';
import { SZENEN } from '@/lesson/nachbarn';
import { ERFOLGE, freieAufgaben, NICHT_MEHR } from '@/state/erfolge';
import { belohnung, dekoOffen, einwohner, ergaenzt, heute, kiUebrig, lohnMix, START, viertelFertig, weiter } from '@/state/regeln';

const mach = (...a) => a.reduce(weiter, START);
const fertig = (lektion, modus = 'lektion') => ({ t: 'geschafft', lektion, modus });

test('jedes Gebäude hat genau eine Lektion und umgekehrt', () => {
  assert.equal(new Set(GEBAEUDE.map((g) => g.lektion)).size, GEBAEUDE.length);
  assert.deepEqual(LEKTIONEN.map((l) => l.id).sort(), GEBAEUDE.map((g) => g.lektion).sort());
});
test('Stufen steigen nur der Reihe nach und fallen nie', () => {
  let s = mach(fertig('konto', 'profi'));
  const id = SPIELBAR.find((g) => g.lektion === 'konto').id;
  assert.equal(s.stufen[id], 0);
  for (const [m, soll] of [['lektion', 1], ['lektion', 1], ['wiederholung', 2], ['lektion', 2], ['profi', 3], ['wiederholung', 3]]) { s = weiter(s, fertig('konto', m)); assert.equal(s.stufen[id], soll); }
});
test('voller Lohn nur einmal je Stufe', () => {
  const s = mach(fertig('konto'));
  assert.equal(s.groschen, 40);
  assert.equal(belohnung(s, 'konto', 'lektion').groschen, 5);
});
const fertigesViertel = (v) => Object.fromEntries(GEBAEUDE.filter((g) => g.viertel.id === v).map((g) => [g.id, 1]));
test('Deko gibt es ab dem ersten Gebäude im Viertel, Dachdeko erst mit dem Haus. Gekauftes bleibt', () => {
  const d = DEKO.find((x) => x.viertel === 'gehalt' && !x.haus), dach = DEKO.find((x) => x.id === 'solar-klinik'), voll = fertigesViertel('gehalt'), { lohnbuero: _, ...fast } = voll;
  assert.equal(viertelFertig(fast, 'gehalt'), false); assert.equal(viertelFertig(voll, 'gehalt'), true); assert.equal(viertelFertig(voll, 'gibtsnicht'), false);
  assert.deepEqual(weiter({ ...START, groschen: 500, stufen: { filiale: 1 } }, { t: 'deko', id: d.id }).deko, []);
  assert.deepEqual(weiter({ ...START, groschen: 500, stufen: { lohnbuero: 1 } }, { t: 'deko', id: d.id }).deko, [d.id]);
  assert.deepEqual([dekoOffen({ lohnbuero: 1 }, dach), dekoOffen({ klinik: 1 }, dach)], [false, true]);
  assert.deepEqual(weiter({ ...START, deko: [d.id] }, fertig('konto')).deko, [d.id]);
});
test('Schritte im echten Leben: erst die Lektion, dann einmal 15 Groschen, auch bei mehrfachem Abhaken', () => {
  const m = { t: 'mission', lektion: 'konto' };
  assert.deepEqual(mach(m).missionen, []);
  const s = mach(fertig('konto'), m); assert.deepEqual([s.missionen, s.groschen], [['konto'], 55]);
  assert.equal([m, m, m].reduce(weiter, s).groschen, 55);
  assert.equal([fertig('karte'), { ...m, lektion: 'karte' }].reduce(weiter, s).groschen, 110);
});
test('Stadtereignisse: ab zwei Gebäuden, höchstens eins am Tag, jedes einmal belohnt', () => {
  assert.equal(ereignisHeute(mach(fertig('konto'))), undefined);
  const s = mach(fertig('sparen'), fertig('konto')), e = ereignisHeute(s); assert.ok(e);
  const n = [{ t: 'ereignis', id: e.id }, { t: 'ereignis', id: e.id }, { t: 'ereignis', id: 'quatsch' }].reduce(weiter, s);
  assert.equal(n.groschen, s.groschen + 5); assert.equal(ereignisHeute(n), undefined); assert.notEqual(ereignisHeute(n, 'morgen')?.id, e.id);
  assert.equal(ereignisHeute({ stufen: s.stufen, ereignisse: Object.fromEntries(EREIGNISSE.map((x) => [x.id, 'x'])) }), undefined);
});
test('Deko: nur einmal und nur mit genug Groschen', () => {
  const d = DEKO[0], arm = mach({ t: 'deko', id: d.id });
  assert.deepEqual(arm.deko, []);
  const s = [{ t: 'deko', id: d.id }, { t: 'deko', id: d.id }].reduce(weiter, { ...START, groschen: 500, stufen: fertigesViertel(d.viertel) });
  assert.deepEqual([s.deko, s.groschen], [[d.id], 500 - d.preis]);
});
test('Deko-Kennungen sind eindeutig, die ersten sieben bleiben für alte Spielstände gültig', () => {
  assert.equal(new Set(DEKO.map((d) => d.id)).size, DEKO.length);
  for (const id of ['kirschbaum', 'ahorn', 'laterne-gehalt', 'laterne-taschengeld', 'platz-blau', 'hund', 'brunnen']) assert.ok(DEKO.some((d) => d.id === id), id);
});
test('ein Mythos wird höchstens einmal belohnt', () => {
  const a = { t: 'mythos', id: MYTHEN[0].id, antwort: true };
  assert.equal(mach(a, a).groschen, 2);
  assert.equal(mach({ t: 'mythos', id: 'gibtsnicht', antwort: true }).groschen, 0);
});
const sonder = (id) => ({ t: 'sonder', id });
test('Abzeichen gibt es erst nach der Sonderaufgabe, und die erst nach der Voraussetzung', () => {
  assert.deepEqual(mach(sonder('erster'), sonder('ganz'), sonder('gibtsnicht')).erfolge, {});
  let s = mach(fertig('gehaltsabrechnung'));
  assert.deepEqual([s.erfolge, freieAufgaben(s).map((e) => e.id)], [{}, ['erster', 'abrechnung']]);
  s = weiter(s, sonder('erster')); assert.ok(s.erfolge.erster); assert.deepEqual(freieAufgaben(s).map((e) => e.id), ['abrechnung']);
  assert.equal(weiter(s, sonder('erster')), s);
  assert.deepEqual(mach(fertig('konto'), sonder('gerettet'), sonder('nachbar')).erfolge, {}, 'Taten lassen sich nicht einfach melden');
});
test('alle Abzeichen sind erreichbar', () => {
  let s = START;
  for (const l of LEKTIONEN) for (const m of ['lektion', 'wiederholung', 'profi']) s = weiter(s, fertig(l.id, m));
  for (let i = 0; i < 25; i++) for (const richtig of [false, true]) s = weiter(s, { t: 'antwort', frage: 'konto/x', richtig });
  for (const x of SZENEN.slice(0, 10)) s = weiter(s, { t: 'ereignis', id: x.id });
  assert.deepEqual(Object.keys(s.erfolge).sort(), ['gerettet', 'nachbar']);
  for (const e of freieAufgaben(s)) s = weiter(s, sonder(e.id));
  assert.deepEqual(ERFOLGE.filter((e) => !(e.id in s.erfolge) && !NICHT_MEHR.includes(e.id)).map((e) => e.id), []);
  assert.equal(einwohner(s), LEKTIONEN.length * 60);
});
test('jede Sonderaufgabe hat genug Fragen, sobald sie frei ist, und fragt nur Gelerntes', () => {
  const pruefe = (s, wo) => { for (const e of freieAufgaben(s)) {
    const p = sonderPlan(e, s, wo + e.id);
    assert.equal(p.length, e.pruefung.fragen, `${e.id} ${wo}`); assert.equal(new Set(p.map((x) => `${x.lektion}/${x.ganz.id}`)).size, p.length, `${e.id}: doppelt`);
    for (const x of p) assert.ok(s.stufen[SPIELBAR.find((g) => g.lektion === x.lektion).id] > 0, `${e.id} fragt ${x.lektion}`);
  } };
  for (const l of LEKTIONEN) pruefe(mach(fertig(l.id)), l.id);
  let s = START; for (const l of LEKTIONEN) { for (const m of ['lektion', 'wiederholung', 'profi']) s = weiter(s, fertig(l.id, m)); pruefe(s, `bis-${l.id}`); }
});
test('alter Spielstand wird ergänzt, verdiente Abzeichen bleiben', () => {
  const s = weiter(START, { t: 'geladen', stand: ergaenzt({ v: 1, begruesst: true, groschen: 40, stufen: { lohnbuero: 1 }, erfolge: { mythen: '2026-12-1' }, einstellungen: { ton: false } }) });
  assert.equal(s.groschen, 40); assert.equal(s.einstellungen.ton, false); assert.equal(s.einstellungen.haptik, true);
  assert.deepEqual([s.wackler, s.erfolgeNeu], [[], []]); assert.deepEqual(s.erfolge, { mythen: '2026-12-1' });
});
test('Neustart löscht den Fortschritt, behält aber die Einstellungen', () => {
  const s = mach({ t: 'einstellung', name: 'ton' }, fertig('konto'), { t: 'neustart' });
  assert.deepEqual(s, { ...START, einstellungen: { ...START.einstellungen, ton: false } });
});
test('eine andere Lektion löscht die angefangene nicht', () => {
  const stelle = { lektion: 'miete', modus: 'lektion', i: 3, schritte: [] };
  assert.deepEqual(mach({ t: 'angefangen', stelle }, fertig('konto')).angefangen, stelle);
  assert.equal(mach({ t: 'angefangen', stelle }, fertig('miete')).angefangen, null);
});
test('KI-Fragen: fünf am Tag', () => assert.equal(kiUebrig(Array(9).fill({ t: 'ki' }).reduce(weiter, START)), 0));

test('jede Lektion: falsche Fragen kommen anders wieder, Weitermachen findet jede Stelle', () => {
  for (const l of LEKTIONEN) for (const modus of ['lektion', 'wiederholung', 'profi']) {
    let plan = startPlan(l, modus);
    const n = plan.length;
    for (let i = 0; i < n; i++) plan = nachAntwort(plan, plan[i], false); // alles falsch
    const fragen = plan.slice(0, n).filter((s) => s.typ === 'frage').length;
    assert.equal(plan.length, n + fragen);
    for (const s of plan.slice(n)) assert.ok(s.nochmal && s.frage.id !== s.ganz.id && s.frage.art !== s.ganz.art, `${l.id}/${s.ganz.id}`);
    plan = nachAntwort(plan, plan[n], false); // auch beim zweiten Mal falsch: wieder die erste Form
    assert.equal(plan.at(-1).frage.id, plan.at(-1).ganz.id);
    assert.deepEqual(planAus(l, { lektion: l.id, modus, i: 2, schritte: plan.map((s) => s.schluessel) }), plan, l.id);
  }
  assert.equal(planAus(LEKTIONEN[0], { lektion: LEKTIONEN[0].id, modus: 'lektion', i: 1, schritte: ['gibtsnicht'] }), null);
});
test('Übungsmix: nur Gelerntes, Wackler zuerst, keine Doppelten', () => {
  assert.deepEqual(mixPlan(START, 'a'), []);
  const eine = mach(fertig('konto')), wackler = LEKTIONEN.find((l) => l.id === 'karte').fragen.slice(0, 2).map((f) => `karte/${f.id}`);
  assert.equal(mixPlan(eine, 'a').length, MIX_LAENGE);
  const s = { ...weiter(eine, fertig('karte')), wackler: [...wackler, 'weg/weg'] };
  for (const saat of ['a', 'b', 'c', 'd']) {
    const p = mixPlan(s, saat), ids = p.map((x) => `${x.lektion}/${x.ganz.id}`);
    assert.equal(new Set(ids).size, MIX_LAENGE);
    for (const w of wackler) assert.ok(ids.includes(w));
    assert.ok(p.every((x) => ['konto', 'karte'].includes(x.lektion)));
  }
});
test('Lexikon ohne Doppelte', () => { assert.ok(LEXIKON.length > 60); assert.equal(new Set(LEXIKON.map((b) => b.name)).size, LEXIKON.length); });

test('Übungsbonus: nur die erste Runde am Tag, und der Server erfährt genau einen Tag', () => {
  const s = weiter({ ...START, konto: 'k' }, { t: 'mix', eid: 'a' }), z = weiter(s, { t: 'mix', eid: 'b' });
  assert.deepEqual([s.groschen, z.groschen, lohnMix(START), lohnMix(s)], [30, 40, 30, 10]);
  assert.deepEqual(z.warteliste.map((e) => e.bonus), [heute(), undefined]);
  const server = { id: 'k', groschen: 0, stufen: {}, deko: [], erfolge: {}, mythen: [], zaehler: { rechnungen: 0, gerettet: 0 } };
  assert.equal(weiter(z, { t: 'server', stand: server, erledigt: [] }).groschen, 40, 'noch nicht gemeldet: nichts verschwindet, nichts verdoppelt sich');
  const neuesHandy = weiter(START, { t: 'server', stand: { ...server, groschen: 40, uebung: heute() }, erledigt: [] });
  assert.equal(weiter(neuesHandy, { t: 'mix' }).groschen, 50, 'auf dem zweiten Handy gibt es den Bonus nicht noch mal');
  assert.equal(weiter({ ...START, uebung: '2026-1-1' }, { t: 'mix' }).groschen, 30);
});

test('Übungsgroschen: höchstens 100 in 24 Stunden, wie beim Server. Neue Stufen zählen immer voll', () => {
  let s = { ...START, konto: 'k', uebung: heute() };
  for (let i = 0; i < 12; i++) s = weiter(s, { t: 'mix', eid: `m${i}` });
  assert.deepEqual([s.groschen, lohnMix(s), s.zaehler.mixe], [100, 0, 12]);
  assert.deepEqual(s.warteliste.map((e) => e.ueben), [...Array(10).fill(10), 0, 0]);
  const leer = { id: 'k', groschen: 0, stufen: {}, deko: [], erfolge: {}, mythen: [], zaehler: { rechnungen: 0, gerettet: 0 } };
  const z = weiter(s, { t: 'server', stand: leer, erledigt: [] });
  assert.deepEqual([z.groschen, z.geuebt.length], [100, 10], 'Nachspielen zählt nicht doppelt');
  s = weiter(s, fertig('konto')); assert.equal(s.groschen, 140);
  assert.equal(weiter(s, fertig('konto')).groschen, 140);
  const morgen = { ...s, geuebt: s.geuebt.map((x) => ({ ...x, am: x.am - 864e5 })) };
  assert.equal(weiter(morgen, fertig('konto')).groschen, 145);
});
test('abgelehntes Outfit wird ausgezogen, verschwundene Fragen wackeln nicht ewig', () => {
  const s = { ...START, konto: 'k', deko: ['x'], traegt: ['x'], kleidOffen: true }, stand = { id: 'k', groschen: 0, stufen: {}, deko: [], erfolge: {}, mythen: [], zaehler: { rechnungen: 0, gerettet: 0 } };
  assert.deepEqual(weiter(s, { t: 'server', stand, erledigt: [] }).traegt, []);
  assert.deepEqual(weiter(s, { t: 'server', stand: { ...stand, deko: ['x'] }, erledigt: [] }).traegt, ['x']);
  const echt = `konto/${LEKTIONEN.find((l) => l.id === 'konto').fragen[0].id}`;
  assert.deepEqual(ergaenzt({ wackler: [echt, 'konto/weg', 'weg/f1'] }).wackler, [echt]);
});

test('Zubehör: je Platz ein Teil, alte Spielstände behalten ihr Outfit', () => {
  const deko = ['outfit-kappe', 'outfit-krone', 'outfit-stoepsel', 'outfit-kette', 'outfit-brille'];
  const s = deko.reduce((z, id) => weiter(z, { t: 'anziehen', id }), { ...START, deko });
  assert.deepEqual(s.traegt, deko.slice(1), 'die Krone ersetzt die Kappe');
  const alt = ergaenzt({ deko: ['outfit-kappe'], outfit: 'outfit-kappe' });
  assert.deepEqual([alt.traegt, alt.kleidOffen, 'outfit' in alt], [['outfit-kappe'], true, false]);
});
test('Zubehör und Server: Eigenes bleibt bis es gesichert ist, ein neues Handy übernimmt es', () => {
  const x = { id: 'k', groschen: 0, stufen: {}, deko: ['outfit-kappe', 'outfit-krone'], erfolge: {}, mythen: [], zaehler: { rechnungen: 0, gerettet: 0 }, avatar: { zubehoer: ['outfit-krone'] } };
  const neu = weiter(START, { t: 'server', stand: x, erledigt: [] }); assert.deepEqual([neu.traegt, neu.kleidOffen], [['outfit-krone'], false]);
  const um = weiter(neu, { t: 'anziehen', id: 'outfit-kappe' }), nach = weiter(um, { t: 'server', stand: x, erledigt: [] });
  assert.deepEqual([nach.traegt, nach.kleidOffen], [['outfit-kappe'], true]);
  assert.equal(weiter(nach, { t: 'kleidGesichert', traegt: ['outfit-krone'] }).kleidOffen, true, 'inzwischen umgezogen');
  assert.equal(weiter(nach, { t: 'kleidGesichert', traegt: ['outfit-kappe'] }).kleidOffen, false);
  const erst = weiter({ ...START, deko: ['outfit-kappe'], traegt: ['outfit-kappe'] }, { t: 'server', stand: { ...x, avatar: {} }, erledigt: [] });
  assert.deepEqual([erst.traegt, erst.kleidOffen], [['outfit-kappe'], true], 'ohne Konto gekauft, kommt mit');
});
