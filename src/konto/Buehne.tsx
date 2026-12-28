/** Die Seite rund ums Anmelden: oben eine Szene, darunter ein Blatt mit dem, was zu tun ist. */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { Zeichnung } from '@/city/Bild';
import { HOECHSTES, zeichneMitDach } from '@/city/haus';
import { useNacht } from '@/city/useNacht';
import { HIMMEL, ortVon } from '@/city/zeichnen';
import { GEBAEUDE, VIERTEL } from '@/content';
import type { Mimik } from '@/content/typen';
import { useRuhig } from '@/lib/gefuehl';
import { RundKnopf, Tipp } from '@/ui/Bausteine';
import { BewegteFigur } from '@/ui/Figur';
import { useOben } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { BREITE, F, passend, schrift, stil, T } from '@/ui/theme';

const RUND = 36;
function useTastatur() {
  const [offen, setOffen] = useState(() => Keyboard.isVisible?.() ?? false);
  useEffect(() => {
    const ios = Platform.OS === 'ios', a = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setOffen(true)), b = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setOffen(false));
    return () => { a.remove(); b.remove(); };
  }, []);
  return offen;
}
/** Beim Tippen macht die Szene Platz, damit Felder und Knopf über der Tastatur bleiben. */
export function Buehne({ grund, hoehe, szene, children, unten, zurueck, schritt, von }: { grund: string; hoehe: number; szene: ReactNode; children: ReactNode; unten?: ReactNode; zurueck?: { art: 'zu' | 'zurueck'; los: () => void }; schritt?: number; von?: number }) {
  useThema();
  const oben = useOben(), r = useSafeAreaInsets(), offen = useTastatur(), ruhig = useRuhig(), { height } = useWindowDimensions();
  const ziel = offen ? oben + 92 : oben + Math.min(hoehe, height * 0.36), h = useSharedValue(ziel);
  useEffect(() => { h.set(ruhig ? ziel : withTiming(ziel, { duration: 240 })); }, [h, ziel, ruhig]);
  const buehne = useAnimatedStyle(() => ({ height: h.get() }));
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: F.weiss }}>
      <Animated.View style={[{ backgroundColor: grund, overflow: 'hidden', alignItems: 'center', justifyContent: 'flex-end' }, buehne]}>{szene}</Animated.View>
      <View style={st.blatt}>
        <ScrollView style={{ width: '100%', maxWidth: BREITE }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 26, paddingBottom: unten ? 14 : Math.max(r.bottom, 18) + 8, gap: 16 }}>{children}</ScrollView>
        {unten && <View style={{ width: '100%', maxWidth: BREITE, paddingHorizontal: 24, paddingTop: 10, paddingBottom: offen ? 12 : Math.max(r.bottom, 18), gap: 10 }}>{unten}</View>}
      </View>
      <View style={{ position: 'absolute', top: oben, left: 16, right: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }} pointerEvents="box-none">
        {zurueck && <RundKnopf name={zurueck.art} label="Zurück" onPress={zurueck.los} />}
        {von && <View accessible accessibilityLabel={`Schritt ${schritt! + 1} von ${von}`} style={{ flex: 1, flexDirection: 'row', gap: 6, paddingRight: 6 }}>{Array.from({ length: von }, (_, k) => <View key={k} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: k <= schritt! ? '#FFFFFF' : 'rgba(255,255,255,0.35)' }} />)}</View>}
      </View>
    </KeyboardAvoidingView>
  );
}
/** Überschrift, die immer in eine Zeile passt. */
export function Titel({ text, unter }: { text: string; unter?: string }) {
  useThema();
  const { width } = useWindowDimensions(), g = passend(text, Math.min(width, BREITE) - 48, 34, 20);
  return <View style={{ gap: 4 }}><Text accessibilityRole="header" style={[T.gross, { fontSize: g, lineHeight: g * 1.2 }]}>{text}</Text>{unter && <Text style={T.neben}>{unter}</Text>}</View>;
}

