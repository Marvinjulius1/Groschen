import { useEffect, useId, useState, type ReactNode } from 'react';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { Farbname, Mimik } from '@/content/typen';
import { useRuhig } from '@/lib/gefuehl';
import { F } from './theme';

/** Die Figur "Pur": eine glatte Münze. Ihre Mimik steckt nur in den Augen. */
export function Figur({ groesse = 100, mimik = 'neutral', schatten = true }: { groesse?: number; mimik?: Mimik; schatten?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const ruhig = useRuhig();
  const [zu, setZu] = useState(false);
  useEffect(() => {
    if (ruhig) return;
    let t: ReturnType<typeof setTimeout>;
    const runde = () => { t = setTimeout(() => { setZu(true); t = setTimeout(() => { setZu(false); runde(); }, 130); }, 2400 + Math.random() * 2600); };
    runde();
    return () => clearTimeout(t);
  }, [ruhig]);
  return (
    <Svg width={groesse} height={groesse} viewBox="0 0 120 120" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
      {schatten && <Ellipse cx={62} cy={113} rx={34} ry={5} fill={F.tinte} opacity={0.12} />}
      <Koerper id={id} mimik={mimik} zu={zu} />
    </Svg>
  );
}
export type Gesicht = Mimik | 'zwinkert';
/** Hell, dunkel und Rand je Farbe. Gelb ist Groschen selbst, die anderen gibt es für Avatare. */
const LACK: Record<Farbname, [string, string, string, string]> = {
  gelb: ['#FFE066', '#FFC100', '#FFB300', '#E88700'], gruen: ['#6FE3A5', '#1FC274', '#12A35C', '#00743B'], blau: ['#8DB6FF', '#4C86FF', '#2B66F0', '#0A3FBF'],
  koralle: ['#FFA598', '#FF7766', '#F55642', '#C93624'], rosa: ['#FFD0E3', '#FF9EC4', '#F47FAD', '#CF5588'],
};
/** Die Münze selbst, ohne eigene Zeichenfläche. So kann ein Avatar noch etwas aufsetzen. */
export function Koerper({ id, mimik, zu, farbe = 'gelb', children }: { id: string; mimik: Gesicht; zu?: boolean; farbe?: Farbname; children?: ReactNode }) {
  const auge = (x: number, y: number, w = 9, h = 21, dreh = 0) => {
    const hh = zu && h > 10 ? 4 : h;
    return <Rect x={x - w / 2} y={y - hh / 2} width={w} height={hh} rx={Math.min(w, hh) / 2} fill={F.tinte} transform={dreh ? `rotate(${dreh} ${x} ${y})` : undefined} />;
  };
  const [a, b, c, d] = LACK[farbe];
  return (
    <>
      <Defs>
        <RadialGradient id={`a${id}`} cx="0.32" cy="0.25" r="0.85"><Stop offset="0" stopColor={a} /><Stop offset="1" stopColor={b} /></RadialGradient>
        <LinearGradient id={`b${id}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={c} /><Stop offset="1" stopColor={d} /></LinearGradient>
      </Defs>
      <G transform="rotate(-7 60 60)">
        <Rect x={17} y={12} width={96} height={96} rx={47} fill={`url(#b${id})`} />
        <Rect x={9} y={11} width={96} height={96} rx={47} fill={`url(#a${id})`} />
        {mimik === 'froh' ? <Path d="M40 60 Q47 49 54 60 M65 60 Q72 49 79 60" stroke={F.tinte} strokeWidth={7} strokeLinecap="round" fill="none" />
          : mimik === 'frech' ? <>{auge(47, 56)}{auge(72, 59, 15, 7, -8)}</>
          : mimik === 'zwinkert' ? <>{auge(47, 56)}<Path d="M64 60 Q72 50 80 60" stroke={F.tinte} strokeWidth={7} strokeLinecap="round" fill="none" /></>
          : mimik === 'denkt' ? <>{auge(52, 48, 9, 17)}{auge(77, 48, 9, 17)}</>
          : <>{auge(47, 56)}{auge(72, 56)}</>}
        {children}
      </G>
    </>
  );
}

export type Auftritt = 'da' | 'faellt' | 'kante' | 'schwebt';
/** Die Figur in Bewegung. "faellt" = verstanden, "kante" = bleibt kurz auf der Kante stehen und kippt dann um. */
export function BewegteFigur({ auftritt, hoehe = 260, ...rest }: { auftritt: Auftritt; hoehe?: number; groesse?: number; mimik?: Mimik; schatten?: boolean }) {
  const ruhig = useRuhig();
  const y = useSharedValue(0), breit = useSharedValue(1), hoch = useSharedValue(1), dreh = useSharedValue(0);
  useEffect(() => {
    y.value = 0; breit.value = 1; hoch.value = 1; dreh.value = 0;
    if (ruhig) return;
    if (auftritt === 'faellt') {
      y.value = -hoehe;
      y.value = withSequence(withTiming(0, { duration: 430, easing: Easing.in(Easing.quad) }), withTiming(-18, { duration: 130, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 130, easing: Easing.in(Easing.quad) }));
      breit.value = withSequence(withTiming(0.12, { duration: 140 }), withTiming(1, { duration: 140 }), withTiming(1, { duration: 150 }), withTiming(1.12, { duration: 70 }), withSpring(1));
      hoch.value = withDelay(430, withSequence(withTiming(0.86, { duration: 70 }), withSpring(1)));
    } else if (auftritt === 'kante') {
      y.value = -hoehe * 0.6;
      y.value = withTiming(0, { duration: 330, easing: Easing.in(Easing.quad) });
      breit.value = 0.16;
      breit.value = withDelay(1050, withSpring(1, { damping: 13, stiffness: 160 }));
      dreh.value = withDelay(330, withSequence(withTiming(7, { duration: 170 }), withTiming(-6, { duration: 210 }), withTiming(4, { duration: 180 }), withTiming(0, { duration: 160 })));
    } else if (auftritt === 'schwebt') {
      y.value = withRepeat(withSequence(withTiming(-8, { duration: 1500, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.sin) })), -1);
    }
  }, [auftritt, ruhig, hoehe, y, breit, hoch, dreh]);
  const stil = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }, { rotate: `${dreh.value}deg` }, { scaleX: breit.value }, { scaleY: hoch.value }] }));
  return <Animated.View style={[{ transformOrigin: '50% 94%' }, stil]}><Figur {...rest} /></Animated.View>;
}
