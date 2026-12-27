import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import type { Bild, Farbname, Lektion } from '@/content/typen';
import { useRuhig } from '@/lib/gefuehl';
import { BREITE, F, FARBE, passend, schrift, T } from '@/ui/theme';
import { alsEuro, silben } from './ablauf';

const HELL: Record<Farbname, string> = { gruen: F.gruenHell, blau: F.blauHell, gelb: F.gelbHell, koralle: F.koralleHell, rosa: '#FFE3EE' };

export function LektionsBild({ bild, lektion }: { bild: Bild; lektion: Lektion }) {
  if (bild.art === 'balken') return <Balken {...bild} />;
  if (bild.art === 'haelften') return <Haelften {...bild} />;
  if (bild.art === 'konto') return <Konto {...bild} />;
  if (bild.art === 'zahl') return <Zahl {...bild} />;
  if (bild.art === 'liste') return <Liste {...bild} />;
  if (bild.art === 'kette') return <Kette {...bild} />;
  if (bild.art === 'linie') return <Linie {...bild} />;
  return <Abrechnung lektion={lektion} hell={bild.hell} />;
}
function Balken({ teile }: Extract<Bild, { art: 'balken' }>) {
  const { width } = useWindowDimensions(), summe = teile.reduce((s, x) => s + x.betrag, 0), platz = Math.min(width, BREITE) - 44 - 6 * (teile.length - 1);
  return (
    <View style={{ flexDirection: 'row', gap: 6, minHeight: 124 }} accessible accessibilityLabel={teile.map((t) => `${t.name}: ${t.text}`).join(', ')}>
      {teile.map((t, i) => {
        const links = i === 0, rechts = i === teile.length - 1, anteil = t.betrag / summe, schmal = anteil < 0.35;
        const min = 84, innen = Math.max(min, platz * anteil) - (schmal ? 12 : 36), farbe = t.farbe === 'blau' ? F.weiss : F.tinte;
        return (
          <View key={t.name} style={{ flexGrow: t.betrag, flexBasis: 0, minWidth: min, backgroundColor: FARBE[t.farbe], paddingVertical: 16, paddingHorizontal: schmal ? 6 : 18, justifyContent: 'space-between', alignItems: schmal ? 'center' : 'flex-start', borderTopLeftRadius: links ? 26 : 10, borderBottomLeftRadius: links ? 26 : 10, borderTopRightRadius: rechts ? 26 : 10, borderBottomRightRadius: rechts ? 26 : 10 }}>
            <Text maxFontSizeMultiplier={1.2} style={[schrift(600), { fontSize: passend(t.name.split(' ').reduce((a, x) => (x.length > a.length ? x : a), ''), innen, 17, 12), color: farbe }]}>{t.name}</Text>
            <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[schrift(700), { fontSize: passend(t.text, innen, schmal ? 20 : 40), letterSpacing: schmal ? -0.5 : -1, color: farbe }]}>{t.text}</Text>
          </View>
        );
      })}
    </View>
  );
}
function Haelften({ links, rechts }: { links: string; rechts: string }) {
  const teil = (n: string, f: string, l: boolean) => (
    <View style={{ flex: 1, backgroundColor: f, minHeight: 150, padding: 20, justifyContent: 'space-between', borderTopLeftRadius: l ? 30 : 10, borderBottomLeftRadius: l ? 30 : 10, borderTopRightRadius: l ? 10 : 30, borderBottomRightRadius: l ? 10 : 30 }}>
      <Text style={T.fett}>{n}</Text><Text style={[T.gross, { fontSize: 48, lineHeight: 54 }]}>½</Text>
    </View>
  );
  return <View style={{ flexDirection: 'row', gap: 6 }} accessible accessibilityLabel={`${links} und ${rechts} zahlen je die Hälfte`}>{teil(links, F.gelb, true)}{teil(rechts, '#7FA6FF', false)}</View>;
}
function Konto({ betrag, von }: { betrag: string; von: string }) {
  const minus = /^[−-]/.test(betrag);
  const ruhig = useRuhig();
  return (
    <View style={{ backgroundColor: F.feld, borderRadius: 34, padding: 16, paddingTop: 26, gap: 18 }} accessible accessibilityLabel={`Konto: ${betrag} von ${von}`}>
      <View style={{ paddingHorizontal: 8 }}><Text style={T.neben}>Kontostand</Text><Text style={[T.gross, { fontSize: 44, lineHeight: 52 }]}>{betrag.replace(/^\+\s*/, '')}</Text></View>
      <Animated.View entering={ruhig ? undefined : FadeInDown.delay(350).springify().damping(16)} style={{ backgroundColor: F.weiss, borderRadius: 22, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: minus ? F.koralle : F.blau }} />
        <View style={{ flex: 1 }}><Text style={T.fett}>{von}</Text><Text style={T.klein}>{minus ? 'Mitteilung' : 'Gutschrift'}</Text></View>
        {!minus && <Text style={[T.fett, { color: '#007A3E' }]}>{betrag.startsWith('+') ? betrag : `+${betrag}`}</Text>}
      </Animated.View>
    </View>
  );
}
function Abrechnung({ lektion, hell }: { lektion: Lektion; hell: string[] }) {
  const b = lektion.beispielrechnung;
  if (!b) return null;
  const zeilen: [string, string][] = [
    ['Brutto', `${alsEuro(b.brutto)} €`], ['Krankenversicherung', `− ${alsEuro(b.kv)} €`], ['Pflegeversicherung', `− ${alsEuro(b.pv)} €`],
    ['Rentenversicherung', `− ${alsEuro(b.rv)} €`], ['Arbeitslosenversicherung', `− ${alsEuro(b.av)} €`], ['Lohnsteuer', '0,00 €'], ['Netto', `${alsEuro(b.netto)} €`]];
  return (
    <View style={st.zettel}>
      {zeilen.map(([n, w]) => {
        const an = hell.includes(n), rand = n === 'Brutto' || n === 'Netto';
        return (
          <View key={n} style={[st.zeile, n === 'Netto' && { marginTop: 6 }, an && { backgroundColor: F.gelb }]} accessible accessibilityLabel={`${n} ${w}`}>
            <Text maxFontSizeMultiplier={1.25} style={[{ flexShrink: 1, fontSize: 16, color: an || rand ? F.tinte : F.grau }, schrift(an || rand ? 600 : 500)]}>{n}</Text>
            <Text maxFontSizeMultiplier={1.25} style={[{ fontSize: rand ? 18 : 16, color: an || rand ? F.tinte : F.grau, fontVariant: ['tabular-nums'] }, schrift(an || rand ? 700 : 500)]}>{w}</Text>
          </View>
        );
      })}
    </View>
  );
}
function Zahl({ wert, text, farbe }: Extract<Bild, { art: 'zahl' }>) {
  const { width } = useWindowDimensions(), gross = passend(wert, Math.min(width, BREITE) - 92, 54, 24);
  return (
    <View style={{ backgroundColor: HELL[farbe], borderRadius: 32, padding: 22, gap: 4 }} accessible accessibilityLabel={`${wert} ${text}`}>
      <Text maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit style={[T.gross, { fontSize: gross, lineHeight: gross * 1.15, letterSpacing: gross * -0.035 }]}>{wert}</Text>
      <Text style={[T.fett, { fontSize: 17 }]}>{text}</Text>
    </View>
  );
}
function Liste({ zeilen, hell }: Extract<Bild, { art: 'liste' }>) {
  return (
    <View style={st.zettel}>
      {zeilen.map(([n, w]) => {
        const an = hell.includes(n);
        return (
          <View key={n} style={[st.zeile, an && { backgroundColor: F.gelb }]} accessible accessibilityLabel={`${n}: ${w}`}>
            <Text maxFontSizeMultiplier={1.25} style={[{ flexShrink: 1, fontSize: 16.5, lineHeight: 21, color: F.tinte }, schrift(600)]}>{silben(n)}</Text>
            <Text maxFontSizeMultiplier={1.25} style={[{ flexShrink: 1, textAlign: 'right', fontSize: 16.5, lineHeight: 21, color: an ? F.tinte : F.grau }, schrift(500)]}>{w}</Text>
          </View>
        );
      })}
    </View>
  );
}
const KETTE = [F.gelb, F.koralle, F.gruen, '#7FA6FF'];
/** Was nacheinander passiert, als Stufen von oben nach unten. */
function Kette({ teile }: Extract<Bild, { art: 'kette' }>) {
  return (
    <View accessible accessibilityLabel={teile.join(', dann ')}>
      {teile.map((t, i) => (
        <View key={t} style={{ marginLeft: i * 22, marginTop: i ? -8 : 0, alignSelf: 'flex-start', maxWidth: '86%', backgroundColor: KETTE[i % 4], borderRadius: 26, borderTopLeftRadius: i ? 8 : 26, paddingHorizontal: 20, paddingVertical: 14, borderWidth: 3, borderColor: F.weiss }}>
          <Text maxFontSizeMultiplier={1.25} style={T.fett}>{t}</Text>
        </View>
      ))}
    </View>
  );
}
function Linie({ von, bis, linien }: Extract<Bild, { art: 'linie' }>) {
  const alle = linien.flatMap((l) => l.punkte), max = Math.max(...alle), min = Math.min(0, ...alle), b = 320, h = 150;
  const pfad = (p: number[]) => p.map((v, i) => `${i ? 'L' : 'M'}${(6 + (i * (b - 12)) / (p.length - 1)).toFixed(1)} ${(8 + (h - 16) * (1 - (v - min) / (max - min || 1))).toFixed(1)}`).join('');
  return (
    <View style={{ backgroundColor: F.feld, borderRadius: 30, padding: 18, gap: 12 }} accessible accessibilityLabel={`Kurve von ${von} bis ${bis}: ${linien.map((l) => `${l.name} von ${l.punkte[0]} auf ${l.punkte[l.punkte.length - 1]}`).join(', ')}`}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 4 }}>
        {linien.map((l) => <View key={l.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><View style={{ width: 13, height: 13, borderRadius: 7, backgroundColor: FARBE[l.farbe] }} /><Text maxFontSizeMultiplier={1.2} style={[T.fett, { fontSize: 16 }]}>{l.name}</Text></View>)}
      </View>
      <Svg width="100%" viewBox={`0 0 ${b} ${h}`} style={{ aspectRatio: b / h }} aria-hidden>
        <Path d={`M6 ${h - 4}H${b - 6}`} stroke="#C9CED4" strokeWidth={2} strokeLinecap="round" />
        {linien.map((l) => <Path key={l.name} d={pfad(l.punkte)} stroke={FARBE[l.farbe]} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
      </Svg>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={T.klein}>{von}</Text><Text style={T.klein}>{bis}</Text></View>
    </View>
  );
}
const st = StyleSheet.create({
  zettel: { backgroundColor: F.feld, borderRadius: 28, padding: 10 },
  zeile: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, minHeight: 40, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 18 },
});