const MUSTER = ['minijob', 'wohnhaus', 'zinsturm', 'filiale', 'sparturm'], HALB = 72, UNTEN = 16, OBEN = 12;
/** Fünf Häuser in einer Reihe. Wer schon gebaut hat, sieht die eigenen. */
export function StadtSzene({ stufen, mimik }: { stufen: Record<string, number>; mimik: Mimik }) {
  useThema();
  const { width } = useWindowDimensions(), b = Math.min(width, 620), m = b / 400, nacht = useNacht(), himmel = HIMMEL[nacht ? 'nacht' : 'tag'];
  const reihe = useMemo(() => {
    const eigene = GEBAEUDE.filter((g) => stufen[g.id] > 0).slice(-5).map((g) => g.id), ids = [...eigene, ...MUSTER.filter((x) => !eigene.includes(x))].slice(0, 5);
    // Das höchste Haus gehört in die Mitte, sonst verdeckt Groschen es ganz.
    const haus = (id: string) => { const g = GEBAEUDE.find((x) => x.id === id)!, k = VIERTEL.indexOf(g.viertel), s = stufen[id] || 2, o = ortVon(k, g, s); return { id, flaechen: zeichneMitDach(k, g, s, []), box: [o.x - HALB, o.fuss + UNTEN - (HOECHSTES + OBEN + UNTEN), 2 * HALB, HOECHSTES + OBEN + UNTEN] as const, hoch: o.fuss - o.y + o.hoehe }; };
    const l = ids.map(haus).sort((x, y) => x.hoch - y.hoch);
    return [l[0], l[2], l[4], l[3], l[1]];
  }, [stufen]);
  return (
    <View style={{ width: '100%', height: 340, alignItems: 'center', backgroundColor: himmel.oben }}>
      <Svg width={b} height={340} style={{ position: 'absolute' }} aria-hidden>
        {nacht ? <><Circle cx={b * 0.8} cy={92} r={26} fill="#F4F1DC" /><Circle cx={b * 0.8 + 11} cy={84} r={22} fill={himmel.oben} />{[[0.22, 96], [0.4, 60], [0.55, 104], [0.66, 62], [0.93, 140], [0.08, 140]].map(([x, y]) => <Circle key={x} cx={b * x} cy={y} r={2.2} fill="#FFFFFF" />)}</>
          : <><Circle cx={b * 0.82} cy={96} r={30} fill="#FFC800" />{[[0.2, 104, 1], [0.6, 70, 0.75]].map(([x, y, s]) => <Path key={x} transform={`translate(${b * x} ${y}) scale(${s})`} d="M-40 16 A14 14 0 0 1 -26 0 A20 20 0 0 1 10 -8 A16 16 0 0 1 36 6 A10 10 0 0 1 36 26 H-32 A10 10 0 0 1 -40 16 Z" fill="#FFFFFF" />)}</>}
      </Svg>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 92, backgroundColor: himmel.wiese }} />
      {[0, 4, 1, 3, 2].map((i) => { const h = reihe[i]; return (
        <View key={h.id} pointerEvents="none" style={{ position: 'absolute', bottom: RUND + (i === 2 ? 26 : i % 2 ? 18 : 8) - UNTEN * m, left: '50%', marginLeft: (i - 2) * 77 * m - HALB * m, width: 2 * HALB * m, height: (HOECHSTES + OBEN + UNTEN) * m }}><Zeichnung flaechen={h.flaechen} nacht={nacht} box={h.box} /></View>
      ); })}
      <View style={{ position: 'absolute', bottom: RUND - 8 }}><BewegteFigur auftritt="faellt" hoehe={260} groesse={86} mimik={mimik} /></View>
    </View>
  );
}
/** Wohin der Code ging. Lange Adressen werden in der Mitte gekürzt, statt umzubrechen. */
export function Empfaenger({ text, email }: { text: string; email: string }) {
  useThema();
  return <View accessible style={{ marginTop: -10 }}><Text style={T.neben}>{text}</Text><Text numberOfLines={1} ellipsizeMode="middle" style={[T.fett, { fontSize: 17 }]}>{email}</Text></View>;
}
/** Groschen schaut aus dem Brief. */
export function BriefSzene({ mimik }: { mimik: Mimik }) {
  return (
    <View style={{ width: 220, height: 200, alignItems: 'center' }}>
      <Svg width={220} height={200} viewBox="0 0 220 200" style={{ position: 'absolute' }} aria-hidden><Path d="M20 96 L102 32 Q110 26 118 32 L200 96 V170 H20 Z" fill="#C9D8FF" /></Svg>
      <View style={{ position: 'absolute', top: 6 }}><BewegteFigur auftritt="da" groesse={112} mimik={mimik} schatten={false} /></View>
      <Svg width={220} height={200} viewBox="0 0 220 200" style={{ position: 'absolute' }} aria-hidden><Path d="M20 96 L110 156 L200 96 V200 H20 Z" fill="#FFFFFF" /><Path d="M20 200 L96 147 M200 200 L124 147" stroke="#C9D8FF" strokeWidth={5} strokeLinecap="round" /><Circle cx={110} cy={152} r={17} fill="#FF5C49" /></Svg>
    </View>
  );
}
/** Das Ortsschild schreibt den Namen beim Tippen mit. */
export function SchildSzene({ name }: { name: string }) {
  const { width } = useWindowDimensions(), b = Math.min(width - 90, 300), text = name || 'dein.name';
  return (
    <View style={{ alignItems: 'center', height: 178, width: '100%' }}>
      <View style={{ position: 'absolute', bottom: 0, width: '100%', height: 58, backgroundColor: '#E23F2D' }} />
      <View style={{ position: 'absolute', bottom: 0, width: b * 0.72, height: 120, flexDirection: 'row', justifyContent: 'space-between' }}><View style={st.pfosten} /><View style={st.pfosten} /></View>
      <View style={[st.schild, { width: b }]}><Text maxFontSizeMultiplier={1} numberOfLines={1} style={[schrift(700), { fontSize: passend(text, b - 40, 34, 17), color: '#111318', opacity: name ? 1 : 0.42 }]}>{text}</Text><Text maxFontSizeMultiplier={1} style={[schrift(600), { fontSize: 15, color: '#111318' }]}>Neue Stadt</Text></View>
    </View>
  );
}
/** Das eigene Tor: zu bei privat, offen bei öffentlich. */
export function TorSzene({ offen }: { offen: boolean }) {
  return (
    <View style={{ width: '100%', height: 200, alignItems: 'center' }}>
      <View style={{ position: 'absolute', bottom: 0, width: '100%', height: 56, backgroundColor: '#009148' }} />
      <View style={{ position: 'absolute', bottom: offen ? 40 : 74 }}><BewegteFigur auftritt="da" groesse={96} mimik={offen ? 'froh' : 'frech'} /></View>
      <Svg width={280} height={130} viewBox="0 0 280 130" style={{ position: 'absolute', bottom: 20 }} aria-hidden>
        {[8, 250].map((x) => <Rect key={x} x={x} y={14} width={22} height={112} rx={8} fill="#FFFFFF" />)}
        {(offen ? [42, 58, 210, 226] : [44, 72, 100, 128, 156, 184, 212]).map((x) => <Rect key={x} x={x} y={50} width={offen ? 9 : 14} height={74} rx={5} fill="#FFFFFF" />)}
        {!offen && <><Rect x={30} y={74} width={220} height={12} fill="#FFFFFF" /><Rect x={122} y={70} width={36} height={32} rx={8} fill="#FFC800" /><Path d="M130 70 V62 A10 10 0 0 1 150 62 V70" stroke="#FFC800" strokeWidth={6} fill="none" /></>}
      </Svg>
    </View>
  );
}
/** Zwei Wege, ein Blatt. */
export function Umschalter<A extends string>({ werte, wert, onWahl }: { werte: [A, string][]; wert: A; onWahl: (a: A) => void }) {
  useThema();
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: F.feld, borderRadius: 26, padding: 4 }}>
      {werte.map(([k, t]) => <Tipp key={k} role="tab" state={{ selected: wert === k }} onPress={() => onWahl(k)} style={[{ flex: 1, minHeight: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' }, wert === k && { backgroundColor: F.gelb }]}><Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[T.fett, { fontSize: 17, color: wert === k ? F.schwarz : F.grau }]}>{t}</Text></Tipp>)}
    </View>
  );
}
/** Sechs Kästchen, dahinter ein einziges Feld. So klappen Einfügen und der Vorschlag über der Tastatur. */
export function CodeFeld({ wert, onWert, fehler }: { wert: string; onWert: (x: string) => void; fehler?: boolean }) {
  useThema();
  const [an, setAn] = useState(false);
  return (
    <View style={{ height: 66 }}>
      <View pointerEvents="none" style={{ flexDirection: 'row', gap: 8, height: 66 }} aria-hidden>
        {Array.from({ length: 6 }, (_, i) => <View key={i} style={[st.ziffer, wert[i] ? { backgroundColor: F.blauHell } : null, an && i === Math.min(wert.length, 5) && { borderColor: F.blauText }, fehler && { borderColor: F.rotText }]}><Text maxFontSizeMultiplier={1.1} style={[schrift(700), { fontSize: 28, color: F.tinte }]}>{wert[i] ?? ''}</Text></View>)}
      </View>
      <TextInput accessibilityLabel="Code" value={wert} onChangeText={(x) => onWert(x.replace(/\D/g, '').slice(0, 6))} onFocus={() => setAn(true)} onBlur={() => setAn(false)} autoFocus keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" caretHidden style={{ position: 'absolute', width: '100%', height: 66, color: 'transparent', backgroundColor: 'transparent', opacity: 0.02 }} />
    </View>
  );
}
const st = stil((F) => ({
  blatt: { flex: 1, alignItems: 'center', backgroundColor: F.weiss, marginTop: -RUND, borderTopLeftRadius: RUND, borderTopRightRadius: RUND, overflow: 'hidden' },
  pfosten: { width: 14, height: 120, borderRadius: 7, backgroundColor: '#FFFFFF' },
  schild: { position: 'absolute', top: 24, height: 92, borderRadius: 18, borderWidth: 5, borderColor: '#111318', backgroundColor: '#FFC800', alignItems: 'center', justifyContent: 'center' },
  ziffer: { flex: 1, borderRadius: 18, borderWidth: 2.5, borderColor: 'transparent', backgroundColor: F.feld, alignItems: 'center', justifyContent: 'center' },
}));
