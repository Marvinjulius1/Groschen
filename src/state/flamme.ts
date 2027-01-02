/** Die Flamme zählt Lerntage. Ein Tag Pause ist immer drin, erst ab zwei Tagen Pause beginnt sie neu. Rekord und alle Lerntage bleiben für immer. */
export interface Flamme { reihe: number; rekord: number; /** Alle Lerntage zusammen. */ tage: number; /** Letzter Lerntag, JJJJ-M-T. */ letzter: string; /** Die letzten Lerntage für die Wochenansicht. Bleiben auf dem Gerät. */ verlauf: string[] }
export const AUS: Flamme = { reihe: 0, rekord: 0, tage: 0, letzter: '', verlauf: [] };

const zahl = (tag: string) => { const [j, m, t] = tag.split('-').map(Number); return Math.round(Date.UTC(j, m - 1, t) / 86400000); };
/** Ganze Tage von a bis b. Zeitumstellung und Monatswechsel spielen keine Rolle. */
export const abstand = (a: string, b: string) => zahl(b) - zahl(a);

/** So viele Tage nach diesem Tag. */
export const plusTage = (tag: string, n: number) => { const d = new Date((zahl(tag) + n) * 86400000); return `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}-${d.getUTCDate()}`; };

/** Eine Lektion ist geschafft. Der erste Abschluss am Tag zählt, jeder weitere ändert nichts. */
export function lerntag(f: Flamme, tag: string): Flamme {
  const d = f.letzter ? abstand(f.letzter, tag) : Infinity;
  if (d <= 0) return f; // Schon gezählt, oder die Uhr wurde zurückgestellt.
  const reihe = d <= 2 ? f.reihe + 1 : 1;
  return { reihe, rekord: Math.max(f.rekord, reihe), tage: f.tage + 1, letzter: tag, verlauf: [...f.verlauf, tag].slice(-14) };
}
/** Was heute zu sehen ist. heute: Heute schon gelernt. reihe 0: Die Flamme ist aus und wartet. */
export function flammeAm(f: Flamme, tag: string): { reihe: number; heute: boolean } {
  const d = f.letzter ? abstand(f.letzter, tag) : Infinity;
  return { reihe: d <= 2 ? f.reihe : 0, heute: d <= 0 };
}
/** Zwei Geräte, ein Konto: Es gilt der Stand mit dem neueren Lerntag. */
export function neuere(a: Flamme, b?: Partial<Flamme> | null): Flamme {
  if (!b?.letzter || !b.reihe) return a;
  const d = a.letzter ? abstand(a.letzter, b.letzter) : 1, vorn = d > 0 || (d === 0 && b.reihe > a.reihe);
  return { ...a, rekord: Math.max(a.rekord, b.rekord ?? 0), tage: Math.max(a.tage, b.tage ?? 0), ...(vorn ? { reihe: b.reihe, letzter: b.letzter } : {}) };
}
/** Montag bis Sonntag der Woche von `tag`: war es ein Lerntag, ist es heute, liegt er noch vor uns? */
export function woche(f: Flamme, tag: string) {
  const n = zahl(tag), montag = n - ((n + 3) % 7), da = f.verlauf.map(zahl);
  return ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((name, i) => ({ name, an: da.includes(montag + i), heute: montag + i === n, spaeter: montag + i > n }));
}
