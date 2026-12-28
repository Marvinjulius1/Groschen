/**
 * "Frag Groschen": Die Oberfläche kennt nur FragDienst.
 * Für eine echte KI wird unten ServerDienst statt DemoDienst eingesetzt. Der API-Schlüssel liegt nur auf dem Server.
 */
import { ALLE_ANTWORTEN, BERATUNG, fragenZu, LEXIKON } from '@/content';

export type Quelle = 'demo' | 'ki';
export interface FragAnfrage { frage: string; lektion?: string }
export interface FragAntwort { antwort: string; beispiel?: string; quelle: Quelle; beratung?: boolean }
export interface FragDienst { readonly quelle: Quelle; frage(a: FragAnfrage): Promise<FragAntwort> }

const klein = (t: string) => ` ${t.toLowerCase().replace(/[^\p{L}\p{N}%]+/gu, ' ')} `;
const REGELN: ['anlage' | 'steuer' | 'recht' | 'anbieter', RegExp][] = [
  ['anbieter', /(welche|beste|bester|bestes|empfiehl|empfehl|gute|günstigste|wechseln).*(bank|konto|kasse|versicherung|broker|depot|karte|app|anbieter)/],
  // Nur Fragen nach Rat. "Was ist ein ETF?" darf erklärt werden.
  ['anlage', /((soll|sollte|lohnt|lohnen|welche|welcher|welchen|beste|besten|kaufen|verkaufen|empfiehl|empfehl|tipp|wann|jetzt|reich).*(aktie|etf|fonds|krypto|bitcoin|depot|anlegen|investier|trading|gold|anleihe))|((aktie|etf|fonds|krypto|bitcoin|anlegen|investier|trading|gold|anleihe).*(soll|sollte|lohnt|lohnen|beste|kaufen|verkaufen|empfiehl|empfehl|tipp|wann|jetzt|reich))/],
  ['steuer', /(absetzen|steuererklärung|meine steuer|steuern sparen|wie viel steuern (muss|zahle) ich)/],
  ['recht', /(verklag|anwalt|darf mein (chef|betrieb|vermieter)|ist das (legal|erlaubt)|habe ich recht|mein recht)/],
];
/** Erkennt Fragen nach persönlicher Beratung. Läuft immer vor dem Dienst und ist auf dem Server zu wiederholen. */
export function beratungsArt(frage: string) {
  const f = klein(frage);
  return REGELN.find(([, r]) => r.test(f))?.[0];
}

/** Sucht das längste Fachwort aus dem Lexikon, das in der Frage vorkommt, auch in der Mehrzahl. */
export function ausDemLexikon(frage: string) {
  const f = klein(frage);
  return LEXIKON.filter((b) => { const n = klein(b.name).trimEnd(); return ['', 's', 'n', 'en', 'e'].some((e) => f.includes(`${n}${e} `)); }).sort((a, b) => b.name.length - a.name.length)[0];
}

export class DemoDienst implements FragDienst {
  readonly quelle = 'demo' as const;
  async frage({ frage, lektion }: FragAnfrage): Promise<FragAntwort> {
    await new Promise((r) => setTimeout(r, 650));
    const d = fragenZu(lektion), f = klein(frage);
    // Vorbereitete Fragen sind redaktionell geprüft und kommen zuerst.
    const genau = [...d.antworten, ...ALLE_ANTWORTEN].find((a) => klein(a.frage) === f);
    const art = beratungsArt(frage);
    if (art && !genau) return { ...BERATUNG.beratung[art], quelle: 'demo', beratung: true };
    // Längere Stichworte zählen mehr, damit "zusatzbeitrag" vor "beitrag" gewinnt.
    const punkte = (a: (typeof d.antworten)[number]) => a.stichworte.reduce((s, w) => s + (f.includes(w) ? w.length : 0), 0);
    const suche = (liste: typeof d.antworten) => [...liste].sort((a, b) => punkte(b) - punkte(a))[0];
    // Erst im Thema der Lektion suchen, dann überall.
    const hier = suche(d.antworten), beste = genau ?? (punkte(hier) > 0 ? hier : suche(ALLE_ANTWORTEN));
    // Kurze Fragen nach einem Wort ("Was ist ein ETF?") beantwortet das Lexikon.
    const wort = !genau && (/^ (was (ist|sind|bedeutet|heißt)|erkläre?) /.test(f) || punkte(beste) === 0) ? ausDemLexikon(frage) : undefined;
    if (wort) return { antwort: wort.text, quelle: 'demo' };
    const { antwort, beispiel } = genau || punkte(beste) > 0 ? beste : BERATUNG.unbekannt;
    return { antwort, beispiel, quelle: 'demo' };
  }
}

/** Vorbereitet, noch nicht im Einsatz. Erwartet POST {adresse}/frage mit FragAnfrage und liefert FragAntwort. */
export class ServerDienst implements FragDienst {
  readonly quelle = 'ki' as const;
  constructor(private adresse: string) {}
  async frage(a: FragAnfrage): Promise<FragAntwort> {
    const art = beratungsArt(a.frage);
    if (art) return { ...BERATUNG.beratung[art], quelle: 'ki', beratung: true };
    const r = await fetch(`${this.adresse}/frage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(a) });
    if (!r.ok) throw new Error(`Server antwortet mit ${r.status}`);
    return { ...((await r.json()) as Omit<FragAntwort, 'quelle'>), quelle: 'ki' };
  }
}
export const fragDienst: FragDienst = new DemoDienst();
