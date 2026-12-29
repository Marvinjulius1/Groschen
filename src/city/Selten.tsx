import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { FARBE } from '@/ui/theme';
import { imMondlicht } from './stift';

/** Seltenes am Himmel über der Stadt. Ohne Bewegung (Teilen, "Bewegung reduzieren") steht alles still an einem schönen Platz. */
export function Seltenes({ deko, nacht, breite, oben, ruhig }: { deko: string[]; nacht: boolean; breite: number; oben: number; ruhig: boolean }) {
  const da = (id: string) => deko.includes(`selten-${id}`);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {!nacht && da('regenbogen') && <View style={{ position: 'absolute', right: -breite * 0.12, top: oben + 34, opacity: 0.8 }}><Regenbogen b={breite * 0.62} /></View>}
      {nacht && da('nordlicht') && <Nordlicht breite={breite} hoehe={oben + 122} ruhig={ruhig} />}
      {da('zeppelin') && <Flug breite={breite} oben={oben + 78} b={92} dauer={80000} ab={0.36} ruhig={ruhig}><Zeppelin nacht={nacht} /></Flug>}
      {da('ufo') && <Schweben links={breite - 74} oben={oben + 68} ruhig={ruhig}><Ufo nacht={nacht} /></Schweben>}
    </View>
  );
}
const BOGEN = [FARBE.koralle, '#FF9A3D', FARBE.gelb, FARBE.gruen, FARBE.blau];
const Regenbogen = ({ b }: { b: number }) => (
  <Svg width={b} height={b / 2} viewBox="0 0 200 100"><Defs>{BOGEN.map((c, i) => <LinearGradient key={c} id={`rb${i}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100"><Stop offset="0.35" stopColor={c} /><Stop offset="0.98" stopColor={c} stopOpacity="0" /></LinearGradient>)}</Defs>{BOGEN.map((c, i) => <Path key={c} d={`M${6 + i * 8} 100A${94 - i * 8} ${94 - i * 8} 0 0 1 ${194 - i * 8} 100`} stroke={`url(#rb${i})`} strokeWidth={8.4} fill="none" />)}</Svg>
);
function Nordlicht({ breite, hoehe, ruhig }: { breite: number; hoehe: number; ruhig: boolean }) {
  const t = useSharedValue(0);
  useEffect(() => { if (ruhig) return; t.set(withRepeat(withTiming(1, { duration: 7000, easing: Easing.inOut(Easing.sin) }), -1, true)); return () => cancelAnimation(t); }, [t, ruhig]);
  const a = useAnimatedStyle(() => ({ opacity: 0.5 + t.get() * 0.35, transform: [{ translateX: t.get() * 26 - 13 }] })), b = useAnimatedStyle(() => ({ opacity: 0.8 - t.get() * 0.4, transform: [{ translateX: 14 - t.get() * 28 }] }));
  const band = (id: string, c: string, d: string) => <Svg width="100%" height="100%" viewBox="0 0 400 140" preserveAspectRatio="none"><Defs><LinearGradient id={id} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={c} stopOpacity="0" /><Stop offset="0.6" stopColor={c} stopOpacity="0.5" /><Stop offset="1" stopColor={c} stopOpacity="0" /></LinearGradient></Defs><Path d={d} fill={`url(#${id})`} /></Svg>;
  return <View style={{ position: 'absolute', left: -20, top: 0, width: breite + 40, height: hoehe }}>
    <Animated.View style={[StyleSheet.absoluteFill, a]}>{band('nl1', '#3DF5A0', 'M0 30Q70 -10 140 26T280 20T400 30V112Q330 140 260 104T120 112T0 104Z')}</Animated.View>
    <Animated.View style={[StyleSheet.absoluteFill, b]}>{band('nl2', '#4FD8E8', 'M0 54Q90 84 170 46T320 58T400 44V130Q310 108 230 132T90 124T0 134Z')}</Animated.View>
  </View>;
}
function Flug({ breite, oben, b, dauer, ab, ruhig, children }: { breite: number; oben: number; b: number; dauer: number; ab: number; ruhig: boolean; children: ReactNode }) {
  const t = useSharedValue(0);
  useEffect(() => { if (ruhig) return; t.set(withRepeat(withTiming(1, { duration: dauer, easing: Easing.linear }), -1)); return () => cancelAnimation(t); }, [t, dauer, ruhig]);
  const stil = useAnimatedStyle(() => ({ transform: [{ translateX: -b + ((t.get() + ab) % 1) * (breite + b * 2) }, { translateY: Math.sin(t.get() * Math.PI * 8) * 4 }] }));
  return <Animated.View style={[{ position: 'absolute', left: 0, top: oben, width: b, height: b * 0.55 }, stil]}>{children}</Animated.View>;
}
function Schweben({ links, oben, ruhig, children }: { links: number; oben: number; ruhig: boolean; children: ReactNode }) {
  const x = useSharedValue(0), y = useSharedValue(0);
  useEffect(() => {
    if (ruhig) return;
    const s = Easing.inOut(Easing.sin);
    x.set(withRepeat(withSequence(withTiming(-30, { duration: 5200, easing: s }), withTiming(-30, { duration: 2600 }), withTiming(12, { duration: 1300, easing: s }), withTiming(0, { duration: 3400, easing: s })), -1));
    y.set(withRepeat(withTiming(9, { duration: 1700, easing: s }), -1, true));
    return () => { cancelAnimation(x); cancelAnimation(y); };
  }, [x, y, ruhig]);
  const stil = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }, { translateY: y.get() }, { rotate: `${x.get() * 0.08}deg` }] }));
  return <Animated.View style={[{ position: 'absolute', left: links, top: oben, width: 56, height: 46 }, stil]}>{children}</Animated.View>;
}
export function Zeppelin({ nacht }: { nacht?: boolean }) {
  const l = nacht ? imMondlicht : (c: string) => c;
  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 55" aria-hidden>
      <Path d="M10 20L-1 8Q-3 24 -1 40L10 30Z" transform="translate(3 0)" fill={l(FARBE.blau)} />
      <Ellipse cx={54} cy={24} rx={45} ry={19} fill={l(FARBE.koralle)} /><Path d="M10 20Q54 6 98 20Q90 5 54 5Q18 5 10 20Z" fill={l('#ff9486')} /><Path d="M10 27Q54 36 98 27" stroke="#ffffff" strokeWidth={4} fill="none" opacity={nacht ? 0.6 : 1} />
      <Rect x={40} y={43} width={28} height={10} rx={5} fill={l('#26304a')} />{[46, 54, 62].map((x) => <Circle key={x} cx={x} cy={48} r={2} fill={nacht ? '#FFE08A' : '#BFE4FF'} />)}
    </Svg>
  );
}
export function Ufo({ nacht }: { nacht?: boolean }) {
  const l = nacht ? imMondlicht : (c: string) => c;
  return (
    <Svg width="100%" height="100%" viewBox="0 0 70 58" aria-hidden>
      <Path d="M26 32L16 58H54L44 32Z" fill={FARBE.gelb} opacity={nacht ? 0.45 : 0.28} />
      <Path d="M20 22Q20 3 35 3Q50 3 50 22Z" fill={l('#BFE4FF')} /><Circle cx={35} cy={15} r={7.4} fill={l(FARBE.gruen)} /><Rect x={31} y={11} width={2.4} height={6} rx={1.2} fill="#111318" /><Rect x={36.6} y={11} width={2.4} height={6} rx={1.2} fill="#111318" />
      <Ellipse cx={35} cy={26} rx={33} ry={9.5} fill={l('#9aa8b4')} /><Ellipse cx={35} cy={23} rx={33} ry={8} fill={l('#dfe6ea')} />
      {[11, 23, 35, 47, 59].map((x, i) => <Circle key={x} cx={x} cy={i % 4 ? (i === 2 ? 30 : 29) : 26} r={2.4} fill={i % 2 ? FARBE.gelb : FARBE.koralle} />)}
    </Svg>
  );
}
/** Kleines Bild für den Laden. */
export function SeltenBild({ id, g }: { id: string; g: number }) {
  return (
    <View aria-hidden style={{ width: g, height: g, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: id === 'selten-nordlicht' ? '#0C1636' : '#BFE4FF' }}>
      {id === 'selten-regenbogen' && <Regenbogen b={g * 0.8} />}
      {id === 'selten-nordlicht' && <Nordlicht breite={g} hoehe={g} ruhig />}
      {id === 'selten-zeppelin' && <View style={{ width: g * 0.78, height: g * 0.44 }}><Zeppelin /></View>}
      {id === 'selten-ufo' && <View style={{ width: g * 0.7, height: g * 0.58 }}><Ufo /></View>}
    </View>
  );
}
