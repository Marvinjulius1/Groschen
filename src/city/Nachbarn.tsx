import { memo, useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import type { Bewohner, Gebaeude } from '@/content/typen';
import { useRuhig } from '@/lib/gefuehl';
import { PersonKlein } from '@/ui/Person';
import { mitte, welt } from './stift';

const HOCH = 25;
/** Auf freien Feldern vor dem Gebäude, damit niemand hinter einem Haus verschwindet. Nach Bauplatz im Raster. */
const STELLEN: Record<string, [number, number]> = { '1,0': [1.45, -0.35], '0,1': [-0.35, 1.45], '2,0': [2.65, -0.75], '0,2': [-0.75, 2.65], '1,1': [1.35, 0.5] };
/** Vom hintersten Haus kommt man bis nach vorn an den Platz, auf die Seite ohne Viertel-Schild. */
const GANZ_VORN: [number, number][] = [[3.4, 1.5], [1.5, 3.4]];
export const stelleVon = (k: number, g: Gebaeude) => welt(mitte(k), ...(STELLEN[g.platz.join()] ?? GANZ_VORN[k % 2]));

/** Tippfläche über den Häusern, nur so groß wie Figur und Sprechblase, damit die Häuser gut zu treffen bleiben. */
export function NachbarTipp({ b, k, g, m, frage, kartons, onPress }: { b: Bewohner; k: number; g: Gebaeude; m: number; frage?: boolean; kartons?: boolean; onPress: () => void }) {
  const [x, y] = stelleVon(k, g), hoehe = HOCH * m, w = frage ? 44 : Math.max(26, (hoehe * (kartons ? 74 : 40)) / 64), h = hoehe + (frage ? 34 : 4);
  return <Pressable onPress={onPress} testID={`nachbar-${b.id}`} accessibilityRole="button" accessibilityLabel={kartons ? `${b.name} wartet am Bauplatz` : frage ? `${b.name} hat eine Frage` : b.name} style={{ position: 'absolute', left: x * m - w / 2, top: y * m + 3 - h, width: w, height: h }} />;
}
/** Jemand mit Namen steht bei seinem Gebäude. Mit offener Frage winkt eine Sprechblase. */
export const Nachbar = memo(function Nachbar({ b, k, g, m, nacht, frage, kartons }: { b: Bewohner; k: number; g: Gebaeude; m: number; nacht: boolean; frage?: boolean; kartons?: boolean }) {
  const ruhig = useRuhig(), [x, y] = stelleVon(k, g), hoehe = HOCH * m, breite = (hoehe * (kartons ? 74 : 40)) / 64;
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
    <View pointerEvents="none" style={{ position: 'absolute', left: x * m - w / 2, top: y * m + 3 - h, width: w, height: h, alignItems: 'center', justifyContent: 'flex-end' }}>
      {frage && <Animated.View style={[{ marginBottom: 3, transformOrigin: 'bottom' }, winkt]}>
        <View style={{ height: 23, minWidth: 33, borderRadius: 12, backgroundColor: '#ffffff', borderWidth: 2, borderColor: '#111318', flexDirection: 'row', gap: 3.5, alignItems: 'center', justifyContent: 'center' }}>{[0, 1, 2].map((n) => <View key={n} style={{ width: 4.6, height: 4.6, borderRadius: 3, backgroundColor: '#111318' }} />)}</View>
        <View style={{ alignSelf: 'center', width: 8, height: 8, marginTop: -5, backgroundColor: '#ffffff', borderRightWidth: 2, borderBottomWidth: 2, borderColor: '#111318', transform: [{ rotate: '45deg' }] }} />
      </Animated.View>}
      <Animated.View style={[{ transformOrigin: 'bottom' }, atmet]}><PersonKlein b={b} hoehe={hoehe} nacht={nacht} kartons={kartons} froh={!frage} /></Animated.View>
    </View>
  );
});
