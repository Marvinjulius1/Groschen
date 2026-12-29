import { useId, type ReactNode } from 'react';
import Svg, { Circle, ClipPath, Defs, G, Path, Rect } from 'react-native-svg';
import { misch } from '@/city/zeichnen';
import type { AvatarBau } from '@/konto/typen';
import { Koerper } from './Figur';
import { platzVon, teileVon } from './Outfit';
import { F, FARBE } from './theme';

const DUNKEL = '#1B2027';
/** Was die Münze trägt. Gezeichnet im Maßstab der Figur (120 x 120). */
const HUT: Record<AvatarBau['hut'], ReactNode> = {
  ohne: null,
  kappe: <><Path d="M20 34 Q24 0 58 0 Q92 0 95 34 Z" fill={F.koralle} /><Path d="M20 34 Q24 0 58 0 Q42 6 40 34 Z" fill="#FF8A7B" /><Path d="M54 27 H100 Q122 28 121 38 Q120 42 113 41 L54 38 Z" fill="#C93624" /></>,
  muetze: <><Path d="M17 38 Q18 -6 57 -6 Q96 -6 97 38 Z" fill={F.blau} /><Path d="M38 34 Q38 6 50 -4 M58 34 V-5 M77 34 Q77 6 65 -4" stroke="#0A3FBF" strokeWidth={4} fill="none" /><Rect x={12} y={27} width={90} height={16} rx={8} fill="#8DB6FF" /><Circle cx={57} cy={-9} r={10} fill={F.rein} /></>,
  kopfhoerer: <><Path d="M10 58 Q8 4 57 4 Q106 4 104 58" stroke={DUNKEL} strokeWidth={8} fill="none" strokeLinecap="round" /><Rect x={0} y={44} width={20} height={36} rx={10} fill={F.gruen} /><Rect x={94} y={44} width={20} height={36} rx={10} fill="#00743B" /></>,
  blume: <><Path d="M84 22 Q92 30 88 38" stroke="#12A35C" strokeWidth={5} fill="none" strokeLinecap="round" />{[0, 72, 144, 216, 288].map((w) => <Circle key={w} cx={84 + 10 * Math.sin((w * Math.PI) / 180)} cy={12 - 10 * Math.cos((w * Math.PI) / 180)} r={8.5} fill={F.rein} />)}<Circle cx={84} cy={12} r={6.5} fill={F.koralle} /></>,
  brille: <G stroke={DUNKEL} strokeWidth={5} fill="#FFFFFF" fillOpacity={0.35}><Circle cx={46} cy={56} r={15} /><Circle cx={75} cy={56} r={15} /><Path d="M10 52 L31 54 M90 54 L104 51" fill="none" /></G>,
  helm: <><Path d="M16 36 Q18 -2 57 -2 Q96 -2 98 36 Z" fill={F.gelb} /><Path d="M46 34 V0 Q57 -7 68 0 V34 Z" fill="#FFE066" /><Rect x={8} y={29} width={98} height={12} rx={6} fill="#E88700" /></>,
};
const HUT_PLATZ: Record<AvatarBau['hut'], string> = { ohne: '', kappe: 'kopf', muetze: 'kopf', blume: 'kopf', helm: 'kopf', kopfhoerer: 'ohren', brille: 'augen' };
/** Dieselbe Münze ohne Hintergrund, zum Beispiel auf der Skyline. groesse gilt für die Münze, oben ist Platz für einen Hut. */
export function AvatarFigur({ a, groesse = 40, mimik }: { a: AvatarBau; groesse?: number; mimik?: AvatarBau['gesicht'] }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, ''), zu = (a.zubehoer ?? []).filter((x) => platzVon(x)), belegt = zu.some((x) => platzVon(x) === HUT_PLATZ[a.hut]);
  return <Svg width={groesse * 1.2} height={groesse * 1.35} viewBox="-12 -42 144 162" aria-hidden><Koerper id={id} mimik={mimik ?? a.gesicht} farbe={a.farbe}>{!belegt && HUT[a.hut]}{teileVon(zu)}</Koerper></Svg>;
}
/** Profilbild aus dem Baukasten: Groschen in deiner Farbe. Fotos gibt es nicht. */
export function Avatar({ a, groesse = 56 }: { a: AvatarBau; groesse?: number }) {
  // Gekauftes geht vor: Sitzt am selben Platz etwas aus dem Shop, bleibt das einfache Teil weg.
  const zu = (a.zubehoer ?? []).filter((x) => platzVon(x)), belegt = zu.some((x) => platzVon(x) === HUT_PLATZ[a.hut]), hoch = zu.some((x) => platzVon(x) === 'kopf');
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <Svg width={groesse} height={groesse} viewBox="0 0 160 160" aria-hidden>
      <Defs><ClipPath id={`k${id}`}><Circle cx={80} cy={80} r={80} /></ClipPath></Defs>
      <Circle cx={80} cy={80} r={80} fill={misch(FARBE[a.grund], '#ffffff', 0.62)} />
      <G clipPath={`url(#k${id})`}><G transform={hoch ? 'translate(33 54) scale(0.82)' : zu.length ? 'translate(28 34) scale(0.9)' : 'translate(20 28)'}><Koerper id={id} mimik={a.gesicht} farbe={a.farbe}>{!belegt && HUT[a.hut]}{teileVon(zu)}</Koerper></G></G>
    </Svg>
  );
}
