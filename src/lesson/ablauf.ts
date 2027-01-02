import type { EinzelFrage, Frage, Karte, Lektion } from '@/content/typen';
import type { Angefangen, Modus, Stand } from '@/state/regeln';
import type { Erfolg } from '@/state/erfolge';
import { gebaeude, gebaeudeZuLektion, LEKTIONEN, lektion } from '@/content';

export type Schritt =
  | { typ: 'karte'; karte: Karte; lektion: string; schluessel: string }
  | { typ: 'frage'; frage: EinzelFrage; ganz: Frage; nochmal: boolean; lektion: string; schluessel: string };

export function startPlan(l: Lektion, modus: Modus): Schritt[] {
  const fragen = modus === 'lektion' ? l.fragen : modus === 'wiederholung' ? l.wiederholung : l.profi;
  const karten = modus === 'lektion' ? [...l.einstieg, ...l.erklaerung] : [];
  return [
    ...karten.map((karte, i): Schritt => ({ typ: 'karte', karte, lektion: l.id, schluessel: `k${i}` })),
    ...fragen.map((f): Schritt => ({ typ: 'frage', frage: f, ganz: f, nochmal: false, lektion: l.id, schluessel: f.id })),
  ];
}
/** Eine falsche Antwort hängt die Frage in der jeweils anderen Form hinten an, bis sie sitzt. */
export function nachAntwort(plan: Schritt[], s: Schritt, richtig: boolean): Schritt[] {
  if (richtig || s.typ !== 'frage') return plan;
  const andere = s.frage.id === s.ganz.id ? s.ganz.nochmal : s.ganz;
  return [...plan, { typ: 'frage', frage: andere, ganz: s.ganz, nochmal: true, lektion: s.lektion, schluessel: `${andere.id}-${plan.length}` }];
}
/** Stellt eine angefangene Lektion wieder her. Passt sie nicht mehr zum Inhalt, beginnt sie von vorn. */
export function planAus(l: Lektion, a: Angefangen): Schritt[] | null {
  const start = startPlan(l, a.modus), plan: Schritt[] = [];
  for (const k of a.schritte) {
    const s = start.find((x) => x.schluessel === k) ?? wiederholt(start, k);
    if (!s) return null;
    plan.push(s);
  }
  return plan.length >= start.length && a.i < plan.length ? plan : null;
}
function wiederholt(start: Schritt[], schluessel: string): Schritt | null {
  const id = schluessel.split('-')[0];
  for (const s of start) if (s.typ === 'frage') for (const frage of [s.ganz, s.ganz.nochmal]) if (frage.id === id) return { ...s, frage, nochmal: true, schluessel };
  return null;
}
export const MIX_LAENGE = 7;
/** Fragen aus allem, was schon gelernt ist. Zuerst kommt, was noch wackelt, dann bunt gemischt aus verschiedenen Lektionen. */
export function mixPlan(s: Pick<Stand, 'stufen' | 'wackler'>, saat: string): Schritt[] {
  const topf = LEKTIONEN.flatMap((l) => {
    const stufe = s.stufen[gebaeudeZuLektion(l.id)?.id ?? ''] ?? 0;
    return stufe < 1 ? [] : [...l.fragen, ...l.wiederholung, ...(stufe >= 3 ? l.profi : [])].map((f) => ({ l: l.id, f }));
  });
  const wackelt = gemischt(s.wackler, saat).map((w) => { const [l, id] = w.split('/'), x = lektion(l); return { l, f: x && [...x.fragen, ...x.wiederholung, ...x.profi].find((q) => q.id === id) }; }).filter((x): x is { l: string; f: Frage } => !!x.f).slice(0, 4);
  return ziehe(topf.filter((x) => !wackelt.some((w) => w.l === x.l && w.f.id === x.f.id)), MIX_LAENGE, saat, wackelt);
}
export const FRISCH_LAENGE = 3;
/** Eine Nachfrage: drei Fragen zu einem Gebäude. Zuerst kommt, was dort noch wackelt. */
export function frischPlan(s: Pick<Stand, 'stufen' | 'wackler'>, haus: string, saat: string): Schritt[] {
  const l = lektion(gebaeude(haus)?.lektion);
  if (!l || !(s.stufen[haus] > 0)) return [];
  const alle = [...l.fragen, ...l.wiederholung].map((f) => ({ l: l.id, f })), wackelt = alle.filter((x) => s.wackler.includes(`${l.id}/${x.f.id}`)).slice(0, FRISCH_LAENGE);
  return ziehe(alle.filter((x) => !wackelt.includes(x)), FRISCH_LAENGE, saat, wackelt);
}
/** Die Fragen einer Sonderaufgabe. */
export function sonderPlan(e: Erfolg, s: Stand, saat: string): Schritt[] {
  const p = e.pruefung;
  if (!p) return [];
  const alle = p.aus(s).flatMap((id) => lektion(gebaeude(id)?.lektion ?? '') ?? []), los = (l: Lektion, f: Frage) => ({ l: l.id, f });
  const normal = alle.flatMap((l) => [...l.fragen, ...l.wiederholung].map((f) => los(l, f)));
  // Bei Profi-Aufgaben kommt das Schwere zuerst. Reicht es noch nicht, füllt der Rest derselben Lektionen auf.
  return ziehe(normal, p.fragen, saat, p.profi ? gemischt(alle.flatMap((l) => l.profi.map((f) => los(l, f))), saat).slice(0, p.fragen) : []);
}
type Los = { l: string; f: Frage };
function ziehe(topf: Los[], laenge: number, saat: string, fest: Los[] = []): Schritt[] {
  const rest = gemischt(topf, saat), auswahl = [...fest];
  // Erst eine Frage je Lektion, danach auffüllen.
  for (const nurNeue of [true, false]) for (const x of rest) if (auswahl.length < laenge && !auswahl.includes(x) && (!nurNeue || !auswahl.some((y) => y.l === x.l))) auswahl.push(x);
  return gemischt(auswahl, saat + 'x').map(({ l, f }, i): Schritt => {
    const andere = gemischt([0, 1, 2], `${saat}${l}${f.id}`)[0] === 0; // Ab und zu gleich die zweite Form
    return { typ: 'frage', frage: andere ? f.nochmal : f, ganz: f, nochmal: false, lektion: l, schluessel: `${l}/${f.id}/${i}/${saat}` };
  });
}
/** Mischt fest nach Schlüssel: gleich beim Neuzeichnen, anders bei jedem neuen Versuch. */
export function gemischt<T>(liste: T[], schluessel: string): T[] {
  let h = 2166136261;
  for (const c of schluessel) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const zufall = () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  const o = [...liste];
  for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
  // Beim Sortieren soll nie schon die Lösung dastehen.
  if (o.length > 1 && o.every((x, i) => x === liste[i])) o.push(o.shift()!);
  return o;
}
/** Trennstellen für lange Wörter, damit sie auf schmalen Bildschirmen sauber umbrechen. */
export const silben = (t: string) => t.replace(/(\p{L}{4,})(versicherung|abrechnung|beitrag|beiträge)/gu, '$1\u00ad$2');
export const alsEuro = (n: number) => n.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
