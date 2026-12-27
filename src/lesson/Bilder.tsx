import { Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import type { Bild, Farbname, Lektion } from '@/content/typen';
import { useRuhig } from '@/lib/gefuehl';
import { useThema } from '@/ui/Thema';
import { BREITE, F, FARBE, passend, schrift, T, stil } from '@/ui/theme';
import { alsEuro, silben } from './ablauf';

const hell = (f: Farbname) => ({ gruen: F.gruenHell, blau: F.blauHell, gelb: F.gelbHell, koralle: F.koralleHell, rosa: F.rosaHell })[f];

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
/** Der Balken zeigt nur das Verhältnis. Namen und Beträge stehen darunter und haben immer Platz. */
function Balken({ teile }: Extract<Bild, { art: 'balken' }>) {
  useThema();
  return (
    <View style={{ gap: 18 }} accessible accessibilityLabel={teile.map((t) => `${t.name}: ${t.text}`).join(', ')}>
      <View style={{ flexDirection: 'row', gap: 5, height: 76, borderRadius: 26, overflow: 'hidden' }}>
        {teile.map((t) => <View key={t.name} style={{ flexGrow: t.betrag, flexBasis: 0, minWidth: 14, borderRadius: 8, backgroundColor: FARBE[t.farbe] }} />)}
      </View>
      <View style={{ gap: 12, paddingHorizontal: 4 }}>
        {teile.map((t) => (
          <View key={t.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: FARBE[t.farbe] }} />
            <Text style={[T.fett, { flex: 1 }]}>{t.name}</Text>
            <Text style={[schrift(700), { fontSize: 21, lineHeight: 27, color: F.tinte, fontVariant: ['tabular-nums'] }]}>{t.text}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
function Haelften({ links, rechts }: { links: string; rechts: string }) {
  useThema();
  const teil = (n: string, f: string, l: boolean) => (
    <View style={{ flex: 1, backgroundColor: f, minHeight: 150, padding: 20, justifyContent: 'space-between', borderTopLeftRadius: l ? 30 : 10, borderBottomLeftRadius: l ? 30 : 10, borderTopRightRadius: l ? 10 : 30, borderBottomRightRadius: l ? 10 : 30 }}>
      <Text style={[T.fett, { color: F.schwarz }]}>{n}</Text><Text style={[T.gross, { fontSize: 48, lineHeight: 54, color: F.schwarz }]}>½</Text>
    </View>
  );
  return <View style={{ flexDirection: 'row', gap: 6 }} accessible accessibilityLabel={`${links} und ${rechts} zahlen je die Hälfte`}>{teil(links, F.gelb, true)}{teil(rechts, '#7FA6FF', false)}</View>;
}
function Konto({ betrag, von }: { betrag: string; von: string }) {
  useThema();
  const minus = /^[−-]/.test(betrag);
  const ruhig = useRuhig();
  return (
    <View style={{ backgroundColor: F.feld, borderRadius: 34, padding: 16, paddingTop: 26, gap: 18 }} accessible accessibilityLabel={`Konto: ${betrag} von ${von}`}>
      <View style={{ paddingHorizontal: 8 }}><Text style={T.neben}>Kontostand</Text><Text style={[T.gross, { fontSize: 44, lineHeight: 52 }]}>{betrag.replace(/^\+\s*/, '')}</Text></View>
      <Animated.View entering={ruhig ? undefined : FadeInDown.delay(350).springify().damping(16)} style={{ backgroundColor: F.weiss, borderRadius: 22, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: minus ? F.koralle : F.blau }} />
        <View style={{ flex: 1 }}><Text style={T.fett}>{von}</Text><Text style={T.klein}>{minus ? 'Mitteilung' : 'Gutschrift'}</Text></View>
        {!minus && <Text style={[T.fett, { color: F.gruenText }]}>{betrag.startsWith('+') ? betrag : `+${betrag}`}</Text>}
      </Animated.View>
    </View>
  );
}
function Abrechnung({ lektion, hell }: { lektion: Lektion; hell: string[] }) {
  useThema();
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
          <View key={n} style={[st.zeile, { minHeight: 42, paddingVertical: 8 }, n === 'Netto' && { marginTop: 6 }, an && { backgroundColor: F.gelb }]} accessible accessibilityLabel={`${n} ${w}`}>
            <Text maxFontSizeMultiplier={1.25} style={[{ flexShrink: 1, fontSize: 16, color: an ? F.schwarz : rand ? F.tinte : F.grau }, schrift(an || rand ? 600 : 500)]}>{n}</Text>
            <Text maxFontSizeMultiplier={1.25} style={[{ fontSize: rand ? 18 : 16, color: an ? F.schwarz : rand ? F.tinte : F.grau, fontVariant: ['tabular-nums'] }, schrift(an || rand ? 700 : 500)]}>{w}</Text>
          </View>
        );
      })}
    </View>
  );
}
function Zahl({ wert, text, farbe }: Extract<Bild, { art: 'zahl' }>) {
  useThema();
  const { width } = useWindowDimensions(), gross = passend(wert, Math.min(width, BREITE) - 96, 54, 24);
  return (
    <View style={{ backgroundColor: hell(farbe), borderRadius: 32, paddingHorizontal: 24, paddingVertical: 26, gap: 10 }} accessible accessibilityLabel={`${wert} ${text}`}>
      <Text maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit style={[T.gross, { fontSize: gross, lineHeight: gross * 1.2, letterSpacing: gross * -0.02 }]}>{wert}</Text>
      <Text style={[T.fett, { fontSize: 18, lineHeight: 26 }]}>{text}</Text>
    </View>
  );
}
function Liste({ zeilen, hell }: Extract<Bild, { art: 'liste' }>) {
  useThema();
  return (
    <View style={st.zettel}>
      {zeilen.map(([n, w]) => {
        const an = hell.includes(n);
        return (
          <View key={n} style={[st.zeile, an && { backgroundColor: F.gelb }]} accessible accessibilityLabel={`${n}: ${w}`}>
            <Text maxFontSizeMultiplier={1.25} style={[{ flexShrink: 1, fontSize: 17, lineHeight: 24, color: an ? F.schwarz : F.tinte }, schrift(600)]}>{silben(n)}</Text>
            <Text maxFontSizeMultiplier={1.25} style={[{ flexShrink: 1, textAlign: 'right', fontSize: 17, lineHeight: 24, color: an ? F.schwarz : F.grau }, schrift(500)]}>{w}</Text>
          </View>
        );
      })}
    </View>
  );
}
const KETTE = [F.gelb, F.koralle, F.gruen, '#7FA6FF'];
/** Was nacheinander passiert, als Stufen von oben nach unten. */
function Kette({ teile }: Extract<Bild, { art: 'kette' }>) {
  useThema();
  return (
    <View accessible accessibilityLabel={teile.join(', dann ')}>
      {teile.map((t, i) => (
        <View key={t} style={{ marginLeft: i * 22, marginTop: i ? 6 : 0, alignSelf: 'flex-start', maxWidth: '86%', backgroundColor: KETTE[i % 4], borderRadius: 26, borderTopLeftRadius: i ? 8 : 26, paddingHorizontal: 22, paddingVertical: 15 }}>
          <Text maxFontSizeMultiplier={1.25} style={[T.fett, { color: F.schwarz }]}>{t}</Text>
        </View>
      ))}
    </View>
  );
}
function Linie({ von, bis, linien }: Extract<Bild, { art: 'linie' }>) {
  useThema();
  const alle = linien.flatMap((l) => l.punkte), max = Math.max(...alle), min = Math.min(0, ...alle), b = 320, h = 150;
  const pfad = (p: number[]) => p.map((v, i) => `${i ? 'L' : 'M'}${(6 + (i * (b - 12)) / (p.length - 1)).toFixed(1)} ${(8 + (h - 16) * (1 - (v - min) / (max - min || 1))).toFixed(1)}`).join('');
  return (
    <View style={{ backgroundColor: F.feld, borderRadius: 30, padding: 18, gap: 12 }} accessible accessibilityLabel={`Kurve von ${von} bis ${bis}: ${linien.map((l) => `${l.name} von ${l.punkte[0]} auf ${l.punkte[l.punkte.length - 1]}`).join(', ')}`}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 4 }}>
        {linien.map((l) => <View key={l.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><View style={{ width: 13, height: 13, borderRadius: 7, backgroundColor: FARBE[l.farbe] }} /><Text maxFontSizeMultiplier={1.2} style={[T.fett, { fontSize: 16 }]}>{l.name}</Text></View>)}
      </View>
      <Svg width="100%" viewBox={`0 0 ${b} ${h}`} style={{ aspectRatio: b / h }} aria-hidden>
        <Path d={`M6 ${h - 4}H${b - 6}`} stroke={F.matt} strokeWidth={2} strokeLinecap="round" />
        {linien.map((l) => <Path key={l.name} d={pfad(l.punkte)} stroke={FARBE[l.farbe]} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
      </Svg>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={T.klein}>{von}</Text><Text style={T.klein}>{bis}</Text></View>
    </View>
  );
}
const st = stil((F) => ({
  zettel: { backgroundColor: F.feld, borderRadius: 28, padding: 12, gap: 3 },
  zeile: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 16, minHeight: 46, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
}));
