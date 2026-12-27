import S from '@/content/sprueche.json';
import { gemischt } from './ablauf';

export { S as SPRUECHE };
export type Lage = 'richtig' | 'gerechnet' | 'falsch' | 'nochmalRichtig';
/** Der n-te Satz einer gemischten Liste. So wiederholt sich keiner, bevor alle dran waren. */
export const spruch = (lage: Lage, n: number, start: string) => { const l = gemischt(S[lage], start + lage); return l[n % l.length]; };
export const fertigSpruch = (art: keyof typeof S.fertig, zufall = Math.random()) => S.fertig[art][Math.floor(zufall * S.fertig[art].length)];
