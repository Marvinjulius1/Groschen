import type { EinzelFrage, Frage, Karte, Lektion } from '@/content/typen';
import type { Modus } from '@/state/stand';

export type Schritt =
  | { typ: 'karte'; karte: Karte; schluessel: string }
  | { typ: 'frage'; frage: EinzelFrage; ganz: Frage; nochmal: boolean; schluessel: string };

export function startPlan(l: Lektion, modus: Modus): Schritt[] {
  const fragen = modus === 'lektion' ? l.fragen : modus === 'wiederholung' ? l.wiederholung : l.profi;
  const karten = modus === 'lektion' ? [...l.einstieg, ...l.erklaerung] : [];
  return [
    ...karten.map((karte, i): Schritt => ({ typ: 'karte', karte, schluessel: `k${i}` })),
    ...fragen.map((f): Schritt => ({ typ: 'frage', frage: f, ganz: f, nochmal: false, schluessel: f.id })),
  ];
}
/** Eine falsche Antwort hängt die Frage in der jeweils anderen Form hinten an, bis sie sitzt. */
export function nachAntwort(plan: Schritt[], s: Schritt, richtig: boolean): Schritt[] {
  if (richtig || s.typ !== 'frage') return plan;
  const andere = s.frage.id === s.ganz.id ? s.ganz.nochmal : s.ganz;
  return [...plan, { typ: 'frage', frage: andere, ganz: s.ganz, nochmal: true, schluessel: `${andere.id}-${plan.length}` }];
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
export const alsZahl = (t: string) => Number(t.replace(/\./g, '').replace(',', '.'));
export const alsEuro = (n: number) => n.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
