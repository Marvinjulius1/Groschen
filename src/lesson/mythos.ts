import { MYTHEN } from '@/content';
import type { Mythos } from '@/content/typen';

/** Jeden Tag ein anderer Satz. Wer länger weg war, verpasst nichts: Offene Mythen warten einfach. */
export function mythosHeute(gesehen: Record<string, boolean>, tag = Math.floor(Date.now() / 86400000)): Mythos | undefined {
  const offen = MYTHEN.filter((m) => !(m.id in gesehen));
  return offen[tag % Math.max(1, offen.length)];
}
