import { memo, useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { cancelAnimation, Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import type { Bewohner, Gebaeude } from '@/content/typen';
import { useRuhig } from '@/lib/gefuehl';
import { PersonKlein } from '@/ui/Person';
import { mitte, welt } from './stift';
import { wegVon } from './wege';

const HOCH = 25;
const RUNDE = 26000;
/** Eine Uhr für alle Spaziergänge der Stadt. Figur und Tippfläche lesen dieselbe und bleiben so zusammen. */
export function useSpaziergang(ruhig: boolean) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (ruhig) return;
    t.set(withRepeat(withTiming(1, { duration: RUNDE, easing: Easing.linear }), -1));
    return () => { cancelAnimation(t); t.set(0); };
  }, [t, ruhig]);
  return t;
}
/** Stehen, zum ersten Ziel, stehen, zurück, stehen, zum zweiten Ziel, stehen, zurück. */
const TAKT = [0, 0.2, 0.28, 0.42, 0.5, 0.7, 0.78, 0.92, 1];
function useGang(k: number, g: Gebaeude, m: number, uhr: SharedValue<number>) {
  const ruhig = useRuhig(), [a, b, c] = wegVon(k, g).map((o) => welt(mitte(k), ...o)), ab = ((g.platz[0] * 3 + g.platz[1] * 5 + k * 2) % 11) / 11;
  const xs = [a, a, b, b, a, a, c, c, a].map((p) => (p[0] - a[0]) * m), ys = [a, a, b, b, a, a, c, c, a].map((p) => (p[1] - a[1]) * m);
  const stil = useAnimatedStyle(() => {
    if (ruhig) return { transform: [{ translateX: 0 }, { translateY: 0 }] };
    const t = (uhr.get() + ab) % 1, geht = (t > 0.2 && t < 0.28) || (t > 0.42 && t < 0.5) || (t > 0.7 && t < 0.78) || t > 0.92;
    return { transform: [{ translateX: interpolate(t, TAKT, xs) }, { translateY: interpolate(t, TAKT, ys) - (geht ? Math.abs(Math.sin(t * 260)) * 1.5 * m : 0) }] };
  });
  return { x: a[0], y: a[1], stil };
}
interface Wer { b: Bewohner; k: number; g: Gebaeude; m: number; uhr: SharedValue<number>; frage?: boolean; kartons?: boolean }

/** Tippfläche über den Häusern, nur so groß wie Figur und Sprechblase, damit die Häuser gut zu treffen bleiben. */
export function NachbarTipp({ b, k, g, m, uhr, frage, kartons, onPress }: Wer & { onPress: () => void }) {
  const { x, y, stil } = useGang(k, g, m, uhr), hoehe = HOCH * m, w = frage ? 44 : Math.max(26, (hoehe * (kartons ? 74 : 40)) / 64), h = hoehe + (frage ? 34 : 4);
  return <Animated.View style={[{ position: 'absolute', left: x * m - w / 2, top: y * m + 3 - h, width: w, height: h }, stil]}><Pressable onPress={onPress} testID={`nachbar-${b.id}`} accessibilityRole="button" accessibilityLabel={kartons ? `${b.name} wartet am Bauplatz` : frage ? `${b.name} hat eine Frage` : b.name} style={{ flex: 1 }} /></Animated.View>;
}
/** Jemand mit Namen ist bei seinem Gebäude und läuft ab und zu ein paar Schritte. Mit offener Frage winkt eine Sprechblase. */
export const Nachbar = memo(function Nachbar({ b, k, g, m, uhr, nacht, frage, kartons }: Wer & { nacht: boolean }) {
  const ruhig = useRuhig(), { x, y, stil } = useGang(k, g, m, uhr), hoehe = HOCH * m, breite = (hoehe * (kartons ? 74 : 40)) / 64;
  const wipp = useSharedValue(0), blase = useSharedValue(ruhig ? 1 : 0), i = b.id.length + k;
  useEffect(() => {
    if (ruhig) return;
    wipp.set(withDelay(i * 370, withRepeat(withSequence(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 1100, easing: Easing.inOut(Easing.sin) })), -1)));
    return () => cancelAnimation(wipp);
  }, [wipp, ruhig, i]);
  useEffect(() => { blase.set(ruhig ? 1 : withDelay(300, withSpring(frage ? 1 : 0, { damping: 10, stiffness: 190, mass: 1 }))); }, [blase, frage, ruhig]);
  const atmet = useAnimatedStyle(() => ({ transform: [{ scaleY: 1 + wipp.get() * 0.035 }] }));
  const winkt = useAnimatedStyle(() => ({ transform: [{ translateY: -wipp.get() * 2.5 }, { scale: blase.get() }] }));
  const w = Math.max(44, breite + 8), h = frage ? hoehe + 32 : Math.max(44, hoehe + 8);
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x * m - w / 2, top: y * m + 3 - h, width: w, height: h, alignItems: 'center', justifyContent: 'flex-end' }, stil]}>
      {frage && <Animated.View style={[{ marginBottom: 3, transformOrigin: 'bottom' }, winkt]}>
        <View style={{ height: 23, minWidth: 33, borderRadius: 12, backgroundColor: '#ffffff', borderWidth: 2, borderColor: '#111318', flexDirection: 'row', gap: 3.5, alignItems: 'center', justifyContent: 'center' }}>{[0, 1, 2].map((n) => <View key={n} style={{ width: 4.6, height: 4.6, borderRadius: 3, backgroundColor: '#111318' }} />)}</View>
        <View style={{ alignSelf: 'center', width: 8, height: 8, marginTop: -5, backgroundColor: '#ffffff', borderRightWidth: 2, borderBottomWidth: 2, borderColor: '#111318', transform: [{ rotate: '45deg' }] }} />
      </Animated.View>}
      <Animated.View style={[{ transformOrigin: 'bottom' }, atmet]}><PersonKlein b={b} hoehe={hoehe} nacht={nacht} kartons={kartons} froh={!frage} /></Animated.View>
    </Animated.View>
  );
});
