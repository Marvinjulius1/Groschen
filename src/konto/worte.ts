import { gebaeude } from '@/content';
import { ERFOLGE } from '@/state/erfolge';
import type { Meldegrund, Reaktion } from './typen';

export const REAKTION: Record<Reaktion, string> = { stark: 'Stark!', glueckwunsch: 'Glückwunsch!', schoene_stadt: 'Schöne Stadt!' };
export const GRUND: Record<Meldegrund, string> = { name: 'Unpassender Name', belaestigung: 'Belästigt mich mit Anfragen', gibt_sich_aus: 'Gibt sich als jemand anderes aus', zu_jung: 'Ist jünger als 16', anderes: 'Etwas anderes' };
/** Neuigkeit als Satzteil, zum Beispiel "hat die Bank gebaut". */
export function wasPassiert(x: { art: 'gebaut' | 'fertig' | 'erfolg'; ref: string }) {
  if (x.art === 'erfolg') return `hat das Abzeichen „${ERFOLGE.find((e) => e.id === x.ref)?.name ?? 'Neu'}“ geholt`;
  const name = gebaeude(x.ref)?.name ?? 'ein Gebäude';
  return x.art === 'gebaut' ? `hat gebaut: ${name}` : `hat fertig ausgebaut: ${name}`;
}
