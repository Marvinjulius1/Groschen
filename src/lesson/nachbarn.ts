import { BEWOHNER, gebaeude, SPIELBAR } from '@/content';
import type { Bewohner, Kapitel } from '@/content/typen';
import { faellig } from '@/state/auffrischen';
import { abstand } from '@/state/flamme';
import { heute, type Stand } from '@/state/regeln';
import { naechstesHaus } from '@/state/ziel';

export interface Szene { id: string; wer: Bewohner; n: number; kapitel: Kapitel }
/** Jedes Kapitel mit eigener Kennung, z. B. "mia-2". Unter ihr wird es gespeichert und einmal belohnt. */
export const SZENEN: Szene[] = BEWOHNER.flatMap((wer) => wer.kapitel.map((kapitel, i) => ({ id: `${wer.id}-${i + 1}`, wer, n: i + 1, kapitel })));
export const szeneIn = (haus?: string) => SZENEN.find((s) => s.kapitel.haus === haus);
type Teil = Pick<Stand, 'stufen' | 'ereignisse'>;
/** Offen ist ein Kapitel, wenn das Gebäude steht und die Kapitel davor erzählt sind. */
export const istOffen = (s: Teil, x: Szene) => s.stufen[x.kapitel.haus] > 0 && !(x.id in s.ereignisse) && (x.n === 1 || `${x.wer.id}-${x.n - 1}` in s.ereignisse);
export const offeneSzenen = (s: Teil) => SZENEN.filter((x) => istOffen(s, x)).sort((a, b) => stelle(a.kapitel.haus) - stelle(b.kapitel.haus));
const stelle = (haus: string) => SPIELBAR.findIndex((g) => g.id === haus);

/** Wer steht wo? Alle warten bei ihrem nächsten Kapitel, sonst dort, wo sie zuletzt waren. */
export function werSteht(s: Teil): Record<string, Bewohner> {
  const aus: Record<string, Bewohner> = {};
  for (const b of BEWOHNER) {
    const x = SZENEN.filter((y) => y.wer === b), offen = x.find((y) => istOffen(s, y)), zuletzt = x.filter((y) => y.id in s.ereignisse && s.stufen[y.kapitel.haus] > 0).at(-1), wo = offen ?? zuletzt;
    if (wo) aus[wo.kapitel.haus] = b;
  }
  return aus;
}
/** Das nächste Gebäude ohne Haus. Erst wenn schon eins steht, sonst wäre der Anfang überladen. */
export const naechsterBau = (s: Bau) => (Object.values(s.stufen).some((x) => x > 0) ? naechstesHaus(s)?.id : undefined);
type Bau = Parameters<typeof naechstesHaus>[0];
/** Am nächsten Bauplatz steht ein Gerüst. Am Tag nach dem letzten Lernen ist wirklich jemand da und wartet auf das Haus. */
export function bauplatz(s: Bau & Pick<Stand, 'flamme'>, tag = heute()): { haus: string; szene?: Szene; da: boolean } | undefined {
  const haus = naechsterBau(s);
  return haus ? { haus, szene: szeneIn(haus), da: !s.flamme.letzter || abstand(s.flamme.letzter, tag) > 0 } : undefined;
}
/** Höchstens so viele fragen gleichzeitig nach, und je Viertel nur eine Person. Der Rest kommt danach dran. */
const NACHFRAGEN = 3;
/** Wer gerade wissen will, ob etwas noch sitzt. Es fragt jemand, der schon am Haus steht, sonst jemand, der gerade nirgends gebraucht wird. */
export function nachfragen(s: Bau & Pick<Stand, 'ereignisse' | 'frische' | 'flamme'>, tag = heute()): { haus: string; wer: Bewohner }[] {
  const steht = werSteht(s), platz = bauplatz(s, tag), weg = new Set(Object.values(steht)), viertel = new Set<string>(), aus: { haus: string; wer: Bewohner }[] = [];
  const wartet = platz?.da ? platz.szene?.wer : undefined;
  if (wartet) weg.add(wartet);
  for (const haus of faellig(s, tag)) {
    const v = gebaeude(haus)?.viertel.id, da = steht[haus];
    if (!v || viertel.has(v) || aus.length >= NACHFRAGEN) continue;
    const wer = da && da !== wartet ? da : BEWOHNER.find((b) => !weg.has(b));
    if (!wer) continue;
    weg.add(wer); viertel.add(v); aus.push({ haus, wer });
  }
  return aus;
}
export const frageId = (haus: string) => `weisst-${haus}`;
