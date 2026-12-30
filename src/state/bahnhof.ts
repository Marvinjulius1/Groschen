/** Der eigene Bahnhof: Stufe aus den Käufen, Scheine aus dem Gelernten. Der Server rechnet genauso (intern.scheine). */
import { SCHEIN_UEBEN, SCHEINE } from '@/config/spiel';
import { BAHNHOF_STUFEN, BAHNHOF_TEILE } from '@/content';

/** Was zum Zeichnen nötig ist. */
export interface BahnhofBau { stufe: number; dach: string; zug: string; schmuck: string[] }
export const bahnhofStufe = (deko: string[]) => { let n = 1; while (deko.includes(`bahnhof-${n + 1}`)) n++; return n; };
export const stufeVon = (n: number) => BAHNHOF_STUFEN[Math.min(BAHNHOF_STUFEN.length, Math.max(1, n)) - 1];
const farbe = (zeigt: string[], gruppe: 'dach' | 'zug', sonst: string) => BAHNHOF_TEILE.find((t) => t.gruppe === gruppe && zeigt.includes(t.id))?.farbe ?? sonst;
export const bahnhofBau = (stufe: number, zeigt: string[]): BahnhofBau => ({ stufe, dach: farbe(zeigt, 'dach', '#ff5c49'), zug: farbe(zeigt, 'zug', '#0a55f5'), schmuck: zeigt.filter((x) => BAHNHOF_TEILE.some((t) => t.id === x && t.gruppe === 'platz')) });
/** Stellt etwas auf. Bei Dach und Zug gilt immer nur eine Farbe. */
export const aufgestellt = (zeigt: string[], id: string) => { const g = BAHNHOF_TEILE.find((t) => t.id === id)?.gruppe; return [...zeigt.filter((x) => x !== id && (g === 'platz' || BAHNHOF_TEILE.find((t) => t.id === x)?.gruppe !== g)), id]; };

interface Quelle { stufen: Record<string, number>; deko: string[]; uebungstage: number }
export const scheineVerdient = (s: Quelle) => Object.values(s.stufen).reduce((n, x) => n + SCHEINE.slice(0, x).reduce((a: number, b) => a + b, 0), 0) + s.uebungstage * SCHEIN_UEBEN;
export const scheine = (s: Quelle) => scheineVerdient(s) - BAHNHOF_STUFEN.reduce((n, x) => n + (s.deko.includes(x.id) ? x.scheine : 0), 0);
/** Die nächste Stufe, falls es noch eine gibt. */
export const naechsteStufe = (s: Quelle) => BAHNHOF_STUFEN[bahnhofStufe(s.deko)] as (typeof BAHNHOF_STUFEN)[number] | undefined;
export const kannAusbauen = (s: Quelle) => { const n = naechsteStufe(s); return !!n && scheine(s) >= n.scheine; };
