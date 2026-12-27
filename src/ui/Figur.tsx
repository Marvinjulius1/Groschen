import { useEffect, useId, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { Farbname, Mimik } from '@/content/typen';
import { useGefuehl, useRuhig } from '@/lib/gefuehl';
import { useStand } from '@/state/stand';
import { useThema } from '@/ui/Thema';
import { Outfit } from './Outfit';
import { F } from './theme';

/** Die Figur "Pur": eine glatte Münze. Ihre Mimik steckt nur in den Augen. Sie blinzelt und schaut sich um. */
export function Figur({ groesse = 100, mimik = 'neutral', schatten = true, outfit }: { /** Zum Anprobieren. null: ohne. Sonst trägt die Figur, was gerade gewählt ist. */ outfit?: string | null; groesse?: number; mimik?: Gesicht; schatten?: boolean }) {
  useThema();
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const ruhig = useRuhig(), gewaehlt = useStand().stand.outfit, an = outfit === undefined ? gewaehlt : outfit;
  const lid = useSharedValue(1), bx = useSharedValue(0), by = useSharedValue(0);
  useEffect(() => {
    if (ruhig) return;
    let t: ReturnType<typeof setTimeout>, n = 0;
    const e = groesse / 120, sanft = { duration: 190, easing: Easing.out(Easing.quad) };
    const runde = () => {
      t = setTimeout(() => {
        const zu = () => withSequence(withTiming(0.12, { duration: 70 }), withTiming(1, { duration: 100 }));
        lid.set(Math.random() < 0.25 ? withSequence(zu(), zu()) : zu());
        if (++n % 2 === 0) {
          const [x, y] = mimik === 'denkt' ? [Math.random() < 0.5 ? -14 : 3, -3] : [Math.random() < 0.5 ? -11 : 8, Math.random() * 8 - 4];
          bx.set(withSequence(withTiming(x * e, sanft), withDelay(850, withTiming(0, sanft))));
          by.set(withSequence(withTiming(y * e, sanft), withDelay(850, withTiming(0, sanft))));
        }
        runde();
      }, 1700 + Math.random() * 2300);
    };
    runde();
    return () => { clearTimeout(t); [lid, bx, by].forEach(cancelAnimation); lid.set(1); bx.set(0); by.set(0); };
  }, [ruhig, groesse, mimik, lid, bx, by]);
  const blick = useAnimatedStyle(() => ({ transform: [{ translateX: bx.get() }, { translateY: by.get() }, { scaleY: lid.get() }] }));
  return (
    <View style={{ width: groesse, height: groesse }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
      <Svg width={groesse} height={groesse} viewBox="0 0 120 120">
        {schatten && <Ellipse cx={62} cy={113} rx={34} ry={5} fill={F.schwarz} opacity={0.12} />}
        <Koerper id={id} />
      </Svg>
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0, transformOrigin: '50% 45%' }, blick]}>
        <Svg width={groesse} height={groesse} viewBox="0 0 120 120"><G transform="rotate(-7 60 60)"><Augen mimik={mimik} /></G></Svg>
      </Animated.View>
      {an && <Outfit id={an} g={groesse} />}
    </View>
  );
}
export type Gesicht = Mimik | 'zwinkert' | 'staunt';
/** Hell, dunkel und Rand je Farbe. Gelb ist Groschen selbst, die anderen gibt es für Avatare. */
const LACK: Record<Farbname, [string, string, string, string]> = {
  gelb: ['#FFE066', '#FFC100', '#FFB300', '#E88700'], gruen: ['#6FE3A5', '#1FC274', '#12A35C', '#00743B'], blau: ['#8DB6FF', '#4C86FF', '#2B66F0', '#0A3FBF'],
  koralle: ['#FFA598', '#FF7766', '#F55642', '#C93624'], rosa: ['#FFD0E3', '#FF9EC4', '#F47FAD', '#CF5588'],
};
function Augen({ mimik }: { mimik: Gesicht }) {
  useThema();
  const auge = (x: number, y: number, w = 9, h = 21, dreh = 0) => <Rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={Math.min(w, h) / 2} fill={F.schwarz} transform={dreh ? `rotate(${dreh} ${x} ${y})` : undefined} />;
  const bogen = (d: string) => <Path d={d} stroke={F.schwarz} strokeWidth={7} strokeLinecap="round" fill="none" />;
  switch (mimik) {
    case 'froh': return bogen('M40 60 Q47 49 54 60 M65 60 Q72 49 79 60');
    case 'frech': return <>{auge(47, 56)}{auge(72, 59, 15, 7, -8)}</>;
    case 'zwinkert': return <>{auge(47, 56)}{bogen('M64 60 Q72 50 80 60')}</>;
    case 'denkt': return <>{auge(52, 48, 9, 17)}{auge(77, 48, 9, 17)}</>;
    case 'staunt': return <>{auge(46, 54, 16, 24)}{auge(73, 54, 16, 24)}</>;
    default: return <>{auge(47, 56)}{auge(72, 56)}</>;
  }
}
/** Die Münze selbst, ohne eigene Zeichenfläche. Ohne mimik bleibt das Gesicht leer. So kann ein Avatar noch etwas aufsetzen. */
export function Koerper({ id, mimik, farbe = 'gelb', children }: { id: string; mimik?: Gesicht; farbe?: Farbname; children?: ReactNode }) {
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
        {mimik && <Augen mimik={mimik} />}
        {children}
      </G>
    </>
  );
}

