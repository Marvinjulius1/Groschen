/**
 * "Frag Groschen": Die Oberfläche kennt nur FragDienst.
 * Für eine echte KI wird unten ServerDienst statt DemoDienst eingesetzt. Der API-Schlüssel liegt nur auf dem Server.
 */
import { fragenZu } from '@/content';

export type Quelle = 'demo' | 'ki';
export interface FragAnfrage { frage: string; lektion?: string }
export interface FragAntwort { antwort: string; beispiel?: string; quelle: Quelle; beratung?: boolean }
export interface FragDienst { readonly quelle: Quelle; frage(a: FragAnfrage): Promise<FragAntwort> }

const klein = (t: string) => ` ${t.toLowerCase().replace(/[^\p{L}\p{N}%]+/gu, ' ')} `;
const REGELN: ['anlage' | 'steuer' | 'recht' | 'anbieter', RegExp][] = [
  ['anbieter', /(welche|beste|bester|bestes|empfiehl|empfehl|gute|günstigste|wechseln).*(bank|konto|kasse|versicherung|broker|depot|karte|app|anbieter)/],
  ['anlage', /(aktie|etf|fonds|krypto|bitcoin|depot|anlegen|investier|trading|gold).*|(kaufen|verkaufen).*(jetzt|wann|soll)/],
  ['steuer', /(absetzen|steuererklärung|meine steuer|steuern sparen|wie viel steuern (muss|zahle) ich)/],
  ['recht', /(verklag|anwalt|darf mein (chef|betrieb)|ist das (legal|erlaubt)|kündig|recht auf|mein recht)/],
];
/** Erkennt Fragen nach persönlicher Beratung. Läuft immer vor dem Dienst und ist auf dem Server zu wiederholen. */
export function beratungsArt(frage: string) {
  const f = klein(frage);
  return REGELN.find(([, r]) => r.test(f))?.[0];
}

export class DemoDienst implements FragDienst {
  readonly quelle = 'demo' as const;
  async frage({ frage, lektion }: FragAnfrage): Promise<FragAntwort> {
    await new Promise((r) => setTimeout(r, 650));
    const d = fragenZu(lektion), f = klein(frage);
    const art = beratungsArt(frage);
    if (art) return { ...d.beratung[art], quelle: 'demo', beratung: true };
    const genau = d.antworten.find((a) => klein(a.frage) === f);
    // Längere Stichworte zählen mehr, damit "zusatzbeitrag" vor "beitrag" gewinnt.
    const punkte = (a: (typeof d.antworten)[number]) => a.stichworte.reduce((s, w) => s + (f.includes(w) ? w.length : 0), 0);
    const beste = genau ?? [...d.antworten].sort((a, b) => punkte(b) - punkte(a))[0];
    const { antwort, beispiel } = genau || punkte(beste) > 0 ? beste : d.unbekannt;
    return { antwort, beispiel, quelle: 'demo' };
  }
}

/** Vorbereitet, noch nicht im Einsatz. Erwartet POST {adresse}/frage mit FragAnfrage und liefert FragAntwort. */
export class ServerDienst implements FragDienst {
  readonly quelle = 'ki' as const;
  constructor(private adresse: string) {}
  async frage(a: FragAnfrage): Promise<FragAntwort> {
    const art = beratungsArt(a.frage);
    if (art) return { ...fragenZu(a.lektion).beratung[art], quelle: 'ki', beratung: true };
    const r = await fetch(`${this.adresse}/frage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(a) });
    if (!r.ok) throw new Error(`Server antwortet mit ${r.status}`);
    return { ...((await r.json()) as Omit<FragAntwort, 'quelle'>), quelle: 'ki' };
  }
}
export const fragDienst: FragDienst = new DemoDienst();
