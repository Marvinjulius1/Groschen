import { useEffect, useId } from 'react';
import { Pressable } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, G, Path } from 'react-native-svg';
import type { Erfolg, Zeichnung } from '@/state/erfolge';
import { misch } from '@/city/zeichnen';
import { useGefuehl, useRuhig } from '@/lib/gefuehl';
import { useThema } from '@/ui/Thema';
import { F, FARBE } from './theme';

const bogen = (n: number, r1: number, r2: number) => {
  // Blüte: n runde Bögen um die Mitte
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI, b = ((i + 1) / n) * 2 * Math.PI, m = (a + b) / 2;
    const p = (w: number, r: number) => `${(48 + r * Math.sin(w)).toFixed(1)} ${(48 - r * Math.cos(w)).toFixed(1)}`;
    d += `${i ? 'L' : 'M'}${p(a, r1)}Q${p(m, r2)} ${p(b, r1)}`;
  }
  return d + 'Z';
};
const FORM: Record<Erfolg['form'], string> = {
  rund: 'M48 6 A42 42 0 1 1 47.9 6 Z', eckig: 'M26 8 H70 Q88 8 88 26 V70 Q88 88 70 88 H26 Q8 88 8 70 V26 Q8 8 26 8 Z',
  wappen: 'M14 16 H82 Q88 16 88 22 V50 Q88 79 48 93 Q8 79 8 50 V22 Q8 16 14 16 Z',
  bluete: bogen(8, 38, 52), sechseck: 'M42 7 Q48 4 54 7 L82 23 Q88 27 88 34 V62 Q88 69 82 73 L54 89 Q48 92 42 89 L14 73 Q8 69 8 62 V34 Q8 27 14 23 Z',
};
/** Jedes Abzeichen hat ein eigenes Motiv. w = weiß, t = dunkel, h = heller Ton. */
const MOTIV: Record<Zeichnung, { d: string; f?: 'w' | 't' | 'h'; s?: 'w' | 't'; sw?: number }[]> = {
  muenze: [{ d: 'M48 26 A22 22 0 1 1 47.9 26 Z', f: 'w' }, { d: 'M41 42 V48 M55 42 V48', s: 't', sw: 5 }, { d: 'M41 57 Q48 63 55 57', s: 't', sw: 4 }],
  zettel: [{ d: 'M30 24 H66 V72 L60 67 L54 72 L48 67 L42 72 L36 67 L30 72 Z', f: 'w' }, { d: 'M38 36 H58 M38 45 H52', s: 't', sw: 4 }, { d: 'M38 55 H58', s: 't', sw: 6 }],
  karte: [{ d: 'M24 34 Q24 29 29 29 H67 Q72 29 72 34 V62 Q72 67 67 67 H29 Q24 67 24 62 Z', f: 'w' }, { d: 'M24 41 H72', s: 't', sw: 7 }, { d: 'M32 57 H44', s: 't', sw: 4 }],
  koffer: [{ d: 'M40 36 V29 H56 V36', s: 'w', sw: 5 }, { d: 'M24 41 Q24 36 29 36 H67 Q72 36 72 41 V64 Q72 69 67 69 H29 Q24 69 24 64 Z', f: 'w' }, { d: 'M24 50 H72', s: 't', sw: 4 }, { d: 'M44 46 H52 V55 H44 Z', f: 't' }],
  schluessel: [{ d: 'M36 26 A13 13 0 1 1 35.9 26 Z', f: 'w' }, { d: 'M36 34 A5 5 0 1 1 35.9 34 Z', f: 't' }, { d: 'M45 48 L68 71 M60 63 L67 56 M66 69 L71 64', s: 'w', sw: 7 }],
  prozent: [{ d: 'M64 28 L32 68', s: 'w', sw: 8 }, { d: 'M34 26 A8 8 0 1 1 33.9 26 Z M62 54 A8 8 0 1 1 61.9 54 Z', f: 'w' }],
  kurve: [{ d: 'M24 66 L38 50 L48 58 L70 30', s: 'w', sw: 8 }, { d: 'M57 29 H71 V43', s: 'w', sw: 8 }],
  globus: [{ d: 'M48 24 A24 24 0 1 1 47.9 24 Z', f: 'w' }, { d: 'M48 24 Q34 48 48 72 Q62 48 48 24 M25 48 H71', s: 't', sw: 3.6 }],
  dach: [{ d: 'M26 50 L48 32 L70 50 V72 H26 Z', f: 'w' }, { d: 'M44 58 H52 V72 H44 Z', f: 't' }, { d: 'M48 14 A8 8 0 1 1 47.9 14 Z', f: 'w' }],
  daecher: [{ d: 'M20 54 L33 42 L46 54 V72 H20 Z', f: 'h' }, { d: 'M50 54 L63 42 L76 54 V72 H50 Z', f: 'h' }, { d: 'M32 46 L48 30 L64 46 V72 H32 Z', f: 'w' }, { d: 'M44 58 H52 V72 H44 Z', f: 't' }],
  waage: [{ d: 'M24 66 H72', s: 'w', sw: 7 }, { d: 'M48 22 A19 19 0 1 1 47.9 22 Z', f: 'w' }, { d: 'M42 36 V41 M54 36 V41', s: 't', sw: 4.6 }, { d: 'M42 48 H54', s: 't', sw: 4 }],
  lupe: [{ d: 'M43 24 A19 19 0 1 1 42.9 24 Z', f: 'w' }, { d: 'M57 57 L70 70', s: 'w', sw: 9 }, { d: 'M38 38 Q38 33 43 33 Q49 33 49 38 Q49 42 43 44 V46 M43 52 V52.1', s: 't', sw: 4.4 }],
  zahlen: [{ d: 'M30 30 H66 V66 H30 Z', f: 'w' }, { d: 'M36 40 H44 M40 36 V44 M53 40 H61 M37 53 L43 59 M43 53 L37 59 M53 54 H61 M53 59 H61', s: 't', sw: 3.6 }],
  haken: [{ d: 'M26 50 L42 66 L72 32', s: 'w', sw: 11 }],
  bruecke: [{ d: 'M22 58 H74', s: 'w', sw: 7 }, { d: 'M28 58 Q48 26 68 58 M38 58 V46 M48 58 V42 M58 58 V46', s: 'w', sw: 5 }],
  stadt: [{ d: 'M22 72 V48 H36 V72 Z', f: 'h' }, { d: 'M60 72 V42 H74 V72 Z', f: 'h' }, { d: 'M36 72 V28 H60 V72 Z', f: 'w' }, { d: 'M43 38 V38.1 M53 38 V38.1 M43 49 V49.1 M53 49 V49.1 M43 60 V60.1 M53 60 V60.1', s: 't', sw: 5 }],
  leute: [{ d: 'M66 36 A7 7 0 1 1 65.9 36 Z M56 70 Q57 53 66 53 Q77 53 77 70 Z', f: 'h' }, { d: 'M40 26 A10 10 0 1 1 39.9 26 Z M21 71 Q22 50 40 50 Q58 50 59 71 Z', f: 'w' }],
  schild: [{ d: 'M48 22 L70 30 V48 Q70 66 48 76 Q26 66 26 48 V30 Z', f: 'w' }, { d: 'M40 42 L56 58 M56 42 L40 58', s: 't', sw: 5.5 }],
};
/** Die Mauerkrone auf den Wappen der Viertel. */
const KRONE = 'M16 18 V3 H30 V9 H41 V3 H55 V9 H66 V3 H80 V18 Z';
/** Ein Abzeichen wie eine dicke Münze: Kante, Rand, Glanz und ein Motiv, das leicht absteht. offen: noch nicht verdient, nur in Grau. */
export function Abzeichen({ e, groesse = 92, offen }: { e: Erfolg; groesse?: number; offen?: boolean }) {
  useThema();
  const id = useId().replace(/\W/g, ''), klein = groesse < 60;
  const c = offen ? F.feld : FARBE[e.farbe], kante = offen ? F.linie : misch(FARBE[e.farbe], '#0b1a4a', 0.38), hell = misch(c, '#ffffff', 0.45), tief = offen ? F.linie : misch(FARBE[e.farbe], '#0b1a4a', 0.14);
  const ton = { w: offen ? F.matt : F.rein, t: offen ? F.feld : F.schwarz, h: offen ? F.linie : misch(c, '#ffffff', 0.55) }, form = FORM[e.form];
  return (
    <Svg width={groesse} height={(groesse * 106) / 96} viewBox="0 0 96 106" aria-hidden>
      <Defs><ClipPath id={`f${id}`}><Path d={form} /></ClipPath></Defs>
      {e.form === 'wappen' && <><Path d={KRONE} fill={kante} transform="translate(0 4)" /><Path d={KRONE} fill={hell} /></>}
      {[9, 6, 3].map((y) => <Path key={y} d={form} fill={kante} transform={`translate(0 ${y})`} />)}
      <Path d={form} fill={tief} />
      <G transform="translate(48 48) scale(0.88) translate(-48 -48)"><Path d={form} fill={c} /></G>
      {!offen && <G clipPath={`url(#f${id})`}><Path d="M-10 62 L62 -10 H84 L-10 84 Z" fill="#ffffff" opacity={0.2} /><Path d="M-10 96 L96 -10 H103 L-10 103 Z" fill="#ffffff" opacity={0.16} /></G>}
      {!offen && !klein && <G transform="translate(48 48) scale(0.8) translate(-48 -44.5)" opacity={0.26}>{MOTIV[e.zeichnung].filter((m) => (m.f ?? m.s) !== 't').map((m, i) => <Path key={i} d={m.d} fill={m.f ? '#0b1a4a' : 'none'} stroke={m.s ? '#0b1a4a' : undefined} strokeWidth={m.sw} strokeLinecap="round" strokeLinejoin="round" />)}</G>}
      <G transform="translate(48 48) scale(0.8) translate(-48 -48)">{MOTIV[e.zeichnung].map((m, i) => <Path key={i} d={m.d} fill={m.f ? ton[m.f] : 'none'} stroke={m.s ? ton[m.s] : undefined} strokeWidth={m.sw} strokeLinecap="round" strokeLinejoin="round" />)}</G>
      {!klein && Array.from({ length: e.rang }, (_, i) => <Circle key={i} cx={48 + (i - (e.rang - 1) / 2) * 9} cy={e.form === 'wappen' ? 81 : 80} r={2.9} fill={offen ? F.matt : F.rein} />)}
    </Svg>
  );
}
/** Dreht sich beim Erscheinen und beim Antippen einmal um sich selbst, wie eine geworfene Münze. */
export function DrehAbzeichen({ e, groesse, offen }: { e: Erfolg; groesse: number; offen?: boolean }) {
  const ruhig = useRuhig(), g = useGefuehl(), w = useSharedValue(ruhig || offen ? 0 : -540);
  useEffect(() => { if (!ruhig && !offen) w.set(withDelay(150, withTiming(0, { duration: 1100, easing: Easing.out(Easing.cubic) }))); }, [ruhig, offen, w]);
  const stil = useAnimatedStyle(() => ({ transform: [{ perspective: 700 }, { rotateY: `${w.get()}deg` }] }));
  const drehe = () => { if (ruhig || offen) return; g.tipp(); w.set(-360); w.set(withTiming(0, { duration: 900, easing: Easing.out(Easing.cubic) })); };
  return <Pressable onPress={drehe} accessible={false}><Animated.View style={stil}><Abzeichen e={e} groesse={groesse} offen={offen} /></Animated.View></Pressable>;
}
