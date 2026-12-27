import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { Figur, type Gesicht } from './Figur';
import { useThema } from '@/ui/Thema';
import { F } from './theme';

/**
 * Liegt beim Öffnen genau über dem Ladebild (assets/images/splash.png: gleiche Figur, gleiche Größe, gleiche Mitte).
 * Der Grund ist wie beim App-Icon immer blau: Das Ladebild kennt nur die Einstellung des Handys, nicht die der App. Hell und dunkel würden sonst blitzen.
 * Groschen zwinkert einmal, dann gibt das Blatt die App frei. Zusammen keine Sekunde, die App lädt darunter weiter.
 */
export function Start({ onDa, onFrei, onWeg }: { onDa: () => void; onFrei: () => void; onWeg: () => void }) {
  useThema();
  const [mimik, setMimik] = useState<Gesicht>('neutral');
  const neigt = useSharedValue(0), sicht = useSharedValue(1);
  useEffect(() => {
    const sanft = { duration: 150, easing: Easing.out(Easing.quad) };
    neigt.set(withDelay(230, withSequence(withTiming(1, sanft), withDelay(230, withTiming(0, sanft)))));
    sicht.set(withDelay(760, withTiming(0, { duration: 180 })));
    const t = [setTimeout(() => setMimik('zwinkert'), 260), setTimeout(() => setMimik('neutral'), 640), setTimeout(onFrei, 760), setTimeout(onWeg, 950)];
    return () => t.forEach(clearTimeout);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const blatt = useAnimatedStyle(() => ({ opacity: sicht.get() }));
  const kopf = useAnimatedStyle(() => ({ transform: [{ rotate: `${neigt.get() * 8}deg` }, { scale: 1 + neigt.get() * 0.06 + (1 - sicht.get()) * 0.25 }] }));
  return (
    <Animated.View onLayout={onDa} aria-hidden style={[StyleSheet.absoluteFill, { backgroundColor: F.blau, alignItems: 'center', justifyContent: 'center' }, blatt]}>
      <Animated.View style={kopf}><Figur outfit={null} groesse={160} mimik={mimik} schatten={false} /></Animated.View>
    </Animated.View>
  );
}
