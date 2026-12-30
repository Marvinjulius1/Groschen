import type { Gebaeude } from '@/content/typen';
import { istRechts, weit } from './stift';

type Ort = [number, number];
/**
 * Wo jemand bei seinem Haus steht und wohin er ein paar Schritte läuft, nach Bauplatz im Raster: Platz, erstes Ziel, zweites Ziel.
 * Links und rechts in der Stadt verdecken die Häuser davor verschiedene Stellen. Ein Test prüft, dass hier niemand hinter einem voll ausgebauten Haus verschwindet.
 */
const WEGE: Record<'links' | 'rechts', Record<string, [Ort, Ort, Ort]>> = {
  links: {
    '0,0': [[-0.4, 1.4], [0.4, 2], [-1, 1.4]], '1,0': [[1.4, 0], [2.2, 0.6], [1.4, -0.4]], '0,1': [[-1, 2], [-0.4, 2.8], [-1, 1.4]],
    '2,0': [[1.4, -0.9], [1.4, -0.5], [1.4, -1]], '0,2': [[-1, 3], [-0.4, 2.4], [-0.6, 3.4]], '1,1': [[0.4, 1.4], [-0.4, 1.72], [0, 2.4]],
  },
  rechts: {
    '0,0': [[1.4, 0], [2, -0.6], [1.4, 0.8]], '1,0': [[1.4, -1], [2, -0.2], [2.2, -1]], '0,1': [[-0.2, 1.4], [0.6, 2], [-0.6, 1.4]],
    '2,0': [[3.2, -1], [2.6, -0.4], [3.4, -0.6]], '0,2': [[-1, 1.4], [-0.5, 1.5], [-0.6, 1.4]], '1,1': [[0.8, 1.4], [0.2, 2], [1.6, 1.2]],
  },
};
export const wegVon = (k: number, g: Gebaeude) => WEGE[istRechts(k) ? 'rechts' : 'links'][g.platz.join()].map(weit) as [Ort, Ort, Ort];
