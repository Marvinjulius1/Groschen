import { memo, useEffect, useMemo } from 'react';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import type { Farbname } from '@/content/typen';
import { Zeichnung } from './Bild';
import { ABSTAND, BAHNHOF, GLEIS, reihenmitte, welt, zeichneAuto, zeichneZug } from './zeichnen';

/** Die Straße vor Reihe k läuft quer durch die Stadt, von -L (oben) bis L (unten). */
const L = 1.5 * ABSTAND, HALB = ABSTAND / 2;
export interface Fahrt { k: number; vor: 1 | -1; farbe: Farbname; bus: boolean; dauer: number; warte: number }
const MOEGLICH: Fahrt[] = [
  { k: 1, vor: 1, farbe: 'koralle', bus: false, dauer: 21000, warte: 600 }, { k: 2, vor: -1, farbe: 'gelb', bus: true, dauer: 30000, warte: 3000 },
  { k: 0, vor: -1, farbe: 'blau', bus: false, dauer: 23000, warte: 9000 }, { k: 3, vor: 1, farbe: 'blau', bus: true, dauer: 32000, warte: 5000 },
  { k: 4, vor: 1, farbe: 'rosa', bus: false, dauer: 22000, warte: 2000 }, { k: 5, vor: -1, farbe: 'gruen', bus: false, dauer: 24000, warte: 7000 }, { k: 2, vor: 1, farbe: 'koralle', bus: false, dauer: 20000, warte: 12000 },
];
/** Je mehr Gebäude stehen, desto mehr fährt. */
export const fahrten = (gebaut: number) => MOEGLICH.slice(0, gebaut === 0 ? 0 : Math.min(MOEGLICH.length, 1 + Math.floor(gebaut / 4)));

/** Ein gemeinsamer Takt je Fahrzeug, damit es beim Wechsel der Ebene nicht springt. */
export function useFahrt(f: Fahrt | undefined) {
  const t = useSharedValue(0), an = !!f, dauer = f?.dauer ?? 1, warte = f?.warte ?? 0;
  useEffect(() => {
    if (!an) return;
    t.set(withDelay(warte, withRepeat(withTiming(1, { duration: dauer, easing: Easing.linear }), -1)));
    return () => { cancelAnimation(t); t.set(0); };
  }, [t, an, dauer, warte]);
  return t;
}
/** Zeichnet das Fahrzeug nur, solange es in der Lücke hinter Reihe `luecke` fährt. So verschwindet es hinter Häusern. */
export const Auto = memo(function Auto({ f, t, luecke, m, nacht }: { f: Fahrt; t: SharedValue<number>; luecke: number; m: number; nacht: boolean }) {
  const achse = f.k % 2 ? 'x' : 'y', teil = f.k - luecke; // 1: untere, 0: mittlere, -1: obere Strecke
  const bild = useMemo(() => zeichneAuto(achse, f.vor, f.farbe, f.bus), [achse, f]);
  const spur = HALB + (achse === 'x' ? 0.27 : -0.27) * f.vor, punkt = (u: number) => (achse === 'x' ? welt(reihenmitte(f.k), u, spur) : welt(reihenmitte(f.k), spur, u));
  const [ax, ay] = punkt(-L), [bx, by] = punkt(L), r = 38 * m, vor = f.vor;
  const stil = useAnimatedStyle(() => {
    const q = t.get(), p = vor === 1 ? q : 1 - q, u = (p * 2 - 1) * L, hier = q > 0 && (teil === 1 ? u >= HALB : teil === 0 ? u > -HALB && u < HALB : u <= -HALB);
    return { opacity: hier ? 1 : 0, transform: [{ translateX: (ax + (bx - ax) * p) * m - r }, { translateY: (ay + (by - ay) * p) * m - r }] };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: 2 * r, height: 2 * r }, stil]}><Zeichnung flaechen={bild} nacht={nacht} box={[-38, -38, 76, 76]} /></Animated.View>;
});

/** Der Zug kommt herein, hält am Bahnsteig und fährt weiter. ruhig: Er steht einfach da. */
const HALT = -0.3, RUNDE = 26000;
export const Zug = memo(function Zug({ m, nacht, ruhig, farbe }: { m: number; nacht: boolean; ruhig: boolean; farbe: string }) {
  const zug = useMemo(() => zeichneZug(farbe), [farbe]);
  const t = useSharedValue(ruhig ? 0.4 : 0), [x0, y0] = welt(BAHNHOF, GLEIS, 0);
  useEffect(() => {
    if (ruhig) { t.set(0.4); return; }
    t.set(0); t.set(withRepeat(withTiming(1, { duration: RUNDE, easing: Easing.linear }), -1));
    return () => cancelAnimation(t);
  }, [t, ruhig]);
  const stil = useAnimatedStyle(() => {
    const q = t.get(), an = Math.min(1, q / 0.2), ab = Math.max(0, (q - 0.5) / 0.25);
    const u = ab > 0 ? HALT + 12 * ab * ab : HALT - 8 * (1 - an) * (1 - an);
    return { opacity: q < 0.76 ? 1 : 0, transform: [{ translateX: -u * 18 * m }, { translateY: u * 9 * m }] };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: (x0 - 64) * m, top: (y0 - 46) * m, width: 128 * m, height: 92 * m }, stil]}><Zeichnung flaechen={zug} nacht={nacht} box={[-64, -46, 128, 92]} /></Animated.View>;
});