export type Auftritt = 'da' | 'faellt' | 'kante' | 'schwebt';
/** Reanimated rechnet sonst mit einer trägen Masse von 4. Dann schwingt alles viel zu lange nach. */
const feder = (damping = 11, stiffness = 220) => ({ damping, stiffness, mass: 1 });
const rein = Easing.in(Easing.quad), raus = Easing.out(Easing.quad), welle = Easing.inOut(Easing.sin);
/**
 * Die Figur in Bewegung. "faellt" = verstanden (drei Arten zu landen), "kante" = bleibt kurz auf der Kante stehen und kippt dann um.
 * Danach atmet sie, macht ab und zu eine kleine Geste und kichert beim Antippen. Mit "Bewegung reduzieren" steht sie still.
 */
export function BewegteFigur({ auftritt, hoehe = 260, groesse = 100, mimik = 'neutral', schatten = true, funken, warte = 0, kopf, outfit }: { outfit?: string | null; /** Etwas auf dem Kopf, das alle Bewegungen mitmacht. */ kopf?: ReactNode; auftritt: Auftritt; hoehe?: number; groesse?: number; mimik?: Mimik; schatten?: boolean; funken?: boolean; warte?: number }) {
  useThema();
  const ruhig = useRuhig(), g = useGefuehl();
  // Schon das erste Bild zeigt den Anfang der Bewegung, sonst blitzt die Figur kurz am Ziel auf.
  const y = useSharedValue(ruhig ? 0 : auftritt === 'faellt' ? -hoehe : auftritt === 'kante' ? -hoehe * 0.6 : 0), breit = useSharedValue(auftritt === 'kante' && !ruhig ? 0.16 : 1), hoch = useSharedValue(1), dreh = useSharedValue(0);
  // Gesten laufen auf eigenen Werten und stören den Auftritt nicht.
  const gy = useSharedValue(0), gdreh = useSharedValue(0), gbreit = useSharedValue(1), atem = useSharedValue(0);
  const sicht = useSharedValue(warte && !ruhig ? 0 : 1);
  const [art] = useState(() => Math.floor(Math.random() * 3));
  const [kurz, setKurz] = useState<Gesicht>();

  useEffect(() => {
    y.set(0); breit.set(1); hoch.set(1); dreh.set(0);
    if (ruhig) { sicht.set(1); return; }
    if (warte) sicht.set(withDelay(warte, withTiming(1, { duration: 40 })));
    if (auftritt === 'faellt') {
      const federt = withSpring(1, feder());
      y.set(-hoehe);
      y.set(withDelay(warte, withSequence(withTiming(0, { duration: 430, easing: rein }), withTiming(art === 2 ? -groesse * 0.42 : -groesse * 0.18, { duration: art === 2 ? 190 : 130, easing: raus }), withTiming(0, { duration: art === 2 ? 190 : 130, easing: rein }))));
      if (art === 0) breit.set(withDelay(warte, withSequence(withTiming(0.12, { duration: 140 }), withTiming(1, { duration: 140 }), withTiming(1, { duration: 150 }), withTiming(1.14, { duration: 70 }), federt)));
      else breit.set(withDelay(warte + 430, withSequence(withTiming(1.16, { duration: 70 }), federt)));
      if (art === 1) { dreh.set(-360); dreh.set(withDelay(warte, withTiming(0, { duration: 430, easing: raus }))); }
      if (art === 2) dreh.set(withDelay(warte + 430, withSequence(withTiming(360, { duration: 380 }), withTiming(0, { duration: 0 }))));
      hoch.set(withDelay(warte + 430, withSequence(withTiming(0.82, { duration: 70 }), withSpring(1, feder(10, 260)))));
    } else if (auftritt === 'kante') {
      y.set(-hoehe * 0.6);
      y.set(withDelay(warte, withTiming(0, { duration: 330, easing: rein })));
      breit.set(0.16);
      breit.set(withDelay(warte + 1050, withSpring(1, feder(15, 170))));
      dreh.set(withDelay(warte + 330, withSequence(withTiming(7, { duration: 170 }), withTiming(-6, { duration: 210 }), withTiming(4, { duration: 180 }), withTiming(0, { duration: 160 }))));
    } else if (auftritt === 'schwebt') {
      y.set(withRepeat(withSequence(withTiming(-8, { duration: 1500, easing: welle }), withTiming(0, { duration: 1500, easing: welle })), -1));
    } else {
      hoch.set(0.8); breit.set(1.1);
      hoch.set(withSpring(1, feder(9, 190))); breit.set(withSpring(1, feder(9, 190)));
    }
  }, [auftritt, ruhig, hoehe, groesse, art, warte, sicht, y, breit, hoch, dreh]);

  useEffect(() => {
    if (ruhig) return;
    let t: ReturnType<typeof setTimeout>, zurueck: ReturnType<typeof setTimeout>;
    atem.set(withDelay(1500, withRepeat(withSequence(withTiming(1, { duration: 1300, easing: welle }), withTiming(0, { duration: 1300, easing: welle })), -1)));
    const zeige = (m: Gesicht, ms: number) => { setKurz(m); zurueck = setTimeout(() => setKurz(undefined), ms); };
    const huepf = (h: number) => withSequence(withTiming(-groesse * h, { duration: 170, easing: raus }), withTiming(0, { duration: 170, easing: rein }));
    const gesten = [
      () => gy.set(withSequence(huepf(0.13), huepf(0.06))),
      () => gdreh.set(withSequence(withTiming(-9, { duration: 130 }), withTiming(9, { duration: 200 }), withTiming(-5, { duration: 160 }), withSpring(0, feder()))),
      () => { gdreh.set(withSequence(withTiming(11, { duration: 260, easing: raus }), withDelay(700, withSpring(0, feder())))); zeige('zwinkert', 900); },
      () => { gy.set(huepf(0.1)); zeige('staunt', 750); },
      () => gbreit.set(withSequence(withTiming(0.1, { duration: 150 }), withTiming(1, { duration: 150 }), withTiming(0.1, { duration: 150 }), withSpring(1, feder(15)))),
    ];
    let letzte = -1;
    const runde = () => { t = setTimeout(() => { let n = Math.floor(Math.random() * gesten.length); if (n === letzte) n = (n + 1) % gesten.length; letzte = n; gesten[n](); runde(); }, 4200 + Math.random() * 3800); };
    runde();
    return () => { clearTimeout(t); clearTimeout(zurueck); setKurz(undefined); [gy, gdreh, gbreit, atem].forEach(cancelAnimation); gy.set(0); gdreh.set(0); gbreit.set(1); atem.set(0); };
  }, [ruhig, groesse, auftritt, gy, gdreh, gbreit, atem]);

  const kitzeln = () => {
    g.tipp();
    setKurz('froh'); setTimeout(() => setKurz(undefined), 900);
    if (ruhig) return;
    gy.set(withSequence(withTiming(-groesse * 0.24, { duration: 190, easing: raus }), withTiming(0, { duration: 190, easing: rein })));
    gbreit.set(withSequence(withTiming(0.1, { duration: 95 }), withTiming(1, { duration: 95 }), withTiming(0.1, { duration: 95 }), withTiming(1, { duration: 95 }), withTiming(1.12, { duration: 70 }), withSpring(1, feder())));
  };
  const stil = useAnimatedStyle(() => ({ opacity: sicht.get(), transform: [{ translateY: y.get() + gy.get() }, { rotate: `${dreh.get() + gdreh.get()}deg` }, { scaleX: breit.get() * gbreit.get() * (1 - atem.get() * 0.012) }, { scaleY: hoch.get() * (1 + atem.get() * 0.022) }] }));
  // Der Schatten bleibt am Boden und wird blasser, je höher die Figur ist.
  const boden = useAnimatedStyle(() => { const nah = Math.max(0, 1 + (y.get() + gy.get()) / groesse); return { opacity: 0.12 * nah, transform: [{ scaleX: (0.6 + 0.4 * nah) * breit.get() * gbreit.get() }] }; });
  // Überschläge drehen sich um die Mitte, alles andere steht auf dem Boden.
  const salto = auftritt === 'faellt' && art > 0;
  return (
    <Pressable onPress={kitzeln} accessible={false} focusable={false} aria-hidden style={{ width: groesse, height: groesse }}>
      {schatten && <Animated.View style={[{ position: 'absolute', left: groesse * 0.233, top: groesse * 0.9, width: groesse * 0.567, height: groesse * 0.083 }, boden]}><Svg width="100%" height="100%" viewBox="0 0 68 10"><Ellipse cx={34} cy={5} rx={34} ry={5} fill={F.schwarz} /></Svg></Animated.View>}
      {funken && !ruhig && FUNKEN.map(([w, f], i) => <Funke key={i} winkel={w} farbe={f} groesse={groesse} warte={warte} />)}
      <Animated.View style={[{ transformOrigin: salto ? '50% 50%' : '50% 94%' }, stil]}><Figur groesse={groesse} mimik={kurz ?? mimik} schatten={false} outfit={outfit} />{kopf}</Animated.View>
    </Pressable>
  );
}
const FUNKEN: [number, string][] = [[-165, F.koralle], [-130, F.gruen], [-100, F.blau], [-72, F.gelb], [-42, F.koralle], [-14, F.gruen]];
/** Ein bunter Punkt, der beim Aufprall wegspringt. */
function Funke({ winkel, farbe, groesse, warte }: { winkel: number; farbe: string; groesse: number; warte: number }) {
  const w = useSharedValue(0), rad = (winkel * Math.PI) / 180, weit = groesse * 0.82, d = Math.max(7, groesse * 0.1);
  useEffect(() => { w.set(withDelay(warte + 430, withTiming(1, { duration: 620, easing: Easing.out(Easing.cubic) }))); }, [w, warte]);
  const stil = useAnimatedStyle(() => {
    const v = w.get();
    return { opacity: v === 0 ? 0 : 1 - v * v, transform: [{ translateX: Math.cos(rad) * weit * v }, { translateY: Math.sin(rad) * weit * v + v * v * groesse * 0.2 }, { scale: 1.1 - v * 0.6 }] };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: (groesse - d) / 2, top: groesse * 0.6, width: d, height: d, borderRadius: d / 2, backgroundColor: farbe }, stil]} />;
}
