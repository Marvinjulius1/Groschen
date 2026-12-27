import { useEffect } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { MARKE } from '@/config/marke';
import { useGefuehl, useRuhig } from '@/lib/gefuehl';
import { Figur } from '@/ui/Figur';
import { useThema } from '@/ui/Thema';
import { F, schrift, stil } from '@/ui/theme';

const KANTE = 4;
/** Blauer Knopf mit echter Kante. Groschen schaut heraus und duckt sich beim Drücken. winkt = kurz auf sich aufmerksam machen. */
export function FragKnopf({ onPress, winkt }: { onPress: () => void; winkt?: boolean }) {
  useThema();
  const g = useGefuehl(), ruhig = useRuhig(), { width } = useWindowDimensions();
  const tief = useSharedValue(0), kopf = useSharedValue(0);
  useEffect(() => {
    if (ruhig) return;
    kopf.set(winkt
      ? withDelay(900, withSequence(withTiming(-7, { duration: 150 }), withSpring(0, { damping: 7, stiffness: 260, mass: 1 }), withTiming(-5, { duration: 140 }), withSpring(0, { damping: 8, stiffness: 260, mass: 1 })))
      : withSequence(withTiming(14, { duration: 0 }), withDelay(350, withSpring(0, { damping: 9, stiffness: 180, mass: 1 }))));
  }, [winkt, ruhig, kopf]);
  const deckel = useAnimatedStyle(() => ({ transform: [{ translateY: tief.get() }] }));
  const kopfStil = useAnimatedStyle(() => ({ transform: [{ translateY: kopf.get() + tief.get() * 1.6 }, { rotate: `${kopf.get()}deg` }] }));
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Frag ${MARKE.figur}`} hitSlop={{ top: 8, bottom: 6, left: 4, right: 8 }} onPress={onPress}
      onPressIn={() => { g.tipp(); tief.set(ruhig ? KANTE : withTiming(KANTE, { duration: 60 })); }} onPressOut={() => { tief.set(ruhig ? 0 : withSpring(0, { damping: 12, stiffness: 420, mass: 1 })); }}>
      <View style={st.kante} />
      <Animated.View style={[st.deckel, deckel]}>
        <Text maxFontSizeMultiplier={1.15} style={[schrift(700), { fontSize: 15.5, color: F.rein }]}>Frag {width < 370 ? 'mich' : MARKE.figur}</Text>
      </Animated.View>
      <Animated.View pointerEvents="none" style={[st.kopf, kopfStil]}><Figur groesse={42} mimik="frech" schatten={false} /></Animated.View>
    </Pressable>
  );
}
const st = stil((F) => ({
  kante: { position: 'absolute', left: 0, right: 0, top: KANTE, bottom: 0, borderRadius: 21, backgroundColor: '#0639AD' },
  deckel: { height: 42, marginBottom: KANTE, borderRadius: 21, backgroundColor: F.blau, paddingLeft: 44, paddingRight: 16, justifyContent: 'center' },
  kopf: { position: 'absolute', left: -1, top: -6 },
}));
