import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { Zeichnung } from '@/city/Bild';
import { bahnhofBox, zeichneBahnhof } from '@/city/zeichnen';
import { bahnhofBau, ersterAusbau, gebaut, kannAusbauen, stufeVon } from '@/state/bahnhof';
import type { Stand } from '@/state/regeln';
import { useThema } from './Thema';
import { F, stil, T } from './theme';

const ZIEL = 3;
const satz = (n: number) => (n >= ZIEL ? `Dein ${stufeVon(2).name} ist bereit.` : `Noch ${ZIEL - n} ${ZIEL - n === 1 ? 'Haus' : 'Häuser'} bis zum ${stufeVon(2).name}`);
/** Das erste große Ziel: drei Häuser, dann wächst der Bahnhof. Danach verschwindet es für immer. gross: als Karte mit Bild am Ende einer Lektion. */
export function ErsterTag({ stand, gross }: { stand: Stand; gross?: boolean }) {
  useThema();
  const n = Math.min(ZIEL, gebaut(stand.stufen)), bild = useMemo(() => zeichneBahnhof(bahnhofBau(2, []), [0, 0]), []);
  if (!ersterAusbau(stand)) return null;
  const balken = <View style={{ flexDirection: 'row', gap: 5 }}>{Array.from({ length: ZIEL }, (_, i) => <View key={i} style={{ width: gross ? undefined : 22, flex: gross ? 1 : undefined, height: 7, borderRadius: 4, backgroundColor: i < n ? F.gruen : F.linie }} />)}</View>;
  if (!gross) return <View testID="erster-tag" accessible accessibilityLabel={`${satz(n)}. ${n} von ${ZIEL}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>{balken}<Text maxFontSizeMultiplier={1.2} style={[T.klein, { flexShrink: 1 }]}>{satz(n)}</Text></View>;
  return (
    <View testID="erster-tag" accessible accessibilityLabel={`${satz(n)}. ${n} von ${ZIEL} Häusern stehen`} style={st.karte}>
      <View style={{ width: 92, height: 72, opacity: kannAusbauen(stand) ? 1 : 0.35 + n * 0.2 }}><Zeichnung flaechen={bild} box={bahnhofBox(2, false)} /></View>
      <View style={{ flex: 1, gap: 8 }}><Text style={T.fett}>{satz(n)}</Text>{balken}</View>
    </View>
  );
}
const st = stil((F) => ({ karte: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: F.feld, borderRadius: 16, padding: 16 } }));
