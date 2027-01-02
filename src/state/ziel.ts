/** „Was steht bei dir an?“ Das Ziel bestimmt nur, welches Viertel zuerst drankommt. Gesperrt wird dadurch nichts, und es bleibt auf dem Gerät. */
import { PRO_OFFEN } from '@/config/marke';
import { SPIELBAR, VIERTEL } from '@/content';
import type { Stand } from './regeln';

export type Ziel = 'gehalt' | 'wohnung' | 'boerse' | 'alles';
export const ZIELE: { id: Ziel; name: string; text: string }[] = [
  { id: 'gehalt', name: 'Erstes Gehalt', text: 'Ausbildung, Job oder Minijob' },
  { id: 'wohnung', name: 'Ausziehen', text: 'Eigene Wohnung oder WG' },
  { id: 'boerse', name: 'Investieren', text: 'Aktien, ETFs und Risiko verstehen' },
  { id: 'alles', name: 'Mehr wissen', text: 'Einfach von vorn, Schritt für Schritt' },
];
/** Das Viertel, mit dem es losgeht. Solange die Börse zu Pro gehört und zu ist, führt die Bank dorthin. */
export const startViertel = (ziel?: Ziel) => {
  const v = VIERTEL.find((x) => x.id === ziel);
  return !v ? VIERTEL[0] : v.pro && !PRO_OFFEN ? VIERTEL.find((x) => x.id === 'bank')! : v;
};
/** Alle Gebäude in der Reihenfolge, in der sie vorgeschlagen werden. */
export const inReihe = (ziel?: Ziel) => { const v = startViertel(ziel); return v === VIERTEL[0] ? SPIELBAR : [...SPIELBAR.filter((g) => g.viertel.id === v.id), ...SPIELBAR.filter((g) => g.viertel.id !== v.id)]; };
type Teil = Pick<Stand, 'stufen'> & { einstellungen?: Pick<Stand['einstellungen'], 'ziel'> };
/** Das nächste Haus, das noch fehlt. Leer, wenn alles steht. */
export const naechstesHaus = (s: Teil) => inReihe(s.einstellungen?.ziel).find((g) => !(s.stufen[g.id] > 0));
/** Wo es gerade weitergeht: erst das Angefangene, dann das nächste Haus. */
export const weiterBei = (s: Teil & Pick<Stand, 'angefangen'>) => (s.angefangen && SPIELBAR.find((g) => g.lektion === s.angefangen!.lektion)) || naechstesHaus(s) || SPIELBAR[0];
