import { EREIGNISSE } from '@/content';
import type { Ereignis } from '@/content/typen';
import { heute, type Stand } from '@/state/regeln';

/** Höchstens ein neues Ereignis am Tag, und erst wenn etwas in der Stadt steht. Nichts läuft ab: Es wartet einfach. Zuerst kommt, wovon am meisten schon gebaut ist. */
export function ereignisHeute(s: Pick<Stand, 'stufen' | 'ereignisse'>, tag = heute()): Ereignis | undefined {
  if (Object.values(s.stufen).filter((x) => x > 0).length < 2 || EREIGNISSE.some((e) => s.ereignisse[e.id] === tag)) return undefined;
  const da = (e: Ereignis) => e.stationen.filter((x) => s.stufen[x.haus] > 0).length;
  return EREIGNISSE.filter((e) => !(e.id in s.ereignisse) && da(e) > 0).sort((a, b) => da(b) / b.stationen.length - da(a) / a.stationen.length)[0];
}
