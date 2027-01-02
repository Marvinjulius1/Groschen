/** Freiwillige Erinnerungen. Hier steht nur, wann welche kommt. Verschickt wird sie vom Handy selbst, ganz ohne Server. */
import { abstand } from './flamme';
import type { Stand } from './regeln';

/** So oft meldet sich Groschen, wenn niemand die App öffnet. Danach ist Ruhe, bis man von selbst wiederkommt. */
export const HOECHSTENS = 5;
export const VORSCHLAEGE: [string, string][] = [['Morgen', '07:30'], ['Mittag', '12:30'], ['Nachmittag', '16:30'], ['Abend', '19:00']];
const SPRUECHE: [string, string][] = [
  ['Am Bauplatz wartet jemand.', 'Eine kurze Lektion, dann steht das nächste Haus.'],
  ['Lust auf fünf Minuten Stadt?', 'Deine nächste Lektion ist bereit.'],
  ['Deine Stadt hat noch Platz.', 'Wenn es gerade passt, bauen wir weiter.'],
  ['Kurz was Neues lernen?', 'Ein Gedanke pro Bildschirm, mehr nicht.'],
  ['Ich bin dann mal am Brunnen.', 'Komm vorbei, wann du magst. Hier bleibt alles stehen.'],
];
const NACHFRAGE: [string, string] = ['Weißt du das noch?', 'In deiner Stadt hat jemand eine kurze Frage an dich.'];
const ALLES_DA: [string, string][] = [
  ['Deine Stadt läuft rund.', 'Lust auf eine kurze Übungsrunde?'],
  ['Weißt du es noch?', 'Ein paar Fragen quer durch die Stadt.'],
  ['Ich bin dann mal am Brunnen.', 'Komm vorbei, wann du magst. Hier bleibt alles stehen.'],
];
/** Uhrzeit um so viele Minuten verschieben, über Mitternacht hinweg. */
export function verschoben(uhrzeit: string, minuten: number) {
  const [h, m] = uhrzeit.split(':').map(Number), n = (((h * 60 + m + minuten) % 1440) + 1440) % 1440;
  return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
}
export interface Erinnerung { am: Date; titel: string; text: string }
/** Die nächsten Erinnerungen. fragtAb: ab diesem Tag hat jemand eine Nachfrage, das steht dann einmal drin. Wer heute schon gelernt hat, hört heute nichts mehr. */
export function plane(uhrzeit: string | null | undefined, jetzt: Date, heuteGelernt: boolean, allesDa: boolean, fragtAb?: string): Erinnerung[] {
  let gefragt = !fragtAb;
  if (!uhrzeit || !/^([01]\d|2[0-3]):[0-5]\d$/.test(uhrzeit)) return [];
  const [h, m] = uhrzeit.split(':').map(Number), aus: Erinnerung[] = [], texte = allesDa ? ALLES_DA : SPRUECHE;
  for (let t = heuteGelernt ? 1 : 0; aus.length < HOECHSTENS; t++) {
    const am = new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate() + t, h, m);
    if (am.getTime() - jetzt.getTime() < 60000) continue;
    const fragt = !gefragt && abstand(fragtAb!, `${am.getFullYear()}-${am.getMonth() + 1}-${am.getDate()}`) >= 0;
    if (fragt) gefragt = true;
    const [titel, text] = fragt ? NACHFRAGE : texte[(am.getDate() + am.getMonth()) % texte.length];
    aus.push({ am, titel, text });
  }
  return aus;
}
/** Ab dem zweiten Lerntag fragen wir genau einmal, ob eine Erinnerung hilft. */
export const fragtNach = (s: Stand) => s.flamme.tage >= 2 && !s.einstellungen.erinnerung && !s.einstellungen.erinnerungGefragt;
