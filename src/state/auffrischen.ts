/** Nachfragen zur richtigen Zeit: nach etwa 2, 7 und 30 Tagen, also bevor man etwas vergisst. Bleibt auf dem Gerät. Wer nicht antwortet, verliert nichts. */
import { abstand, plusTage } from './flamme';
import type { Stand } from './regeln';

export const TAGE = [2, 7, 30];
/** Je Gebäude: wann zuletzt geübt (JJJJ-M-T) und wie viele Nachfragen schon saßen. */
export type Frische = Record<string, { am: string; n: number }>;

/** Hier wurde gerade gelernt oder geübt. War eine Nachfrage dran, rückt die nächste weiter weg. Früheres Üben verschiebt sie nur. */
export function geuebtAm(f: Frische, haus: string, tag: string): Frische {
  if (!tag) return f; // Ganz alte Meldungen kennen ihren Tag nicht.
  const x = f[haus];
  if (!x) return { ...f, [haus]: { am: tag, n: 0 } };
  const d = abstand(x.am, tag);
  return x.n >= TAGE.length || d <= 0 ? f : { ...f, [haus]: { am: tag, n: d >= TAGE[x.n] ? x.n + 1 : x.n } };
}
/** Häuser aus der Zeit vor den Nachfragen oder von einem anderen Handy. Versetzt, damit nicht alle am selben Tag dran sind. */
export function mitFrische(s: Stand, tag: string): Stand {
  const neu = Object.keys(s.stufen).filter((h) => s.stufen[h] > 0 && !s.frische[h]);
  return neu.length ? { ...s, frische: { ...s.frische, ...Object.fromEntries(neu.map((h, i) => [h, { am: plusTage(tag, Math.floor(i / 2)), n: 0 }])) } } : s;
}
/** Ab wann eine Nachfrage dran ist. Leer, wenn alle schon saßen. */
const dran = (x?: Frische[string]) => (x && x.n < TAGE.length ? plusTage(x.am, TAGE[x.n]) : undefined);
/** Gebäude mit fälliger Nachfrage, das am längsten wartende zuerst. */
export function faellig(s: Pick<Stand, 'stufen' | 'frische'>, tag: string): string[] {
  return Object.keys(s.frische).map((h) => ({ h, seit: s.stufen[h] > 0 && dran(s.frische[h]) ? abstand(dran(s.frische[h])!, tag) : -1 })).filter((x) => x.seit >= 0).sort((a, b) => b.seit - a.seit).map((x) => x.h);
}
/** Der Tag der nächsten Nachfrage, für die Erinnerung. */
export const naechsteNachfrage = (s: Pick<Stand, 'stufen' | 'frische'>) => Object.keys(s.frische).filter((h) => s.stufen[h] > 0).flatMap((h) => dran(s.frische[h]) ?? []).sort((a, b) => abstand(b, a))[0];
/** Was nach einer Nachfrage kommt. */
export const danach = (x?: Frische[string]) => (!x ? '' : ['In zwei Tagen fragt noch mal jemand.', 'In etwa einer Woche fragt noch mal jemand.', 'In etwa einem Monat fragt noch mal jemand.'][x.n] ?? 'Das sitzt. Hier fragt niemand mehr nach.');
