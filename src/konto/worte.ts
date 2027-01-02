import { gebaeude } from '@/content';
import { ERFOLGE } from '@/state/erfolge';
import type { Bahnhof, Geschenk, Karte, Meldegrund, Reaktion, Quiz } from './typen';

export const REAKTION: Record<Reaktion, string> = { stark: 'Stark!', glueckwunsch: 'Glückwunsch!', schoene_stadt: 'Schöne Stadt!' };
export const GESCHENK: Record<Geschenk, string> = { blumen: 'Blumen', laterne: 'Laterne', ballon: 'Ballons', torte: 'Torte', windrad: 'Windrad', baeumchen: 'Bäumchen' };
export const GRUND: Record<Meldegrund, string> = { name: 'Unpassender Name', belaestigung: 'Belästigt mich mit Anfragen', gibt_sich_aus: 'Gibt sich als jemand anderes aus', zu_jung: 'Ist jünger als 16', anderes: 'Etwas anderes' };
/** Neuigkeit als Satzteil, zum Beispiel "hat die Bank gebaut". */
export function wasPassiert(x: { art: 'gebaut' | 'fertig' | 'erfolg'; ref: string }) {
  if (x.art === 'erfolg') return `hat das Abzeichen „${ERFOLGE.find((e) => e.id === x.ref)?.name ?? 'Neu'}“ geholt`;
  const name = gebaeude(x.ref)?.name ?? 'ein Gebäude';
  return x.art === 'gebaut' ? `hat gebaut: ${name}` : `hat fertig ausgebaut: ${name}`;
}
/** Alle, mit denen man verbunden ist, jede Person einmal: erst wen man selbst hinzugefügt hat, dann wer einen hinzugefügt hat. */
export function nachbarnAus(d: Pick<Bahnhof, 'ich_folge' | 'follower'>): { p: Karte; wartet: boolean }[] {
  const meine = d.ich_folge.map((p) => ({ p: p as Karte, wartet: p.status === 'angefragt' && !d.follower.some((x) => x.id === p.id) }));
  return [...meine, ...d.follower.filter((p) => !d.ich_folge.some((x) => x.id === p.id)).map((p) => ({ p, wartet: false }))];
}

export const quizWort = (q: Quiz) => (q.andere ? (q.gesehen ? 'Fertig' : 'Ergebnis ist da') : !q.meine ? (q.andere_fertig ? 'Wartet auf deine Antworten' : 'Du kannst antworten') : 'Die andere Person ist dran');
