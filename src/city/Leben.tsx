import { memo, useEffect, useMemo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Ellipse, Path } from 'react-native-svg';
import type { Deko, Gebaeude } from '@/content/typen';
import { Zeichnung } from './Bild';
import { DREHT, mitte, ortVon, ortVonDeko, welt, WELT, zeichneRad, zeichneSchwebendes } from './zeichnen';
import type { Jahreszeit } from './zeit';

/** Läuft endlos von 0 bis 1. */
function useTakt(dauer: number, warte = 0, hinUndHer = false, an = true) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (!an) return;
    t.set(withDelay(warte, withRepeat(withTiming(1, { duration: dauer, easing: hinUndHer ? Easing.inOut(Easing.sin) : Easing.linear }), -1, hinUndHer)));
    return () => cancelAnimation(t);
  }, [t, dauer, warte, hinUndHer, an]);
  return t;
}
const Ort = ({ x, y, b, h, m, stil, children }: { x: number; y: number; b: number; h: number; m: number; stil: object; children?: ReactNode }) =>
  <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: (x - b / 2) * m, top: (y - h / 2) * m, width: b * m, height: h * m }, stil]}>{children}</Animated.View>;

/** Riesenrad und Windrad drehen sich. Mit "Bewegung reduzieren" stehen sie still. */
export const Rad = memo(function Rad({ k, d, m, nacht, ruhig }: { k: number; d: Deko; m: number; nacht: boolean; ruhig: boolean }) {
  const { hoch, r, dauer } = DREHT[d.art]!, t = useTakt(dauer, 0, false, !ruhig), [x, y] = welt(mitte(k), ...ortVonDeko(d.ort));
  const bild = useMemo(() => zeichneRad(d.art, d.farbe), [d]);
  const stil = useAnimatedStyle(() => ({ transform: [{ rotate: `${t.get() * 360}deg` }] }));
  return <Ort x={x} y={y - hoch} b={2 * r} h={2 * r} m={m} stil={stil}><Zeichnung flaechen={bild} nacht={nacht} box={[-r, -r, 2 * r, 2 * r]} /></Ort>;
});
/** Ballon, Drohnen, Datenwürfel und alles andere, was über einem ganz ausgebauten Haus schwebt. */
export const Schweber = memo(function Schweber({ k, g, m, nacht, ruhig, leuchtet }: { leuchtet: boolean; k: number; g: Gebaeude; m: number; nacht: boolean; ruhig: boolean }) {
  const i = g.platz[0] * 3 + g.platz[1] + k, t = useTakt(2300 + i * 130, i * 90, true, !ruhig), o = ortVon(k, g, 3);
  const bild = useMemo(() => zeichneSchwebendes(k, g, leuchtet), [k, g, leuchtet]);
  const stil = useAnimatedStyle(() => ({ transform: [{ translateY: (t.get() * -7 + 2) * m }, { translateX: (t.get() - 0.5) * 3 * m }] }));
  const h = o.hoehe + 130; // Der Ballon ist das höchste Stück.
  return <Ort x={o.x} y={o.y + 20 - h / 2} b={140} h={h} m={m} stil={stil}><Zeichnung flaechen={bild} nacht={nacht} box={[o.x - 70, o.y + 20 - h, 140, h]} /></Ort>;
});
/** Wasser im Brunnen: Tropfen springen aus der oberen Schale, unten laufen Ringe. */
export const Brunnenwasser = memo(function Brunnenwasser({ x, y, m, nacht }: { x: number; y: number; m: number; nacht: boolean }) {
  return <>{[0, 1].map((i) => <Ring key={i} i={i} x={x} y={y - 6} m={m} />)}{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <Tropfen key={i} i={i} x={x} y={y - 29} m={m} nacht={nacht} />)}</>;
});
function Tropfen({ i, x, y, m, nacht }: { i: number; x: number; y: number; m: number; nacht: boolean }) {
  const t = useTakt(1150, i * 143), weit = Math.cos((i * 2.4) + 0.4) * 15;
  const stil = useAnimatedStyle(() => { const p = t.get(); return { opacity: interpolate(p, [0, 0.08, 0.85, 1], [0, 1, 1, 0]), transform: [{ translateX: weit * p * m }, { translateY: (-26 * p + 48 * p * p) * m }] }; });
  return <Ort x={x} y={y} b={3} h={3.6} m={m} stil={[{ borderRadius: 2 * m, backgroundColor: nacht ? '#A9C3FF' : '#ffffff' }, stil]} />;
}
function Ring({ i, x, y, m }: { i: number; x: number; y: number; m: number }) {
  const t = useTakt(2600, i * 1300), stil = useAnimatedStyle(() => { const p = t.get(); return { opacity: 0.7 * (1 - p), transform: [{ scaleX: 0.3 + p * 0.7 }, { scaleY: (0.3 + p * 0.7) / 2 }] }; });
  return <Ort x={x} y={y} b={44} h={44} m={m} stil={[{ borderRadius: 22 * m, borderWidth: 1.4 * m, borderColor: '#ffffff' }, stil]} />;
}
/** Dampf über einem Dach. */
export const Rauch = memo(function Rauch({ x, y, m, nacht }: { x: number; y: number; m: number; nacht: boolean }) {
  return [0, 1, 2].map((i) => <Wolke key={i} i={i} x={x} y={y} m={m} nacht={nacht} />);
});
function Wolke({ i, x, y, m, nacht }: { i: number; x: number; y: number; m: number; nacht: boolean }) {
  const t = useTakt(4800, i * 1600);
  const stil = useAnimatedStyle(() => { const p = t.get(); return { opacity: interpolate(p, [0, 0.15, 1], [0, 0.8, 0]), transform: [{ translateX: p * 13 * m }, { translateY: -p * 34 * m }, { scale: 0.45 + p }] }; });
  return <Ort x={x} y={y} b={14} h={14} m={m} stil={[{ borderRadius: 7 * m, backgroundColor: nacht ? '#7486AD' : '#ffffff' }, stil]} />;
}
/** Wolkenschatten ziehen über die Stadt. */
export const Wolkenschatten = memo(function Wolkenschatten({ m }: { m: number }) { return [[90, 70000, 0], [330, 88000, 26000], [600, 76000, 48000]].map(([y, d, w]) => <Schatten key={y} y={y} dauer={d} warte={w} m={m} />); });
function Schatten({ y, dauer, warte, m }: { y: number; dauer: number; warte: number; m: number }) {
  const t = useTakt(dauer, warte), stil = useAnimatedStyle(() => ({ transform: [{ translateX: (-190 + t.get() * (WELT.b + 380)) * m }] }));
  return <Ort x={0} y={y} b={180} h={70} m={m} stil={stil}><Svg width="100%" height="100%" viewBox="0 0 180 70" aria-hidden><Path d="M30 50Q4 48 14 34Q24 22 44 28Q52 8 84 12Q108 6 120 24Q150 18 160 34Q170 50 140 52Z" fill="#0b3f5a" opacity={0.09} /></Svg></Ort>;
}
/** Drei Vögel ziehen ab und zu vorbei. */
export const Voegel = memo(function Voegel({ m }: { m: number }) {
  const t = useTakt(26000, 2500), fl = useTakt(260, 0, true);
  const flug = useAnimatedStyle(() => { const p = Math.min(1, t.get() * 1.9); return { opacity: p > 0 && p < 1 ? 1 : 0, transform: [{ translateX: (-60 + p * (WELT.b + 120)) * m }, { translateY: (480 - p * 370 + Math.sin(p * 9) * 9) * m }] }; });
  const schlag = useAnimatedStyle(() => ({ transform: [{ scaleY: 0.35 + fl.get() * 0.65 }] }));
  return <Ort x={0} y={0} b={52} h={34} m={m} stil={flug}>{[[0, 12], [18, 0], [32, 16]].map(([x, y]) => <Animated.View key={x} style={[{ position: 'absolute', left: x * m, top: y * m, width: 16 * m, height: 9 * m }, schlag]}><Svg width="100%" height="100%" viewBox="0 0 16 9" aria-hidden><Path d="M1 2Q5 0 8 7Q11 0 15 2" stroke="#26323F" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" fill="none" /></Svg></Animated.View>)}</Ort>;
});
/** Glühwürmchen in den Parks. */
const WUERMER = [[338, 470], [362, 520], [30, 405], [52, 440], [350, 335], [22, 268], [48, 300], [364, 190], [330, 555], [16, 552], [40, 585], [352, 60]];
export const Gluehwuermchen = memo(function Gluehwuermchen({ m }: { m: number }) { return WUERMER.map(([x, y], i) => <Wurm key={i} x={x} y={y} i={i} m={m} />); });
function Wurm({ x, y, i, m }: { x: number; y: number; i: number; m: number }) {
  const an = useTakt(1300 + (i % 4) * 370, i * 240, true), t = useTakt(9000 + i * 700);
  const stil = useAnimatedStyle(() => { const w = t.get() * 2 * Math.PI; return { opacity: 0.1 + an.get() * 0.9, transform: [{ translateX: Math.cos(w + i) * 13 * m }, { translateY: Math.sin(2 * w + i) * 8 * m }] }; });
  return <Ort x={x} y={y} b={3.4} h={3.4} m={m} stil={[{ borderRadius: 2 * m, backgroundColor: '#E4FF7A', boxShadow: '0 0 7px 2px rgba(214,255,90,0.65)' }, stil]} />;
}
/** Schnee, Blüten, Pusteblumen oder Laub. Nur ein paar, damit die Stadt gut zu sehen bleibt. */
const FARBEN: Record<Jahreszeit, string[]> = { winter: ['#ffffff'], fruehling: ['#ff9ec4', '#ffd3e4'], sommer: ['#ffffff', '#fff3c9'], herbst: ['#ff8a3c', '#ffc800', '#d9582b'] };
export const Saison = memo(function Saison({ zeit, m }: { zeit: Jahreszeit; m: number }) { return Array.from({ length: zeit === 'winter' ? 22 : zeit === 'sommer' ? 7 : 12 }, (_, i) => <Flocke key={`${zeit}${i}`} i={i} zeit={zeit} m={m} />); });
function Flocke({ i, zeit, m }: { i: number; zeit: Jahreszeit; m: number }) {
  const t = useTakt(15000 + (i % 5) * 2600, 0), x = (i * 73) % WELT.b, ab = (i * 0.377) % 1, winter = zeit === 'winter', gr = winter ? 3 + (i % 3) : 5.5;
  const stil = useAnimatedStyle(() => { const p = (t.get() + ab) % 1; return { opacity: interpolate(p, [0, 0.08, 0.9, 1], [0, 0.9, 0.9, 0]), transform: [{ translateX: Math.sin(p * 14 + i) * 16 * m }, { translateY: p * WELT.h * m }, { rotate: winter ? '0deg' : `${p * 900 + i * 40}deg` }] }; });
  return <Ort x={x} y={0} b={gr} h={winter ? gr : gr * 0.62} m={m} stil={[{ borderRadius: gr * m, borderTopLeftRadius: winter ? gr * m : 0, backgroundColor: FARBEN[zeit][i % FARBEN[zeit].length] }, stil]} />;
}
/** Zum neuen Gebäude: am Tag Konfetti, nachts Feuerwerk. */
const BUNT = ['#ffc800', '#ff5c49', '#7fddaa', '#ff9ec4', '#7fa6ff', '#ffffff'];
export function Fest({ x, y, m, nacht }: { x: number; y: number; m: number; nacht: boolean }) {
  const stoesse = nacht ? [[0, -46, 620], [-34, -22, 900], [32, -30, 1080]] : [[0, -8, 620]], n = nacht ? 12 : 26;
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}>{stoesse.flatMap(([dx, dy, w], s) => Array.from({ length: n }, (_, i) => <Schnipsel key={`${s}${i}`} x={x + dx} y={y + dy} w={(i / n) * 2 * Math.PI + s} i={i + s} warte={w} m={m} nacht={nacht} />))}</View>;
}
function Schnipsel({ x, y, w, i, warte, m, nacht }: { x: number; y: number; w: number; i: number; warte: number; m: number; nacht: boolean }) {
  const t = useSharedValue(0), weit = nacht ? 38 : 34 + (i % 4) * 15;
  useEffect(() => { t.set(withDelay(warte, withTiming(1, { duration: nacht ? 850 : 1500, easing: Easing.out(Easing.cubic) }))); }, [t, warte, nacht]);
  const stil = useAnimatedStyle(() => { const p = t.get(); return { opacity: p === 0 ? 0 : interpolate(p, [0, 0.7, 1], [1, 1, 0]), transform: [{ translateX: Math.cos(w) * weit * p * m }, { translateY: (Math.sin(w) * weit * p * (nacht ? 1 : 0.7) + (nacht ? 14 : 62) * p * p - (nacht ? 0 : 34 * p)) * m }, { rotate: nacht ? `${w}rad` : `${p * 700 + i * 50}deg` }] }; });
  return <Ort x={x} y={y} b={nacht ? 8 * 0.9 : 5} h={nacht ? 2.6 : 3.4} m={m} stil={[{ borderRadius: nacht ? 2 * m : 1, backgroundColor: BUNT[i % 6] }, nacht && { boxShadow: `0 0 8px 1px ${BUNT[i % 6]}` }, stil]} />;
}
/** Nachts trägt Groschen eine Schlafmütze. Wach ist er trotzdem. */
export const Muetze = ({ g }: { g: number }) => (
  <View pointerEvents="none" style={{ position: 'absolute', left: g * 0.16, top: -g * 0.3, width: g * 0.92, height: g * 0.56 }}>
    <Svg width="100%" height="100%" viewBox="0 0 92 56" aria-hidden><Path d="M8 46Q14 2 50 5Q80 9 82 36Q66 24 60 44Z" fill="#7FA6FF" /><Path d="M22 22Q34 26 38 44M42 6Q56 14 58 38" stroke="#ffffff" strokeWidth={5} fill="none" /><Path d="M9 47H61" stroke="#ffffff" strokeWidth={11} strokeLinecap="round" /><Ellipse cx={82} cy={40} rx={8} ry={8} fill="#ffffff" /></Svg>
  </View>
);
