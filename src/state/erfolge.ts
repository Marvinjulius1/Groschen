/**
 * Abzeichen belohnen Können, nie Dauer oder tägliches Erscheinen.
 * Erst gilt eine Voraussetzung, dann holt man sich das Abzeichen mit einer Sonderaufgabe. Der Server prüft die Voraussetzung nach denselben Regeln.
 */
import { BEWOHNER, GEBAEUDE, SPIELBAR, VIERTEL } from '@/content';
import type { Farbname } from '@/content/typen';
import type { Stand } from './regeln';

/** Eine kleine Prüfung: so viele Fragen, so viele davon müssen beim ersten Versuch sitzen. Man kann sie beliebig oft versuchen. */
export interface Pruefung { fragen: number; noetig: number; /** Nur die schweren Fragen aus den Profi-Aufgaben. */ profi?: boolean; /** Aus diesen Gebäuden kommen die Fragen. */ aus: (s: Stand) => string[] }

export type Zeichnung = 'muenze' | 'zettel' | 'karte' | 'koffer' | 'schluessel' | 'prozent' | 'kurve' | 'globus' | 'dach' | 'daecher' | 'waage' | 'lupe' | 'zahlen' | 'haken' | 'bruecke' | 'stadt' | 'schild' | 'leute';
export interface Erfolg { id: string; name: string; text: string; farbe: Farbname; form: 'rund' | 'eckig' | 'bluete' | 'sechseck' | 'wappen'; zeichnung: Zeichnung;
  /** Was man dafür tun muss. */ aufgabe: string; /** Was vorher nötig ist, als Satz. */ vorher: string; /** Ohne Prüfung zählt die Tat selbst, und das Abzeichen kommt von allein. */ pruefung?: Pruefung; /** 1 bis 3, sichtbar als Punkte. */ rang: 1 | 2 | 3;
  stand: (s: Stand) => [number, number] }

