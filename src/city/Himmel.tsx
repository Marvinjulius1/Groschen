import { useEffect, type ComponentProps } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { cancelAnimation, Easing, FadeIn, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { useRuhig } from '@/lib/gefuehl';
import { Seltenes } from './Selten';
import { schauAndersrum } from './useNacht';
import { HIMMEL } from './zeichnen';

const STERNE = Array.from({ length: 34 }, (_, i) => [((i * 61.8) % 100), ((i * 37) % 71), 0.7 + (i % 4) * 0.35, i % 5]).filter(([a, b]) => a > 60 || b < 8 || b > 52); // hinter dem Titel bleibt es ruhig
/** Der Himmel über der Stadt: Sonne und Wolken oder Mond und Sterne. oben: Abstand zum Displayrand. blass: blendet alles außer der Himmelsfarbe aus. */
export function Himmel({ hoehe, oben, nacht, deko, blass }: { blass?: ComponentProps<typeof Animated.View>['style']; deko: string[]; hoehe: number; oben: number; nacht: boolean }) {
  const { width } = useWindowDimensions(), ruhig = useRuhig(), h = HIMMEL[nacht ? 'nacht' : 'tag'];
  // Sonne und Mond stehen zwischen Titel und Knöpfen.
  const gross = 58, x = Math.min(width * 0.64, width - 130), y = oben + 62;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: hoehe }}>
      <Animated.View key={nacht ? 'n' : 't'} entering={ruhig ? undefined : FadeIn.duration(600)} pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%"><Defs><LinearGradient id={nacht ? 'nachthimmel' : 'taghimmel'} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={h.oben} /><Stop offset="0.72" stopColor={h.oben} /><Stop offset="1" stopColor={h.oben} stopOpacity="0" /></LinearGradient></Defs><Rect width="100%" height="100%" fill={`url(#${nacht ? 'nachthimmel' : 'taghimmel'})`} />
        </Svg>
        <Animated.View style={[StyleSheet.absoluteFill, blass]}>
        {nacht && <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>{STERNE.map(([a, b, r, art], i) => <Circle key={i} cx={`${a}%`} cy={`${b}%`} r={r} fill={art ? '#ffffff' : '#FFE08A'} opacity={0.45 + (i % 3) * 0.2} />)}</Svg>}
        <Seltenes deko={deko} nacht={nacht} breite={width} oben={oben} ruhig={ruhig} />
        {!ruhig && (nacht ? <Sternschnuppe /> : [[oben + 2, 74, 62000, 0.62], [oben + 74, 56, 47000, 0.1]].map(([t, b, d, ab]) => <Wolke key={t} oben={t} b={b} dauer={d} ab={ab} breite={width} />))}
        </Animated.View>
      </Animated.View>
      <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', left: x, top: y }, blass]}><Gestirn key={nacht ? 'mond' : 'sonne'} nacht={nacht} g={gross} ruhig={ruhig} /></Animated.View>
    </View>
  );
}
function Gestirn({ nacht, g, ruhig }: { nacht: boolean; g: number; ruhig: boolean }) {
  const auf = useSharedValue(ruhig ? 1 : 0), dreh = useSharedValue(0);
  useEffect(() => {
    auf.set(withSpring(1, { damping: 13, stiffness: 90, mass: 1 }));
    if (ruhig || nacht) return;
    dreh.set(withRepeat(withTiming(1, { duration: 40000, easing: Easing.linear }), -1));
    return () => cancelAnimation(dreh);
  }, [auf, dreh, ruhig, nacht]);
  const steigt = useAnimatedStyle(() => ({ opacity: Math.min(1, auf.get() * 1.5), transform: [{ translateY: (1 - auf.get()) * 40 }] }));
  const strahlen = useAnimatedStyle(() => ({ transform: [{ rotate: `${dreh.get() * 360}deg` }] }));
  return (
    <Animated.View style={steigt}>
      <Pressable onPress={schauAndersrum} testID="gestirn" accessibilityRole="button" accessibilityLabel={nacht ? 'Mond. Kurz ansehen, wie die Stadt am Tag aussieht' : 'Sonne. Kurz ansehen, wie die Stadt bei Nacht aussieht'} style={{ width: g, height: g }}>
        {nacht ? <Svg width={g} height={g} viewBox="0 0 60 60"><Circle cx={30} cy={30} r={29} fill="#FFF3C9" opacity={0.1} /><Circle cx={30} cy={30} r={22} fill="#FFF3C9" opacity={0.13} /><Path d="M35 13A18 18 0 1 0 47 37A15 15 0 0 1 35 13Z" fill="#FFF0B8" /></Svg> : <>
          <Animated.View style={[StyleSheet.absoluteFill, strahlen]}><Svg width={g} height={g} viewBox="0 0 60 60"><G stroke="#FFC800" strokeWidth={4.4} strokeLinecap="round">{Array.from({ length: 10 }, (_, i) => { const w = (i * Math.PI) / 5; return <Path key={i} d={`M${30 + Math.cos(w) * 21} ${30 + Math.sin(w) * 21}L${30 + Math.cos(w) * 26.5} ${30 + Math.sin(w) * 26.5}`} />; })}</G></Svg></Animated.View>
          <Svg width={g} height={g} viewBox="0 0 60 60"><Circle cx={30} cy={30} r={15.5} fill="#FFC800" /><Circle cx={26} cy={25.5} r={6} fill="#FFE066" /></Svg></>}
      </Pressable>
    </Animated.View>
  );
}
function Wolke({ oben, b, dauer, ab, breite }: { oben: number; b: number; dauer: number; ab: number; breite: number }) {
  const t = useSharedValue(0);
  useEffect(() => { t.set(withRepeat(withTiming(1, { duration: dauer, easing: Easing.linear }), -1)); return () => cancelAnimation(t); }, [t, dauer]);
  const stil = useAnimatedStyle(() => ({ transform: [{ translateX: -b + ((t.get() + ab) % 1) * (breite + b * 2) }] }));
  return <Animated.View style={[{ position: 'absolute', left: 0, top: oben, width: b, height: b * 0.44 }, stil]}><Svg width="100%" height="100%" viewBox="0 0 90 40"><Path d="M18 38Q2 37 4 25Q8 14 22 18Q28 1 46 4Q60 5 64 17Q84 13 86 27Q86 38 72 38Z" fill="#ffffff" opacity={0.92} /></Svg></Animated.View>;
}
function Sternschnuppe() {
  const { width } = useWindowDimensions(), t = useSharedValue(0);
  useEffect(() => { t.set(withDelay(3000, withRepeat(withSequence(withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) }), withTiming(1, { duration: 14000 }), withTiming(0, { duration: 0 })), -1))); return () => cancelAnimation(t); }, [t]);
  const stil = useAnimatedStyle(() => { const p = t.get(); return { opacity: p <= 0 || p >= 1 ? 0 : Math.sin(p * Math.PI), transform: [{ translateX: width * (0.95 - p * 0.55) }, { translateY: 14 + p * 78 }, { rotate: '-20deg' }] }; });
  return <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: 54, height: 2.4, borderRadius: 2, backgroundColor: '#FFF3C9' }, stil]} />;
}
