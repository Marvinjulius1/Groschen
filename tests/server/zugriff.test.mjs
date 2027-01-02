import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import test, { describe } from 'node:test';
import { AVATAR, befreunden, ereignis, hole, lerne, lies, neuerClient, person, ruf, sql } from './hilfe.mjs';

const INHALT = ['city_buildings', 'city_items', 'user_achievements', 'activities'];
const GEHEIM = ['coin_transactions', 'lesson_progress', 'learning_counts', 'privacy_settings', 'consents', 'entitlements'];
const TABELLEN = sql("select string_agg(tablename, ',') from pg_tables where schemaname = 'public'").split(',');

describe('Zugriffsregeln', { concurrency: 6 }, () => {
  test('auf jeder Tabelle ist Row Level Security an', () => {
    assert.equal(sql("select count(*) from pg_tables where schemaname in ('public', 'intern') and not rowsecurity"), '0');
  });
  test('ohne Anmeldung ist nur die Schalterliste lesbar', async () => {
    const c = neuerClient();
    for (const t of TABELLEN) { const { data } = await c.from(t).select('*').limit(1); if (t === 'app_config') assert.equal(data.length, 1); else assert.equal(data, null, t); }
    for (const f of ['mein_stand', 'bahnhof', 'meine_daten', 'konto_loeschen', 'admin_meldungen']) assert.ok((await c.rpc(f)).error, f);
  });
  test('Fremde sehen keine Inhalte privater Profile', async () => {
    const [a, b] = await Promise.all([person({ aktivitaet: true }), person()]);
    await lerne(a, 'konto');
    for (const t of [...INHALT, ...GEHEIM]) assert.deepEqual(await lies(b, t, 'user_id', a.id), [], t);
    const { data } = await b.c.from('profiles').select('id, avatar').eq('id', a.id);
    assert.deepEqual(data, []);
    const p = await ruf(b, 'profil', { name: a.name });
    assert.deepEqual(Object.keys(p).sort(), ['avatar', 'beziehung', 'folgt_mir', 'ich', 'id', 'privat', 'username']);
  });
  test('eine offene Anfrage gibt noch nichts frei', async () => {
    const [a, b] = await Promise.all([person(), person()]);
    await lerne(a, 'konto');
    assert.equal(await ruf(b, 'folgen', { wem: a.id }), 'angefragt');
    assert.deepEqual(await lies(b, 'user_achievements', 'user_id', a.id), []);
    assert.equal((await ruf(b, 'profil', { name: a.name })).stufen, undefined);
    await ruf(b, 'anfrage_beantworten', { wer: a.id, ja: true }); await ruf(b, 'anfrage_beantworten', { wer: b.id, ja: true }); // sich selbst bestätigen geht nicht
    assert.deepEqual(await lies(b, 'city_buildings', 'user_id', a.id), []);
  });
  test('bestätigte Follower sehen Stadt und Erfolge, aber nichts Geheimes', async () => {
    const [a, b] = await Promise.all([person(), person()]);
    await lerne(a, 'konto'); await hole(a, 'erster'); await befreunden(b, a);
    assert.deepEqual((await lies(b, 'user_achievements', 'user_id', a.id)).map((x) => x.achievement), ['erster']);
    const p = await ruf(b, 'profil', { name: a.name });
    assert.deepEqual([p.stufen, p.erfolge, p.beziehung], [{ filiale: 1 }, ['erster'], 'bestaetigt']);
    for (const t of GEHEIM) assert.deepEqual(await lies(b, t, 'user_id', a.id), [], t);
    assert.ok(!JSON.stringify(p).includes(a.email));
    assert.deepEqual(await lies(a, 'city_buildings', 'user_id', b.id), [], 'Folgen gilt nur in eine Richtung');
  });
  test('Stadt, Erfolge und Aktivität lassen sich einzeln abschalten', async () => {
    const [a, b] = await Promise.all([person(), person()]);
    await befreunden(b, a);
    await ruf(a, 'sichtbarkeit_aendern', { oeffentlich: false, stadt: 'niemand', erfolge: 'follower', aktivitaet: 'follower' });
    await lerne(a, 'konto'); await hole(a, 'erster');
    let p = await ruf(b, 'profil', { name: a.name });
    assert.equal(p.stufen, undefined); assert.deepEqual(p.erfolge, ['erster']);
    assert.equal((await ruf(b, 'bahnhof')).neuigkeiten.length, 2);
    await ruf(a, 'sichtbarkeit_aendern', { oeffentlich: false, stadt: 'follower', erfolge: 'niemand', aktivitaet: 'niemand' });
    p = await ruf(b, 'profil', { name: a.name });
    assert.deepEqual([p.stufen, p.erfolge, p.angeheftet], [{ filiale: 1 }, undefined, undefined]);
    assert.deepEqual((await ruf(b, 'bahnhof')).neuigkeiten, []);
  });
  test('"Alle" gibt es nur öffentlich, und privat werden zieht den Vorhang sofort zu', async () => {
    const [a, b] = await Promise.all([person(), person()]);
    await assert.rejects(ruf(a, 'sichtbarkeit_aendern', { oeffentlich: false, stadt: 'alle', erfolge: 'follower', aktivitaet: 'niemand' }), /nur_oeffentlich/);
    await ruf(a, 'sichtbarkeit_aendern', { oeffentlich: true, stadt: 'alle', erfolge: 'follower', aktivitaet: 'niemand' });
    await lerne(a, 'konto');
    let p = await ruf(b, 'profil', { name: a.name });
    assert.deepEqual([p.stufen, p.erfolge], [{ filiale: 1 }, undefined]);
    await ruf(a, 'sichtbarkeit_aendern', { oeffentlich: false, stadt: 'follower', erfolge: 'follower', aktivitaet: 'niemand' });
    p = await ruf(b, 'profil', { name: a.name });
    assert.equal(p.stufen, undefined);
  });
  test('öffentliche Profile lassen sich nicht auflisten, nur mit genauem Namen finden', async () => {
    const [a, b] = await Promise.all([person({ oeffentlich: true, aktivitaet: true }), person()]);
    await lerne(a, 'konto');
    assert.deepEqual((await b.c.from('profiles').select('id')).data, [{ id: b.id }]);
    for (const t of INHALT) assert.deepEqual((await b.c.from(t).select('user_id')).data, [], t);
    assert.deepEqual((await ruf(b, 'profil', { name: a.name })).stufen, { filiale: 1 });
    await ruf(b, 'folgen', { wem: a.id });
    assert.equal((await lies(b, 'city_buildings', 'user_id', a.id)).length, 1);
  });
  test('Blockieren wirkt sofort und in beide Richtungen', async () => {
    const [a, b] = await Promise.all([person({ oeffentlich: true, aktivitaet: true }), person({ oeffentlich: true, aktivitaet: true })]);
    await Promise.all([lerne(a, 'konto'), lerne(b, 'konto')]);
    await ruf(a, 'folgen', { wem: b.id }); await ruf(b, 'folgen', { wem: a.id });
    await ruf(a, 'blockieren', { wen: b.id });
    for (const [x, y] of [[a, b], [b, a]]) {
      for (const t of INHALT) assert.deepEqual(await lies(x, t, 'user_id', y.id), [], t);
      assert.equal(await ruf(x, 'profil', { name: y.name }), null);
      await assert.rejects(ruf(x, 'folgen', { wem: y.id }), /nicht_gefunden/);
      const bahn = await ruf(x, 'bahnhof');
      assert.deepEqual([bahn.ich_folge, bahn.follower, bahn.neuigkeiten], [[], [], []]);
    }
    assert.deepEqual(await lies(b, 'blocks', 'blocked', b.id), [], 'Blockierte erfahren nichts davon');
    assert.equal(await ruf(b, 'profil', { name: 'gibt_es_nicht_xy' }), await ruf(b, 'profil', { name: a.name }));
  });
  test('niemand schreibt an den Funktionen vorbei', async () => {
    const [a, b] = await Promise.all([person(), person()]);
    const versuche = {
      coin_transactions: { user_id: a.id, amount: 999, kind: 'stufe', ref: 'x' }, user_achievements: { user_id: a.id, achievement: 'ganz' }, entitlements: { user_id: a.id, pro_until: '2099-01-01' },
      lesson_progress: { user_id: a.id, lesson: 'konto', stage: 3 }, city_buildings: { user_id: a.id, building: 'filiale', stage: 3 }, city_items: { user_id: a.id, item: 'brunnen' },
      follows: { follower: a.id, followed: b.id, status: 'bestaetigt' }, activities: { user_id: a.id, kind: 'erfolg', ref: 'ganz' }, app_config: { key: 'x', value: 1 }, reactions: { activity: 1, user_id: a.id, kind: 'stark' }, quizzes: { starter: a.id, partner: b.id, questions: ['a', 'b', 'c', 'd', 'e'] },
      profiles: { id: a.id, username: 'neu', display_name: 'x', avatar: {} }, blocks: { blocker: b.id, blocked: a.id }, reports: { reporter: a.id, reported: b.id, reason: 'name' },
      privacy_settings: { user_id: a.id, city: 'alle' }, consents: { user_id: a.id, kind: 'regeln', version: '1' }, learning_counts: { user_id: a.id, calculations: 99 }, achievements: { id: 'x', name: 'x', description: 'x' }, goals: { owner: a.id }, goal_members: { goal: a.id, user_id: a.id }, gifts: { giver: a.id, receiver: b.id, kind: 'torte' },
    };
    assert.deepEqual(Object.keys(versuche).sort(), [...TABELLEN].sort(), 'jede Tabelle wird geprüft');
    for (const [t, zeile] of Object.entries(versuche)) {
      const k = Object.keys(zeile)[0];
      assert.equal((await a.c.from(t).insert(zeile)).error?.code, '42501', `insert ${t}`);
      assert.equal((await a.c.from(t).update(zeile).eq(k, zeile[k])).error?.code, '42501', `update ${t}`);
      assert.equal((await a.c.from(t).delete().eq(k, zeile[k])).error?.code, '42501', `delete ${t}`);
    }
    for (const [f, args] of [['buche', { u: a.id, betrag: 999, art: 'stufe', bezug: 'x' }], ['erfolge_geben', { u: a.id, leise: true }], ['stufe_geben', { u: a.id, l: 'konto', s: 3, leise: true }]]) {
      assert.ok((await a.c.rpc(f, args)).error); assert.ok((await a.c.schema('intern').rpc(f, args)).error);
    }
    assert.equal((await ruf(a, 'mein_stand')).groschen, 0);
  });
  test('Angeheftetes und Sperren sind nicht direkt lesbar', async () => {
    const a = await person();
    assert.equal((await a.c.from('profiles').select('pinned')).error?.code, '42501');
    assert.equal((await a.c.from('profiles').select('suspended')).error?.code, '42501');
  });
  test('niemand folgt sich selbst oder doppelt', async () => {
    const [a, b] = await Promise.all([person(), person({ oeffentlich: true })]);
    await assert.rejects(ruf(a, 'folgen', { wem: a.id }), /nicht_gefunden/);
    await Promise.all([1, 2, 3].map(() => ruf(a, 'folgen', { wem: b.id })));
    assert.equal(sql(`select count(*) from public.follows where follower = '${a.id}'`), '1');
    assert.throws(() => sql(`insert into public.follows values ('${a.id}', '${a.id}', 'bestaetigt')`));
  });
  test('gelöschte Konten sind in jeder Tabelle weg', async () => {
    const [a, b] = await Promise.all([person({ aktivitaet: true }), person({ aktivitaet: true })]);
    await lerne(a, 'konto'); await lerne(b, 'konto'); await hole(a, 'erster'); await befreunden(a, b); await befreunden(b, a);
    const n = (await ruf(a, 'bahnhof')).neuigkeiten[0];
    await ruf(a, 'reagieren', { auf: n.id, wie: 'stark' });
    await ruf(a, 'ziel_starten', { mit: [b.id] }); await ruf(a, 'melden', { wen: b.id, grund: 'name' });
    const c = await person(); await ruf(a, 'blockieren', { wen: c.id });
    await ruf(a, 'konto_loeschen');
    const spalten = sql("select string_agg(format('select count(*) from %I.%I where %I = ''ID''', n.nspname, c.relname, a.attname), ' union all ') from pg_attribute a join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace where n.nspname in ('public', 'intern', 'auth') and c.relkind = 'r' and a.atttypid = 'uuid'::regtype and a.attnum > 0 and a.attname in ('id', 'user_id', 'owner', 'follower', 'followed', 'blocker', 'blocked', 'reporter', 'reported')");
    assert.equal(sql(`select coalesce(sum(count), 0) from (${spalten.replaceAll('ID', a.id)}) x`), '0');
    assert.equal(sql(`select count(*) from auth.users where email = '${a.email}'`), '0');
    assert.equal((await ruf(b, 'bahnhof')).reaktionen.length, 0);
    await assert.rejects(ruf(a, 'abgleichen', { ereignisse: [ereignis('mix')] }), 'das alte Token kann nichts mehr');
    await assert.rejects(ruf(a, 'konto_anlegen', { name: a.name, avatar: AVATAR, oeffentlich: false, aktivitaet: false, mindestens_16: true, regeln: '2026-12-27' }));
  });
  test('Datenexport enthält die eigenen Daten und keine fremden Kennungen', async () => {
    const [a, b] = await Promise.all([person(), person()]);
    await lerne(a, 'konto'); await befreunden(a, b);
    const d = await ruf(a, 'meine_daten');
    assert.equal(d.email, a.email); assert.equal(d.lektionen.length, 1); assert.equal(d.ich_folge[0].name, b.name);
    assert.ok(!JSON.stringify(d).includes(b.id)); assert.ok(!JSON.stringify(d).includes(b.email));
  });
  test('gesperrte Konten sind unsichtbar und können niemandem folgen, lernen geht weiter', async () => {
    const [a, b] = await Promise.all([person({ oeffentlich: true }), person({ oeffentlich: true })]);
    sql(`update public.profiles set suspended = true where id = '${a.id}'`);
    assert.equal(await ruf(b, 'profil', { name: a.name }), null);
    await assert.rejects(ruf(a, 'folgen', { wem: b.id }), /gesperrt/);
    assert.deepEqual(await lies(a, 'city_buildings', 'user_id', b.id), []);
    assert.equal((await lerne(a, 'konto')).stand.groschen, 40);
  });
  test('Meldungen sieht nur, wer Admin ist und den zweiten Faktor hat', async () => {
    const [a, b, chef] = await Promise.all([person(), person(), person()]);
    await ruf(a, 'melden', { wen: b.id, grund: 'name' }); await ruf(a, 'melden', { wen: b.id, grund: 'name' });
    assert.equal(sql(`select count(*) from public.reports where reported = '${b.id}'`), '1');
    await assert.rejects(ruf(a, 'admin_meldungen'), /verboten/);
    assert.equal((await a.c.from('reports').select('*')).error?.code, '42501');
    sql(`insert into intern.admins values ('${chef.id}')`);
    await assert.rejects(ruf(chef, 'admin_meldungen'), /zweiter_faktor/);
    const { data: f } = await chef.c.auth.mfa.enroll({ factorType: 'totp' });
    const { createHmac } = await import('node:crypto');
    const bits = [...f.totp.secret].map((z) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(z).toString(2).padStart(5, '0')).join('');
    const key = Buffer.from(bits.match(/.{8}/g).map((x) => parseInt(x, 2))), zeit = Buffer.alloc(8); zeit.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
    const h = createHmac('sha1', key).update(zeit).digest(), o = h[19] & 15;
    const { error } = await chef.c.auth.mfa.challengeAndVerify({ factorId: f.id, code: String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, '0') });
    assert.equal(error, null);
    const m = (await ruf(chef, 'admin_meldungen')).find((x) => x.username === b.name);
    assert.ok(m); assert.equal(m.melder, undefined);
    await ruf(chef, 'admin_entscheiden', { meldung: m.id, wie: 'name_zurueckgesetzt' });
    assert.match((await ruf(b, 'mein_stand')).username, /^gast/);
  });
});
