import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import { DEKO, EREIGNISSE, LEKTIONEN, MYTHEN, VIERTEL } from '@/content';
import { SZENEN } from '@/lesson/nachbarn';
import { START, weiter } from '@/state/regeln';
import { ERFOLGE, NICHT_MEHR } from '@/state/erfolge';
import { AVATAR, anmelden, befreunden, ereignis, hole, lerne, person, ruf, sql } from './hilfe.mjs';

const anlegen = (p, mehr) => ruf(p, 'konto_anlegen', { name: p.name, avatar: AVATAR, oeffentlich: false, aktivitaet: false, mindestens_16: true, regeln: '2026-12-27', ...mehr });

describe('Konto', { concurrency: 6 }, () => {
  test('ohne "mindestens 16" gibt es kein Profil', async () => { const p = await anmelden(); await assert.rejects(anlegen(p, { mindestens_16: false }), /zu_jung/); assert.equal(await ruf(p, 'mein_stand'), null); });
  test('Nutzernamen sind eindeutig, auch bei Großschreibung', async () => {
    const a = await person(), b = await anmelden();
    assert.equal(await ruf(b, 'name_pruefen', { name: a.name.toUpperCase() }), 'vergeben');
    await assert.rejects(anlegen(b, { name: a.name.toUpperCase() }), /name_vergeben/);
  });
  test('irreführende und beleidigende Namen fallen auf, harmlose nicht', async () => {
    const p = await anmelden();
    for (const n of ['groschen_support', 'gr0schen.team', 'supp0rt', '4dmin', 'h1tler88', 'sparkasse.de', 'hurens0hn', 'n.a.z.i']) assert.equal(await ruf(p, 'name_pruefen', { name: n }), 'gesperrt', n);
    for (const n of ['badminton_mia', 'lena.k', 'marschall7', 'emil_2009', 'sparfuchs']) assert.equal(await ruf(p, 'name_pruefen', { name: n }), 'frei', n);
    for (const n of ['ab', 'mit leer', 'zu'.repeat(20), "x';drop"]) assert.equal(await ruf(p, 'name_pruefen', { name: n }), 'form', n);
    await assert.rejects(anlegen(p, { name: 'groschen_support' }), /name_gesperrt/);
    await assert.rejects(anlegen(p, { avatar: { ...AVATAR, hut: 'https://bild' } }), /avatar/);
  });
  test('angeheftet werden nur echte eigene Erfolge, höchstens drei', async () => {
    const p = await person(); await lerne(p, 'konto'); await hole(p, 'erster');
    assert.deepEqual((await ruf(p, 'profil_aendern', { avatar: AVATAR, angeheftet: ['ganz', 'erster', 'erster'] })).angeheftet, ['erster']);
  });
});

test('der Nutzername steht fest, nur nach einer Meldung wählt man neu', async () => {
  const p = await person(), neu = `n_${p.name}`.slice(0, 20);
  await assert.rejects(ruf(p, 'nutzername_aendern', { name: neu }), /name_fest/);
  assert.equal((await ruf(p, 'profil_aendern', { anzeige: 'Ganz Anders', avatar: AVATAR, angeheftet: [] })).username, p.name);
  assert.equal(sql(`select display_name from public.profiles where id = '${p.id}'`), p.name);
  sql(`update public.profiles set username = 'gast' || substr(md5('${p.id}'), 1, 12) where id = '${p.id}'`);
  assert.equal((await ruf(p, 'nutzername_aendern', { name: neu })).username, neu);
  await assert.rejects(ruf(p, 'nutzername_aendern', { name: p.name }), /name_fest/);
});
test('Sonderaufgaben gelten nur mit erfüllter Voraussetzung', async () => {
  const p = await person();
  assert.deepEqual((await hole(p, 'erster', 'ganz', 'gerettet', 'nachbar', 'mythen', 'zz')).stand.erfolge, {});
  await lerne(p, 'konto'); assert.deepEqual(Object.keys((await hole(p, 'erster', 'ganz', 'viertel-taschengeld')).stand.erfolge), ['erster']);
});