const ab = (s: Stand, ids: string[], stufe: number) => ids.filter((id) => (s.stufen[id] ?? 0) >= stufe).length;
const alle = SPIELBAR.map((g) => g.id);
const bau = (lektion: string) => GEBAEUDE.filter((g) => g.lektion === lektion).map((g) => g.id);
const VIERTELBILD: Record<string, [Zeichnung, Farbname]> = {
  taschengeld: ['karte', 'koralle'], gehalt: ['koffer', 'gelb'], wohnung: ['schluessel', 'blau'], bank: ['prozent', 'gruen'], boerse: ['kurve', 'rosa'], wirtschaft: ['globus', 'blau'],
};
const steht = (s: Stand, ids: string[], stufe = 1) => ids.filter((id) => (s.stufen[id] ?? 0) >= stufe);
/** stand liefert [erreicht, nötig] für die Voraussetzung. Damit zeigt die Übersicht auch den Weg dorthin. */
export const ERFOLGE: Erfolg[] = [
  { id: 'erster', name: 'Erster Groschen', text: 'Der erste Groschen ist gefallen.', farbe: 'gelb', form: 'rund', zeichnung: 'muenze', rang: 1, vorher: 'Schaff deine erste Lektion.', aufgabe: 'Drei Fragen, alle beim ersten Versuch.', pruefung: { fragen: 3, noetig: 3, aus: (s) => steht(s, alle) }, stand: (s) => [ab(s, alle, 1), 1] },
  { id: 'abrechnung', name: 'Abrechnung geknackt', text: 'Du verstehst deine erste Gehaltsabrechnung.', farbe: 'gruen', form: 'eckig', zeichnung: 'zettel', rang: 1, vorher: 'Bau das Lohnbüro.', aufgabe: 'Fünf Fragen zur Gehaltsabrechnung, höchstens ein Fehler.', pruefung: { fragen: 5, noetig: 4, aus: () => bau('gehaltsabrechnung') }, stand: (s) => [ab(s, bau('gehaltsabrechnung'), 1), 1] },
  ...VIERTEL.map((v): Erfolg => ({ id: `viertel-${v.id}`, name: `${v.name} gemeistert`, text: `Das Wappen für ${v.name}. Hier macht dir niemand etwas vor.`, farbe: VIERTELBILD[v.id]?.[1] ?? 'gelb', form: 'wappen', zeichnung: VIERTELBILD[v.id]?.[0] ?? 'stadt', rang: 2, vorher: `Bau alle Gebäude in ${v.name}.`, aufgabe: 'Acht Fragen quer durchs Viertel, höchstens ein Fehler.', pruefung: { fragen: 8, noetig: 7, aus: () => v.gebaeude.map((g) => g.id) }, stand: (s) => [ab(s, v.gebaeude.map((g) => g.id), 1), v.gebaeude.length] })),
  { id: 'profi', name: 'Oben angekommen', text: 'Du kannst auch die schweren Fragen.', farbe: 'blau', form: 'sechseck', zeichnung: 'dach', rang: 2, vorher: 'Bau ein Gebäude ganz aus.', aufgabe: 'Fünf Profi-Fragen, höchstens ein Fehler.', pruefung: { fragen: 5, noetig: 4, profi: true, aus: (s) => steht(s, alle, 3) }, stand: (s) => [ab(s, alle, 3), 1] },
  { id: 'profi-zehn', name: 'Über den Dächern', text: 'Zehn Themen, und du stehst bei allen drüber.', farbe: 'koralle', form: 'sechseck', zeichnung: 'daecher', rang: 3, vorher: 'Bau zehn Gebäude ganz aus.', aufgabe: 'Zehn Profi-Fragen, höchstens ein Fehler.', pruefung: { fragen: 10, noetig: 9, profi: true, aus: (s) => steht(s, alle, 3) }, stand: (s) => [ab(s, alle, 3), 10] },
  { id: 'gerettet', name: 'Wackelt nicht mehr', text: 'Was erst nicht saß, sitzt jetzt.', farbe: 'gruen', form: 'rund', zeichnung: 'waage', rang: 2, vorher: '', aufgabe: 'Beantworte zehn Fragen richtig, die vorher gewackelt haben. Sie kommen beim Üben von allein dran.', stand: (s) => [s.zaehler.gerettet, 10] },
  { id: 'rechnen', name: 'Rechnet selbst', text: '25 Rechenaufgaben richtig gelöst.', farbe: 'gelb', form: 'eckig', zeichnung: 'zahlen', rang: 1, vorher: '', aufgabe: '', stand: () => [0, 1] },
  { id: 'betrug', name: 'Mich legst du nicht rein', text: 'Du erkennst Anlagebetrug, bevor er dich Geld kostet.', farbe: 'koralle', form: 'eckig', zeichnung: 'schild', rang: 3, vorher: 'Schaff die Wiederholung zum Anlagebetrug.', aufgabe: 'Fünf Fragen zu Anlagebetrug, alle beim ersten Versuch.', pruefung: { fragen: 5, noetig: 5, aus: () => bau('anlagebetrug') }, stand: (s) => [ab(s, bau('anlagebetrug'), 2), 1] },
  { id: 'mythen', name: 'Mythenjagd', text: '15 Geldmythen überprüft.', farbe: 'rosa', form: 'rund', zeichnung: 'lupe', rang: 1, vorher: '', aufgabe: '', stand: () => [0, 1] },
  { id: 'macher', name: 'Einfach gemacht', text: 'Fünf Schritte im echten Leben erledigt.', farbe: 'blau', form: 'rund', zeichnung: 'haken', rang: 1, vorher: '', aufgabe: '', stand: () => [0, 1] },
  { id: 'nachbar', name: 'Gute Nachbarschaft', text: 'In deiner Stadt fragt man dich.', farbe: 'koralle', form: 'bluete', zeichnung: 'leute', rang: 2, vorher: '', aufgabe: 'Hilf zehn Mal jemandem in deiner Stadt. Tippe dafür auf die Sprechblasen.', stand: (s) => [BEWOHNER.reduce((n, b) => n + b.kapitel.filter((_, i) => `${b.id}-${i + 1}` in s.ereignisse).length, 0), 10] },
  { id: 'halb', name: 'Halbe Stadt', text: 'Die Hälfte der Stadt steht, und du weißt, warum.', farbe: 'gruen', form: 'sechseck', zeichnung: 'bruecke', rang: 2, vorher: 'Bau die Hälfte aller Gebäude.', aufgabe: 'Acht Fragen quer durch deine Stadt, höchstens ein Fehler.', pruefung: { fragen: 8, noetig: 7, aus: (s) => steht(s, alle) }, stand: (s) => [ab(s, alle, 1), Math.ceil(alle.length / 2)] },
  { id: 'ganz', name: 'Ganze Stadt', text: 'Alles gebaut, alles verstanden.', farbe: 'gelb', form: 'sechseck', zeichnung: 'stadt', rang: 3, vorher: 'Bau alle Gebäude.', aufgabe: 'Zwölf Fragen aus allen Vierteln, höchstens ein Fehler.', pruefung: { fragen: 12, noetig: 11, aus: () => alle }, stand: (s) => [ab(s, alle, 1), alle.length] },
];
/** Diese Abzeichen gibt es nicht mehr neu. Wer eins hat, behält es, sonst taucht es nicht auf. */
export const NICHT_MEHR = ['macher', 'rechnen', 'mythen'];
const erfuellt = (e: Erfolg, s: Stand) => { const [a, b] = e.stand(s); return b > 0 && a >= b; };
/** Die Sonderaufgabe ist frei: Voraussetzung erfüllt, Abzeichen noch nicht geholt. */
export const istFrei = (e: Erfolg, s: Stand) => !!e.pruefung && !(e.id in s.erfolge) && erfuellt(e, s);
export const freieAufgaben = (s: Stand) => ERFOLGE.filter((e) => istFrei(e, s));
/** Abzeichen ohne Prüfung kommen von allein, sobald die Tat geschafft ist. */
export const neueErfolge = (s: Stand) => ERFOLGE.filter((e) => !e.pruefung && !NICHT_MEHR.includes(e.id) && !(e.id in s.erfolge) && erfuellt(e, s)).map((e) => e.id);
