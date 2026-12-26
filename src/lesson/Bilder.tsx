import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import type { Bild, Lektion } from '@/content/typen';
import { useRuhig } from '@/lib/gefuehl';
import { F, FARBE, schrift, T } from '@/ui/theme';
import { alsEuro } from './ablauf';

export function LektionsBild({ bild, lektion }: { bild: Bild; lektion: Lektion }) {
  if (bild.art === 'balken') return <Balken {...bild} />;
  if (bild.art === 'haelften') return <Haelften {...bild} />;
  if (bild.art === 'konto') return <Konto {...bild} />;
  return <Abrechnung lektion={lektion} hell={bild.hell} />;
}
function Balken({ teile }: Extract<Bild, { art: 'balken' }>) {
  return (
    <View style={{ flexDirection: 'row', gap: 6, minHeight: 124 }} accessible accessibilityLabel={teile.map((t) => `${t.name}: ${t.text}`).join(', ')}>
      {teile.map((t, i) => {
        const links = i === 0, rechts = i === teile.length - 1, schmal = t.betrag / teile.reduce((s, x) => s + x.betrag, 0) < 0.35;
        return (
          <View key={t.name} style={{ flexGrow: t.betrag, flexBasis: 0, minWidth: 66, backgroundColor: FARBE[t.farbe], paddingVertical: 16, paddingHorizontal: schmal ? 4 : 18, justifyContent: 'space-between', alignItems: schmal ? 'center' : 'flex-start', borderTopLeftRadius: links ? 26 : 10, borderBottomLeftRadius: links ? 26 : 10, borderTopRightRadius: rechts ? 26 : 10, borderBottomRightRadius: rechts ? 26 : 10 }}>
            <Text maxFontSizeMultiplier={1.2} style={[schrift(600), { fontSize: 17, color: F.tinte }]}>{t.name}</Text>
            <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[schrift(700), { fontSize: schmal ? 19 : 40, letterSpacing: schmal ? -0.5 : -1.4, color: F.tinte }]}>{t.text}</Text>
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
  const ruhig = useRuhig();
  return (
    <View style={{ backgroundColor: F.feld, borderRadius: 34, padding: 16, paddingTop: 26, gap: 18 }} accessible accessibilityLabel={`Konto: ${betrag} von ${von}`}>
      <View style={{ paddingHorizontal: 8 }}><Text style={T.neben}>Kontostand</Text><Text style={[T.gross, { fontSize: 44, lineHeight: 52 }]}>{betrag}</Text></View>
      <Animated.View entering={ruhig ? undefined : FadeInDown.delay(350).springify().damping(16)} style={{ backgroundColor: F.weiss, borderRadius: 22, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: F.blau }} />
        <View style={{ flex: 1 }}><Text style={T.fett}>{von}</Text><Text style={T.klein}>Gehalt</Text></View>
        <Text style={[T.fett, { color: '#007A3E' }]}>+{betrag}</Text>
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
const st = StyleSheet.create({
  zettel: { backgroundColor: F.feld, borderRadius: 28, padding: 10 },
  zeile: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, minHeight: 40, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 18 },
});
