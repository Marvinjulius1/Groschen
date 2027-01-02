/** Der eigene Bahnhof: Stufe aus den Käufen, Scheine aus dem Erreichten. Der Server rechnet genauso (intern.scheine). */
import { SCHEINE } from '@/config/spiel';
import { BAHNHOF_STUFEN, BAHNHOF_TEILE, LEUCHTEN, OUTFITS, VIERTEL } from '@/content';

/** Was zum Zeichnen nötig ist. */
export interface BahnhofBau { stufe: number; dach: string; zug: string; stil: string; schmuck: string[]; /** Was Nachbarn dagelassen haben. */ geschenke?: readonly string[] }
export const bahnhofStufe = (deko: string[]) => { let n = 1; while (deko.includes(`bahnhof-${n + 1}`)) n++; return n; };
export const stufeVon = (n: number) => BAHNHOF_STUFEN[Math.min(BAHNHOF_STUFEN.length, Math.max(1, n)) - 1];
const farbe = (zeigt: string[], gruppe: 'dach' | 'zug' | 'stil', sonst: string) => BAHNHOF_TEILE.find((t) => t.gruppe === gruppe && zeigt.includes(t.id))?.farbe ?? sonst;
export const bahnhofBau = (stufe: number, zeigt: string[], geschenke?: readonly string[]): BahnhofBau => ({ stufe, geschenke, dach: farbe(zeigt, 'dach', '#ff5c49'), zug: farbe(zeigt, 'zug', '#0a55f5'), stil: farbe(zeigt, 'stil', ''), schmuck: zeigt.filter((x) => BAHNHOF_TEILE.some((t) => t.id === x && t.gruppe === 'platz')) });
/** Stellt etwas auf. Bei Dach, Zug und Stil gilt immer nur eins. */
export const aufgestellt = (zeigt: string[], id: string) => { const g = BAHNHOF_TEILE.find((t) => t.id === id)?.gruppe; return [...zeigt.filter((x) => x !== id && (g === 'platz' || BAHNHOF_TEILE.find((t) => t.id === x)?.gruppe !== g)), id]; };

interface Quelle { stufen: Record<string, number>; deko: string[]; erfolge: Record<string, string>; /** Lerntage je Woche, siehe mitLerntag. */ lernwochen: Record<string, number>; /** Aus der Zeit, als es Scheine noch für jede Lektion gab. */ gutschrift: number }
/** Der Montag der Woche, in der dieser Tag liegt. Tage als Jahr-Monat-Tag ohne führende Nullen. */
export const montag = (tag: string) => { const [j, m, t] = tag.split('-').map(Number), d = new Date(j, m - 1, t, 12); d.setDate(t - ((d.getDay() + 6) % 7)); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
/** Merkt sich einen Lerntag. Der Schlüssel ist der Montag, der Wert hat je Wochentag ein Bit (Montag 1, Dienstag 2, ...). So zählt jeder Tag nur einmal, egal wie viel man lernt und wie oft abgeglichen wird. */
export const mitLerntag = (wochen: Record<string, number>, tag: string) => {
  if (!tag) return wochen;
  const [j, m, t] = tag.split('-').map(Number), w = montag(tag), bit = 1 << ((new Date(j, m - 1, t, 12).getDay() + 6) % 7);
  return (wochen[w] ?? 0) & bit ? wochen : { ...wochen, [w]: (wochen[w] ?? 0) | bit };
};
/** So viele Lerntage hat die Woche, in der dieser Tag liegt. */
export const lerntageIn = (wochen: Record<string, number>, tag: string) => tageAus(wochen[montag(tag)] ?? 0);
const tageAus = (bits: number) => [0, 1, 2, 3, 4, 5, 6].filter((i) => bits & (1 << i)).length;
export const volleWochen = (wochen: Record<string, number>) => Object.values(wochen).filter((b) => tageAus(b) >= SCHEINE.tage).length;
export const gebaut = (stufen: Record<string, number>) => Object.values(stufen).filter((x) => x > 0).length;
/** So viele Viertel haben überall mindestens diese Stufe. */
export const viertelMit = (stufen: Record<string, number>, ab: number) => VIERTEL.filter((v) => v.gebaeude.every((g) => (stufen[g.id] ?? 0) >= ab)).length;
export const scheineVerdient = (s: Quelle) => s.gutschrift + SCHEINE.start[Math.min(3, gebaut(s.stufen))] + viertelMit(s.stufen, 1) * SCHEINE.viertel + viertelMit(s.stufen, 3) * SCHEINE.pracht + Object.keys(s.erfolge).length * SCHEINE.abzeichen + volleWochen(s.lernwochen) * SCHEINE.woche;
const ausgegeben = (deko: string[]) => [...BAHNHOF_STUFEN, ...BAHNHOF_TEILE, ...OUTFITS, ...LEUCHTEN].reduce((n, x) => n + (deko.includes(x.id) ? (x.scheine ?? 0) : 0), 0);
export const scheine = (s: Quelle) => scheineVerdient(s) - ausgegeben(s.deko);
/** Die nächste Stufe, falls es noch eine gibt. */
export const naechsteStufe = (s: Pick<Quelle, 'deko'>) => BAHNHOF_STUFEN[bahnhofStufe(s.deko)] as (typeof BAHNHOF_STUFEN)[number] | undefined;
export const kannAusbauen = (s: Quelle) => { const n = naechsteStufe(s); return !!n && scheine(s) >= n.scheine && gebaut(s.stufen) >= n.gebaeude; };
/** Leuchten gibt es, sobald im Viertel ein Wahrzeichen ganz gewachsen ist. Vorher sähe man nichts davon. */
export const leuchtetBald = (stufen: Record<string, number>, viertel: string) => !!VIERTEL.find((v) => v.id === viertel)?.gebaeude.some((g) => stufen[g.id] >= 3);
/** Am Anfang führt jedes Haus zum ersten Ausbau. Danach ist der Weg länger. */
export const ersterAusbau = (s: Quelle) => bahnhofStufe(s.deko) === 1 && (gebaut(s.stufen) < 3 || kannAusbauen(s));
export const schein = (n: number) => `${n} ${n === 1 ? 'Schein' : 'Scheine'}`;
/** Was zur nächsten Stufe noch fehlt, als Satz. Leer, wenn nichts fehlt. */
export const fehltNoch = (s: Quelle) => {
  const n = naechsteStufe(s), g = n ? n.gebaeude - gebaut(s.stufen) : 0, x = n ? n.scheine - scheine(s) : 0;
  return [g > 0 ? `${g} Gebäude` : '', x > 0 ? schein(x) : ''].filter(Boolean).join(' und ');
};
/** Bis Januar 2027 gab es 1, 1 und 2 Scheine je Stufe und einen je Übungstag. Wer damals gesammelt hat, behält seine Scheine. */
export const gutschriftFuer = (s: Omit<Quelle, 'gutschrift'>, uebungstage: number) => {
  const alt = Object.values(s.stufen).reduce((n, x) => n + ([0, 1, 2, 4][x] ?? 0), 0) + uebungstage - [3, 10, 25, 45, 80].slice(0, bahnhofStufe(s.deko) - 1).reduce((a, b) => a + b, 0);
  return Math.max(0, alt - scheine({ ...s, gutschrift: 0 }));
};
