import type { Kontopflicht } from '@/config/konto';
import { VIERTEL } from '@/content';
import type { Stand } from '@/state/regeln';

/** Braucht diese Person jetzt ein Konto, um weiterzulernen? Wer schon angemeldet ist, wird nie aufgehalten, auch nicht ohne Internet. */
export function mussKonto(s: Pick<Stand, 'konto' | 'hatteKonto' | 'stufen'>, pflicht: Kontopflicht) {
  if (s.konto || pflicht === 'aus') return false;
  if (s.hatteKonto) return true;
  const steht = (id: string) => (s.stufen[id] ?? 0) > 0;
  return pflicht === 'nach_erster_lektion' ? Object.keys(s.stufen).some(steht) : VIERTEL.some((v) => v.gebaeude.every((g) => steht(g.id)));
}
/** Freiwillige Einladung zum Konto: nur nach dem ersten Gebäude und nach dem ersten fertigen Viertel, nie nach jeder Lektion. */
export function ladeEin(s: Pick<Stand, 'konto' | 'stufen'>, frisch: string) {
  if (s.konto || s.stufen[frisch] !== 1) return false;
  const v = VIERTEL.find((x) => x.gebaeude.some((g) => g.id === frisch)), fertig = VIERTEL.filter((x) => x.gebaeude.every((g) => s.stufen[g.id] > 0));
  return Object.values(s.stufen).filter((x) => x > 0).length === 1 || (fertig.length === 1 && fertig[0] === v);
}
