import { memo, type ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { imMondlicht, misch } from '@/city/stift';
import type { Bewohner } from '@/content/typen';
import { useThema } from './Thema';
import { F, FARBE } from './theme';

type Aussehen = Pick<Bewohner, 'haut' | 'haar' | 'frisur' | 'kleid'>;
const KAPPE = 'M25 47Q22 19 50 19Q78 19 75 47Q72 33 57 32Q38 38 25 47Z', DUNKEL = '#111318';

/** Kopf mit Frisur, Mitte bei 50/46. Die Augen sind dieselben wie bei Groschen. */
function Kopf({ b, froh, licht }: { b: Aussehen; froh?: boolean; licht: (c: string) => string }) {
  const haut = licht(b.haut), haar = licht(b.haar), f = b.frisur;
  return (
    <>
      {f === 'lang' && <Path d="M22 48Q18 16 50 16Q82 16 78 48L81 82Q50 92 19 82Z" fill={haar} />}
      {f === 'bob' && <Path d="M21 48Q18 16 50 16Q82 16 79 48L80 66Q50 76 20 66Z" fill={haar} />}
      {f === 'zopf' && <Path d="M70 26Q92 22 90 48Q89 64 80 70Q83 48 70 40Z" fill={haar} />}
      {f === 'dutt' && <Circle cx={50} cy={14} r={11} fill={haar} />}
      {f === 'locken' && [[25, 40], [30, 25], [43, 17], [58, 17], [71, 26], [76, 41], [26, 54], [75, 54]].map(([x, y]) => <Circle key={`${x}${y}`} cx={x} cy={y} r={11} fill={haar} />)}
      {f === 'glatze' && <><Circle cx={27} cy={47} r={7} fill={haar} /><Circle cx={73} cy={47} r={7} fill={haar} /></>}
      <Circle cx={50} cy={46} r={24} fill={haut} />
      {f === 'bart' && <Path d="M26 48Q34 58 50 56Q66 58 74 48Q75 72 50 73Q25 72 26 48Z" fill={haar} />}
      {f === 'bob' ? <Path d="M25 44Q24 18 50 18Q76 18 75 44Q50 34 25 44Z" fill={haar} />
        : f === 'locken' ? [[36, 27], [50, 24], [64, 28]].map(([x, y]) => <Circle key={x} cx={x} cy={y} r={9} fill={haar} />)
          : f !== 'glatze' && <Path d={KAPPE} fill={haar} />}
      {froh ? <Path d="M37 49Q41 42 45 49M55 49Q59 42 63 49" stroke={DUNKEL} strokeWidth={4} strokeLinecap="round" fill="none" />
        : <><Rect x={38.7} y={41} width={4.8} height={11} rx={2.4} fill={DUNKEL} /><Rect x={56.5} y={41} width={4.8} height={11} rx={2.4} fill={DUNKEL} /></>}
      {f === 'glatze' && <Path d="M33 47a8 8 0 1 0 16 0a8 8 0 1 0 -16 0M51 47a8 8 0 1 0 16 0a8 8 0 1 0 -16 0" stroke={DUNKEL} strokeWidth={2} fill="none" />}
      <Path d={froh ? 'M43 58Q50 66 57 58' : 'M45 60Q50 63 55 60'} stroke={f === 'bart' ? haut : DUNKEL} strokeWidth={3} strokeLinecap="round" fill="none" />
    </>
  );
}
const gleich = (c: string) => c;
/** Rundes Bild einer Person, für Karten und Listen. */
export function Portrait({ b, groesse = 72, froh, aus }: { b: Aussehen; groesse?: number; froh?: boolean; /** Noch nicht eingezogen: nur ein Umriss. */ aus?: boolean }) {
  useThema();
  const kleid = FARBE[b.kleid];
  return (
    <View aria-hidden style={{ width: groesse, height: groesse, borderRadius: groesse / 2, overflow: 'hidden', backgroundColor: aus ? F.feld : misch(kleid, '#ffffff', 0.62) }}>
      <Svg width={groesse} height={groesse} viewBox="0 0 100 100">
        {aus ? <><Path d="M14 104Q16 76 50 76Q84 76 86 104Z" fill={F.matt} /><Circle cx={50} cy={46} r={24} fill={F.matt} /></>
          : <><Path d="M14 104Q16 76 50 76Q84 76 86 104Z" fill={kleid} /><Rect x={42} y={64} width={16} height={17} rx={8} fill={misch(b.haut, '#0b1a4a', 0.12)} /><Kopf b={b} froh={froh} licht={gleich} /></>}
      </Svg>
    </View>
  );
}
/** Eine Person in der Stadt, 15 auf 24 Weltpunkte groß. kartons: Sie steht mit Umzugskisten am Bauplatz. */
export const PersonKlein = memo(function PersonKlein({ b, hoehe, nacht, froh, kartons }: { b: Aussehen; hoehe: number; nacht?: boolean; froh?: boolean; kartons?: boolean }) {
  const licht = nacht ? imMondlicht : gleich, kleid = licht(FARBE[b.kleid]), breit = kartons ? 74 : 40;
  const kiste = (x: number, y: number, g: number): ReactNode => <G key={`${x}`}><Rect x={x} y={y - g} width={g * 1.25} height={g} rx={1.5} fill={licht('#d59a5b')} /><Rect x={x + g * 0.5} y={y - g} width={g * 0.25} height={g} fill={licht('#f0c48c')} /></G>;
  return (
    <Svg width={(hoehe * breit) / 64} height={hoehe} viewBox={`0 0 ${breit} 64`} aria-hidden>
      <Ellipse cx={breit / 2} cy={60.5} rx={breit / 2 - 4} ry={3.4} fill="#0b5a33" opacity={0.2} />
      <Path d="M15.5 46V58M24.5 46V58" stroke={licht('#26304a')} strokeWidth={6.4} strokeLinecap="round" />
      <Rect x={9} y={27} width={22} height={25} rx={9} fill={kleid} />
      <Path d="M11 34V44M29 34V44" stroke={misch(kleid, '#0b1a4a', 0.2)} strokeWidth={5} strokeLinecap="round" />
      <G transform="translate(-6 -8) scale(0.52)"><Kopf b={b} froh={froh} licht={licht} /></G>
      {kartons && [kiste(38, 60, 16), kiste(43, 44, 12)]}
    </Svg>
  );
});
