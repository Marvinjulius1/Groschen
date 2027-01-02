/**
 * Überträgt Lektionen, Deko, Mythen und Abzeichen in eine Migration, damit der Server sie kennt.
 * npm run katalog          schreibt eine neue Migration, falls sich etwas geändert hat
 * npm run katalog -- --pruefen   prüft nur
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { BAHNHOF_STUFEN, BAHNHOF_TEILE, DEKO, EREIGNISSE, GEBAEUDE, LEUCHTEN, MYTHEN, OUTFITS, SELTENES } from '../src/content/index.ts';
import { QUIZ } from '../src/lesson/quiz.ts';
import { SZENEN } from '../src/lesson/nachbarn.ts';
import { ERFOLGE } from '../src/state/erfolge.ts';

const ordner = new URL('../supabase/migrations/', import.meta.url);
const t = (s) => `'${String(s).replaceAll("'", "''")}'`;
const zeilen = (l) => l.map((z) => `  (${z.join(', ')})`).join(',\n');
export const sql = `-- Automatisch erzeugt mit "npm run katalog". Nicht von Hand ändern.
insert into intern.lektionen (id, gebaeude, viertel, pro) values
${zeilen(GEBAEUDE.filter((g) => g.lektion).map((g) => [t(g.lektion), t(g.id), t(g.viertel.id), !!g.viertel.pro]))}
on conflict (id) do update set gebaeude = excluded.gebaeude, viertel = excluded.viertel, pro = excluded.pro;
insert into intern.deko (id, preis, pro, viertel, haus) values
${zeilen([...DEKO.map((d) => [t(d.id), d.preis, !!d.pro, t(d.viertel), d.haus ? t(d.haus) : 'null']), ...[...OUTFITS.filter((o) => !o.scheine), ...SELTENES].map((o) => [t(o.id), o.preis, false, 'null', 'null'])])}
on conflict (id) do update set preis = excluded.preis, pro = excluded.pro, viertel = excluded.viertel, haus = excluded.haus;
insert into intern.deko (id, preis, pro, ab, scheine, gebaeude) values
${zeilen([...BAHNHOF_STUFEN.slice(1).map((x, i) => [t(x.id), 0, false, i + 1, x.scheine, x.gebaeude]), ...BAHNHOF_TEILE.map((x) => [t(x.id), x.preis, false, x.ab, x.scheine ?? 0, 0])])}
on conflict (id) do update set preis = excluded.preis, ab = excluded.ab, scheine = excluded.scheine, gebaeude = excluded.gebaeude;
insert into intern.deko (id, preis, pro, viertel, ab, scheine) values
${zeilen([...OUTFITS.filter((o) => o.scheine).map((o) => [t(o.id), 0, false, 'null', 1, o.scheine]), ...LEUCHTEN.map((x) => [t(x.id), 0, false, t(x.viertel), 1, x.scheine])])}
on conflict (id) do update set preis = excluded.preis, viertel = excluded.viertel, ab = excluded.ab, scheine = excluded.scheine;
insert into intern.mythen (id) values
${zeilen(MYTHEN.map((m) => [t(m.id)]))}
on conflict do nothing;
insert into intern.ereignisse (id, haus) values
${zeilen([...EREIGNISSE.map((e) => [t(e.id), 'null']), ...SZENEN.map((x) => [t(x.id), t(x.kapitel.haus)])])}
on conflict (id) do update set haus = excluded.haus;
delete from intern.quizfragen;
insert into intern.quizfragen (frage, lektion, stamm, antworten) values
${zeilen(QUIZ.map((q) => [t(q.id), t(q.lektion), t(q.stamm), q.frage.antworten.length]))};
insert into public.achievements (id, name, description) values
${zeilen(ERFOLGE.map((e) => [t(e.id), t(e.name), t(e.text)]))}
on conflict (id) do update set name = excluded.name, description = excluded.description;
`;
const letzte = readdirSync(ordner).filter((f) => f.endsWith('_katalog.sql')).sort().at(-1);
const aktuell = !!letzte && readFileSync(new URL(letzte, ordner), 'utf8') === sql;
if (process.argv.includes('--pruefen')) {
  if (!aktuell) { console.error('✗ Der Katalog des Servers ist veraltet. Bitte "npm run katalog" ausführen.'); process.exit(1); }
  console.log('Katalog des Servers ist aktuell.');
} else if (aktuell) console.log('Keine Änderung.');
else {
  const name = `${new Date().toISOString().replace(/\D/g, '').slice(0, 14)}_katalog.sql`;
  writeFileSync(new URL(name, ordner), sql);
  console.log(`Neu: supabase/migrations/${name}`);
}