describe('Abgleich', { concurrency: 6 }, () => {
  test('dasselbe Ereignis zählt nur einmal, auch gleichzeitig von zwei Geräten', async () => {
    const p = await person(), e = ereignis('geschafft', { lektion: 'konto', modus: 'lektion' }), e2 = { ...e, id: ereignis('x').id };
    await Promise.all([1, 2, 3].map(() => ruf(p, 'abgleichen', { ereignisse: [e] })));
    assert.equal((await ruf(p, 'mein_stand')).groschen, 40);
    assert.equal((await ruf(p, 'abgleichen', { ereignisse: [e2] })).stand.groschen, 45, 'noch einmal gelernt gibt nur Übungsgroschen');
  });
  test('Stufen gehen nur der Reihe nach, Unsinn wird ignoriert', async () => {
    const p = await person();
    const r = await ruf(p, 'abgleichen', { ereignisse: [ereignis('geschafft', { lektion: 'konto', modus: 'profi' }), ereignis('geschafft', { lektion: 'erfunden', modus: 'lektion' }), ereignis('mythos', { ref: 'erfunden' }), ereignis('deko', { ref: 'brunnen' }), ereignis('erfolg', { ref: 'ganz' }), { t: 'mix' }, { id: 'x', t: 'mix' }, 7] });
    assert.deepEqual([r.stand.stufen, r.stand.deko, r.stand.erfolge, r.stand.groschen], [{}, [], {}, 5]);
  });
  test('Übungsgroschen haben eine Tagesgrenze, zu schnelle Lektionen werden vertagt statt verworfen', async () => {
    const p = await person();
    assert.equal((await ruf(p, 'abgleichen', { ereignisse: Array.from({ length: 50 }, () => ereignis('mix')) })).stand.groschen, 100);
    const alle = LEKTIONEN.flatMap((l) => ['lektion', 'wiederholung', 'profi'].map((modus) => ereignis('geschafft', { lektion: l.id, modus })));
    const r = await ruf(p, 'abgleichen', { ereignisse: alle });
    assert.equal(r.spaeter.length, alle.length - 60);
    sql(`update public.lesson_progress set reached_at = now() - interval '2 days' where user_id = '${p.id}'`);
    const z = await ruf(p, 'abgleichen', { ereignisse: alle.filter((e) => r.spaeter.includes(e.id)) });
    assert.equal(z.spaeter.length, 0); assert.equal(Object.values(z.stand.stufen).filter((s) => s === 3).length, LEKTIONEN.length); assert.deepEqual(z.stand.erfolge, {}); assert.ok((await hole(p, 'ganz')).stand.erfolge.ganz);
  });
  test('Übungsbonus: je Tag einmal, nicht für die Zukunft und nicht für die Zeit vor dem Konto', async () => {
    const p = await person(), tag = (n) => { const d = new Date(Date.now() + n * 864e5); return `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}-${d.getUTCDate()}`; };
    const mit = async (...tage) => (await ruf(p, 'abgleichen', { ereignisse: tage.map((bonus) => ereignis('mix', { bonus })) })).stand;
    let s = await mit(tag(0), tag(0)); assert.deepEqual([s.groschen, s.uebung], [40, tag(0)]);
    s = await mit(tag(3), tag(-9), 'morgen', '2026-13-40'); assert.equal(s.groschen, 80, 'nur die vier Runden selbst');
    sql(`update public.profiles set created_at = now() - interval '20 days' where id = '${p.id}'`);
    s = await mit(tag(-3), tag(-2)); assert.deepEqual([s.groschen, s.uebung], [140, tag(0)], 'offline geübte Tage kommen nach');
    await assert.rejects(ruf(p, 'bonus_geben', { u: p.id, tag: tag(-1) }));
  });
  test('Deko kostet Groschen, gibt es nur einmal und erst ab dem ersten Gebäude im Viertel', async () => {
    const p = await person(), d = DEKO.find((x) => !x.pro && !x.haus && x.viertel === 'taschengeld' && x.preis <= 20), dach = DEKO.find((x) => x.id === 'fahne-filiale');
    const kauf = (x) => ereignis('deko', { ref: x.id }), mit = async (...k) => (await ruf(p, 'abgleichen', { ereignisse: k })).stand;
    await lerne(p, 'gehaltsabrechnung');
    assert.deepEqual((await mit(kauf(d))).deko, []);
    await lerne(p, 'karte');
    let stand = await mit(kauf(d), kauf(d), kauf(dach));
    assert.deepEqual([stand.deko, stand.groschen], [[d.id], 80 - d.preis]);
    await lerne(p, 'konto'); stand = await mit(kauf(dach));
    assert.deepEqual([stand.deko, stand.groschen], [[d.id, dach.id], 120 - d.preis - dach.preis]);
  });
  test('Schritte zählen höchstens je geschaffter Lektion, Ereignisse nur einmal', async () => {
    const p = await person(); await lerne(p, 'konto');
    const e = () => ereignis('ereignis', { ref: EREIGNISSE[0].id });
    const { stand } = await ruf(p, 'abgleichen', { ereignisse: [ereignis('schritte', { n: 150 }), ereignis('schritte', { n: 1 }), e(), e(), ereignis('ereignis', { ref: 'quatsch' })] });
    assert.deepEqual([stand.groschen, stand.schritte, stand.ereignisse], [40 + 15 + 5, 1, [EREIGNISSE[0].id]]);
  });
  test('Kapitel der Nachbarn brauchen ihr Gebäude und bringen einmal 10 Groschen', async () => {
    const p = await person(), k = (id) => ereignis('ereignis', { ref: id }); await lerne(p, 'konto');
    const { stand } = await ruf(p, 'abgleichen', { ereignisse: [k('mia-1'), k('mia-1'), k('mia-2')] });
    assert.deepEqual([stand.groschen, stand.ereignisse], [50, ['mia-1']]);
  });
  test('Zubehör am Avatar: nur Gekauftes, andere sehen es, und es übersteht das Ändern des Profils', async () => {
    const [p, b] = await Promise.all([person(), person()]), an = (...teile) => ruf(p, 'zubehoer_anlegen', { teile });
    assert.deepEqual((await an('outfit-krone')).avatar.zubehoer, []);
    await assert.rejects(ruf(p, 'profil_aendern', { avatar: { ...AVATAR, hut: 'outfit-krone' }, angeheftet: [] }), /avatar/);
    await lerne(p, 'konto'); await lerne(p, 'karte'); await ruf(p, 'abgleichen', { ereignisse: [ereignis('deko', { ref: 'outfit-partyhut' })] });
    assert.deepEqual((await an('outfit-partyhut', 'outfit-partyhut', 'outfit-krone', 'laterne-gehalt')).avatar.zubehoer, ['outfit-partyhut']);
    const n = await ruf(p, 'profil_aendern', { avatar: { ...AVATAR, zubehoer: ['outfit-krone'] }, angeheftet: [] });
    assert.deepEqual([n.avatar.zubehoer, n.avatar.hut], [['outfit-partyhut'], 'kappe']);
    assert.deepEqual((await ruf(b, 'profil', { name: p.name })).avatar.zubehoer, ['outfit-partyhut']);
    assert.deepEqual((await an()).avatar.zubehoer, []);
  });
  test('Outfits sind an kein Viertel gebunden, kosten aber', async () => {
    const p = await person(), kauf = () => ereignis('deko', { ref: 'outfit-partyhut' }), mit = async (...x) => (await ruf(p, 'abgleichen', { ereignisse: x })).stand;
    await lerne(p, 'konto'); assert.deepEqual((await mit(kauf())).deko, [], '40 reichen nicht');
    await lerne(p, 'karte'); const s = await mit(kauf(), kauf()); assert.deepEqual([s.deko, s.groschen], [['outfit-partyhut'], 20]);
  });
  test('Flamme: der neueste Lerntag gilt, Unsinn zählt nicht, und andere sehen sie nie', async () => {
    const [p, q] = await Promise.all([person({ oeffentlich: true }), person()]), tag = (n) => { const d = new Date(Date.now() - n * 864e5); return `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}-${d.getUTCDate()}`; };
    const mit = async (flamme) => (await ruf(p, 'abgleichen', { ereignisse: [ereignis('mix', { flamme })] })).stand.flamme;
    assert.equal(await mit({ reihe: 3, letzter: 'gestern' }), null); assert.equal(await mit({ reihe: 3, letzter: '2026-13-45' }), null); assert.equal(await mit({ reihe: 3, letzter: tag(-9) }), null);
    assert.deepEqual(await mit({ reihe: 4, rekord: 6, tage: 11, letzter: tag(1) }), { reihe: 4, rekord: 6, tage: 11, letzter: tag(1) });
    assert.deepEqual(await mit({ reihe: 9, rekord: 9, tage: 9, letzter: tag(5) }), { reihe: 4, rekord: 9, tage: 11, letzter: tag(1) }, 'älteres Gerät dreht die Reihe nicht zurück');
    assert.doesNotMatch(JSON.stringify(await ruf(q, 'profil', { name: p.name })), /flamme|rekord/);
    assert.equal((await ruf(q, 'uebernehmen', { geraet: { stufen: { filiale: 1 }, flamme: { reihe: 2, rekord: 2, tage: 2, letzter: tag(0) } } })).flamme.reihe, 2);
  });
  test('App und Server rechnen gleich', async () => {
    const p = await person(), zufall = (() => { let x = 7; return (n) => (x = (x * 48271) % 2147483647) % n; })();
    let s = START; const ereignisse = [];
    for (const v of VIERTEL.slice(0, 3)) for (const g of v.gebaeude) for (const modus of ['lektion', 'wiederholung', 'profi'].slice(0, 1 + zufall(3))) {
      const w = zufall(2);
      for (let i = 0; i < w; i++) for (const richtig of [false, true]) s = weiter(s, { t: 'antwort', frage: 'x/w', richtig });
      s = weiter(s, { t: 'geschafft', lektion: g.lektion, modus }); ereignisse.push(ereignis('geschafft', { lektion: g.lektion, modus, rechnungen: 0, gerettet: w }));
    }
    for (const m of MYTHEN.slice(0, 16)) { s = weiter(s, { t: 'mythos', id: m.id, antwort: true }); ereignisse.push(ereignis('mythos', { ref: m.id })); }
    for (const g of VIERTEL[0].gebaeude.slice(0, 5)) s = weiter(s, { t: 'mission', lektion: g.lektion });
    for (const x of EREIGNISSE.slice(0, 3)) { s = weiter(s, { t: 'ereignis', id: x.id }); ereignisse.push(ereignis('ereignis', { ref: x.id })); }
    for (const x of SZENEN.slice(0, 14)) { if (!(s.stufen[x.kapitel.haus] > 0)) continue; s = weiter(s, { t: 'ereignis', id: x.id }); ereignisse.push(ereignis('ereignis', { ref: x.id })); }
    ereignisse.push(ereignis('schritte', { n: 5 }));
    for (const d of DEKO.slice(0, 6)) { s = weiter(s, { t: 'deko', id: d.id }); ereignisse.push(ereignis('deko', { ref: d.id })); }
    for (const e of ERFOLGE) { s = weiter(s, { t: 'sonder', id: e.id }); ereignisse.push(ereignis('sonder', { ref: e.id })); }
    const { stand } = await ruf(p, 'abgleichen', { ereignisse: ereignisse.filter((e) => e.t !== 'sonder' || !NICHT_MEHR.includes(e.ref)) });
    assert.ok(Object.keys(s.erfolge).length > 3); assert.equal(stand.groschen, s.groschen); assert.deepEqual(stand.stufen, s.stufen); assert.deepEqual([...stand.deko].sort(), [...s.deko].sort());
    assert.deepEqual(Object.keys(stand.erfolge).sort(), Object.keys(s.erfolge).sort());
  });
  test('Übernahme vom Gerät: nichts geht verloren, nichts zählt doppelt', async () => {
    const p = await person(), geraet = { stufen: { filiale: 3, kiosk: 1, quatsch: 3 }, deko: ['brunnen'], mythen: ['m1', 'm2', 'zz'], groschen: 137, rechnungen: 30, gerettet: 2, schritte: 1, erfolge: ['erster', 'profi', 'rechnen', 'ganz', 'zz'] };
    const a = await ruf(p, 'uebernehmen', { geraet });
    assert.deepEqual([a.groschen, a.stufen, a.deko, a.mythen.sort()], [137, { filiale: 3, kiosk: 1 }, ['brunnen'], ['m1', 'm2']]);
    assert.deepEqual(Object.keys(a.erfolge).sort(), ['erster', 'profi', 'rechnen'], 'was nicht stimmen kann, kommt nicht mit');
    const b = await ruf(p, 'uebernehmen', { geraet: { ...geraet, groschen: 99999 } });
    assert.deepEqual([b.groschen, b.stufen], [137, a.stufen]);
    const c = await ruf(p, 'uebernehmen', { geraet: { stufen: { filiale: 1, sparturm: 1 }, groschen: 40 } });
    assert.deepEqual([c.groschen, c.stufen], [177, { filiale: 3, kiosk: 1, sparturm: 1 }], 'zweites Gerät: die höhere Stufe gewinnt');
  });
  test('Übernahme lässt sich nicht für beliebig viele Groschen nutzen', async () => {
    const p = await person(); assert.equal((await ruf(p, 'uebernehmen', { geraet: { groschen: 999999 } })).groschen, 2000);
  });
});

