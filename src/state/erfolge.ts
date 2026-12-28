/** Abzeichen belohnen Können, nie Dauer oder tägliches Erscheinen. Später prüft und vergibt sie der Server nach denselben Regeln. */
import { BEWOHNER, GEBAEUDE, SPIELBAR, VIERTEL } from '@/content';
import type { Farbname } from '@/content/typen';
import type { Stand } from './regeln';

export type Zeichnung = 'muenze' | 'zettel' | 'karte' | 'koffer' | 'schluessel' | 'prozent' | 'kurve' | 'globus' | 'dach' | 'daecher' | 'waage' | 'lupe' | 'zahlen' | 'haken' | 'bruecke' | 'stadt' | 'schild' | 'leute';
export interface Erfolg { id: string; name: string; text: string; farbe: Farbname; form: 'rund' | 'eckig' | 'bluete' | 'sechseck'; zeichnung: Zeichnung; stand: (s: Stand) => [number, number] }

const ab = (s: Stand, ids: string[], stufe: number) => ids.filter((id) => (s.stufen[id] ?? 0) >= stufe).length;
const alle = SPIELBAR.map((g) => g.id);
const bau = (lektion: string) => GEBAEUDE.filter((g) => g.lektion === lektion).map((g) => g.id);
const VIERTELBILD: Record<string, [Zeichnung, Farbname]> = {
  taschengeld: ['karte', 'koralle'], gehalt: ['koffer', 'gelb'], wohnung: ['schluessel', 'blau'], bank: ['prozent', 'gruen'], boerse: ['kurve', 'rosa'], wirtschaft: ['globus', 'blau'],
};
/** stand liefert [erreicht, nötig]. Damit zeigt die Übersicht auch den Weg dorthin. */
export const ERFOLGE: Erfolg[] = [
  { id: 'erster', name: 'Erster Groschen', text: 'Deine erste Lektion ist geschafft.', farbe: 'gelb', form: 'rund', zeichnung: 'muenze', stand: (s) => [ab(s, alle, 1), 1] },
  { id: 'abrechnung', name: 'Abrechnung geknackt', text: 'Du verstehst deine erste Gehaltsabrechnung.', farbe: 'gruen', form: 'eckig', zeichnung: 'zettel', stand: (s) => [ab(s, bau('gehaltsabrechnung'), 1), 1] },
  ...VIERTEL.map((v): Erfolg => ({ id: `viertel-${v.id}`, name: `${v.name} gemeistert`, text: `Alle Gebäude im Viertel ${v.name} stehen.`, farbe: VIERTELBILD[v.id]?.[1] ?? 'gelb', form: 'bluete', zeichnung: VIERTELBILD[v.id]?.[0] ?? 'stadt', stand: (s) => [ab(s, v.gebaeude.map((g) => g.id), 1), v.gebaeude.length] })),
  { id: 'profi', name: 'Oben angekommen', text: 'Der erste Groschen liegt auf einem Dach.', farbe: 'blau', form: 'sechseck', zeichnung: 'dach', stand: (s) => [ab(s, alle, 3), 1] },
  { id: 'profi-zehn', name: 'Über den Dächern', text: 'Zehn Gebäude sind ganz fertig.', farbe: 'koralle', form: 'sechseck', zeichnung: 'daecher', stand: (s) => [ab(s, alle, 3), 10] },
  { id: 'gerettet', name: 'Wackelt nicht mehr', text: 'Zehn Fragen, die erst nicht saßen, sitzen jetzt.', farbe: 'gruen', form: 'rund', zeichnung: 'waage', stand: (s) => [s.zaehler.gerettet, 10] },
  { id: 'rechnen', name: 'Rechnet selbst', text: '25 Rechenaufgaben richtig gelöst.', farbe: 'gelb', form: 'eckig', zeichnung: 'zahlen', stand: (s) => [s.zaehler.rechnungen, 25] },
  { id: 'betrug', name: 'Mich legst du nicht rein', text: 'Du erkennst Anlagebetrug, auch beim zweiten Mal.', farbe: 'koralle', form: 'eckig', zeichnung: 'schild', stand: (s) => [ab(s, bau('anlagebetrug'), 2), 1] },
  { id: 'mythen', name: 'Mythenjagd', text: '15 Geldmythen überprüft.', farbe: 'rosa', form: 'rund', zeichnung: 'lupe', stand: (s) => [Object.keys(s.mythen).length, 15] },
  { id: 'macher', name: 'Einfach gemacht', text: 'Fünf Schritte im echten Leben erledigt.', farbe: 'blau', form: 'rund', zeichnung: 'haken', stand: (s) => [Math.max(s.missionen.length, s.schritte), 5] },
  { id: 'nachbar', name: 'Gute Nachbarschaft', text: 'Zehn Mal hast du jemandem in deiner Stadt geholfen.', farbe: 'koralle', form: 'bluete', zeichnung: 'leute', stand: (s) => [BEWOHNER.reduce((n, b) => n + b.kapitel.filter((_, i) => `${b.id}-${i + 1}` in s.ereignisse).length, 0), 10] },
  { id: 'halb', name: 'Halbe Stadt', text: 'Die Hälfte aller Gebäude steht.', farbe: 'gruen', form: 'sechseck', zeichnung: 'bruecke', stand: (s) => [ab(s, alle, 1), Math.ceil(alle.length / 2)] },
  { id: 'ganz', name: 'Ganze Stadt', text: 'Alle Gebäude stehen. Alles deins.', farbe: 'gelb', form: 'sechseck', zeichnung: 'stadt', stand: (s) => [ab(s, alle, 1), alle.length] },
];
/** Aufgaben fürs echte Leben und Rechenaufgaben gibt es nicht mehr. Wer das Abzeichen dafür hat, behält es, sonst taucht es nicht auf. */
export const NICHT_MEHR = ['macher', 'rechnen'];
export const neueErfolge = (s: Stand) => ERFOLGE.filter((e) => { if (e.id in s.erfolge) return false; const [a, b] = e.stand(s); return b > 0 && a >= b; }).map((e) => e.id);
