import { memo, useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { cancelAnimation, Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Rect } from 'react-native-svg';
import { VIERTEL } from '@/content';
import { FARBE } from '@/ui/theme';
import { mitte, welt } from './zeichnen';

const HAUT = ['#8d5a3b', '#f0c3a0', '#c98d63', '#5d3a26', '#e8b48c'];
const KLEID = [FARBE.koralle, FARBE.blau, FARBE.gelb, '#ffffff', FARBE.rosa];
const VON = 1.5, BIS = 3.05;

/** Kleine Leute auf dem Stadtplatz. Je mehr Gebäude stehen, desto mehr ist los. */
export const Leute = memo(function Leute({ stufen, m }: { stufen: Record<string, number>; m: number }) {
  return VIERTEL.flatMap((v, k) => {
    const n = Math.min(3, Math.ceil(v.gebaeude.filter((g) => stufen[g.id] > 0).length / 2));
    return Array.from({ length: n }, (_, i) => <Mensch key={`${v.id}${i}`} k={k} i={i} m={m} />);
  });
});
function Mensch({ k, i, m }: { k: number; i: number; m: number }) {
  const t = useSharedValue(0);
  const start = (i * 1.37 + k * 0.6) % 4;
  useEffect(() => {
    t.value = withDelay(i * 300, withRepeat(withTiming(4, { duration: 34000 + i * 7000 + k * 1500, easing: Easing.linear }), -1));
    return () => cancelAnimation(t);
  }, [t, i, k]);
  const ecken = [[VON, VON], [BIS, VON], [BIS, BIS], [VON, BIS], [VON, VON]].map(([x, y]) => welt(mitte(k), x, y));
  const xs = ecken.map((e) => e[0] * m), ys = ecken.map((e) => e[1] * m), hin = i % 2 ? 1 : -1;
  const stil = useAnimatedStyle(() => {
    const p = (((start + hin * t.value) % 4) + 4) % 4;
    return { transform: [{ translateX: interpolate(p, [0, 1, 2, 3, 4], xs) - 6 * m }, { translateY: interpolate(p, [0, 1, 2, 3, 4], ys) - 15 * m - Math.abs(Math.sin(t.value * 60)) * 1.1 * m }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[st.mensch, { width: 12 * m, height: 17 * m }, stil]}>
      <Svg width="100%" height="100%" viewBox="0 0 12 17" aria-hidden>
        <Ellipse cx={6} cy={15.4} rx={4} ry={1.5} fill="#0b5a33" opacity={0.18} />
        <Rect x={3} y={6.4} width={6} height={9} rx={3} fill={KLEID[(i + k) % 5]} /><Circle cx={6} cy={4.2} r={2.9} fill={HAUT[(i * 2 + k) % 5]} />
      </Svg>
    </Animated.View>
  );
}
const st = StyleSheet.create({ mensch: { position: 'absolute', left: 0, top: 0 } });