describe('Freunde', { concurrency: 6 }, () => {
  test('abgelehnt heißt 30 Tage Ruhe', async () => {
    const [a, b] = await Promise.all([person(), person()]);
    await ruf(a, 'folgen', { wem: b.id }); await ruf(b, 'anfrage_beantworten', { wer: a.id, ja: false });
    await assert.rejects(ruf(a, 'folgen', { wem: b.id }), /spaeter_wieder/);
  });
  test('Suchen und Namen prüfen haben Grenzen', async () => {
    const p = await person();
    const r = await Promise.allSettled(Array.from({ length: 34 }, (_, i) => ruf(p, 'profil', { name: `niemand_${i}` })));
    assert.equal(r.filter((x) => x.status === 'rejected' && /zu_schnell/.test(x.reason.message)).length, 4);
  });
  test('nur feste Reaktionen, nur von Followern, nie auf sich selbst', async () => {
    const [a, b, c] = await Promise.all([person({ aktivitaet: true }), person(), person()]);
    await befreunden(b, a); await lerne(a, 'konto'); await hole(a, 'erster');
    const n = (await ruf(b, 'bahnhof')).neuigkeiten; assert.deepEqual(n.map((x) => x.art).sort(), ['erfolg', 'gebaut']);
    await ruf(b, 'reagieren', { auf: n[0].id, wie: 'stark' }); await ruf(b, 'reagieren', { auf: n[0].id, wie: 'glueckwunsch' });
    await assert.rejects(ruf(b, 'reagieren', { auf: n[0].id, wie: 'eigener Text' })); await assert.rejects(ruf(c, 'reagieren', { auf: n[0].id, wie: 'stark' }), /nicht_gefunden/); await assert.rejects(ruf(a, 'reagieren', { auf: n[0].id, wie: 'stark' }), /nicht_gefunden/);
    assert.deepEqual((await ruf(a, 'bahnhof')).reaktionen.map((x) => x.wie), ['glueckwunsch']);
  });
  test('gemeinsamer Park: alle zählen mit, jeder bekommt genau eine Belohnung', async () => {
    const [a, b, c] = await Promise.all([person(), person(), person()]);
    await assert.rejects(ruf(a, 'ziel_starten', { mit: [c.id] }), /nicht_gefunden/);
    await befreunden(b, a);
    const ziel = await ruf(a, 'ziel_starten', { mit: [b.id] }); await ruf(b, 'ziel_antworten', { ziel, ja: true });
    const vier = (p, von) => ruf(p, 'abgleichen', { ereignisse: LEKTIONEN.slice(von, von + 6).map((l) => ereignis('geschafft', { lektion: l.id, modus: 'lektion' })) });
    await vier(a, 0); assert.equal((await ruf(b, 'bahnhof')).ziele[0].geschafft, 6);
    await vier(b, 0);
    const z = (await ruf(a, 'bahnhof')).ziele[0]; assert.deepEqual([z.geschafft, z.erreicht, z.leute.length], [12, true, 2]);
    await lerne(a, LEKTIONEN[8].id);
    for (const p of [a, b]) assert.equal(sql(`select sum(amount) from public.coin_transactions where user_id = '${p.id}' and kind = 'ziel'`), '20');
  });
});
