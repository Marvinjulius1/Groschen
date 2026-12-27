import { Text, View } from 'react-native';
import { VIERTEL } from '@/content';
import { ERFOLGE } from '@/state/erfolge';
import { Abzeichen } from '@/ui/Abzeichen';
import { Zeichen } from '@/ui/Bausteine';
import { useThema } from '@/ui/Thema';
import { F, FARBE, T } from '@/ui/theme';

/** Sechs Viertel als kleine Skyline. Gemeisterte sind farbig. */
export function Viertelleiste({ stufen }: { stufen: Record<string, number> }) {
  useThema();
  const farben = ['gruen', 'gelb', 'koralle', 'blau', 'rosa', 'gruen'] as const, fertig = VIERTEL.filter((v) => v.gebaeude.every((g) => stufen[g.id] > 0));
  return (
    <View style={{ gap: 10 }} accessible accessibilityLabel={`Abgeschlossene Viertel: ${fertig.map((v) => v.name).join(', ') || 'noch keins'}`}>
      <View style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-end' }}>
        {VIERTEL.map((v, i) => { const da = v.gebaeude.filter((g) => stufen[g.id] > 0).length / v.gebaeude.length;
          return <View key={v.id} style={{ flex: 1, height: 46 + (i * 17) % 30, borderTopLeftRadius: 12, borderTopRightRadius: 12, backgroundColor: F.feld, overflow: 'hidden', justifyContent: 'flex-end' }}><View style={{ height: `${da * 100}%`, backgroundColor: FARBE[farben[i % 6]], alignItems: 'center', justifyContent: 'center' }}>{da === 1 && <Zeichen name="haken" groesse={20} farbe={F.schwarz} />}</View></View>; })}
      </View>
      <Text style={T.neben}>{fertig.length ? `Abgeschlossen: ${fertig.map((v) => v.name).join(', ')}` : 'Das erste Viertel ist noch im Bau.'}</Text>
    </View>
  );
}
export function Abzeichenwand({ ids, oben }: { ids: string[]; oben: string[] }) {
  useThema();
  const finde = (l: string[]) => l.flatMap((i) => ERFOLGE.find((e) => e.id === i) ?? []), pins = finde(oben), rest = finde(ids.filter((i) => !oben.includes(i)));
  if (!ids.length) return <Text style={T.neben}>Noch keine Abzeichen. Das erste kommt mit der ersten Lektion.</Text>;
  return (
    <View style={{ gap: 18 }}>
      {pins.length > 0 && <View style={{ flexDirection: 'row', backgroundColor: F.gelbHell, borderRadius: 30, paddingVertical: 18, paddingHorizontal: 6 }}>{pins.map((e) => <View key={e.id} accessible accessibilityLabel={`Lieblingsabzeichen ${e.name}`} style={{ flex: 1, alignItems: 'center', gap: 6 }}><Abzeichen e={e} groesse={84} /><Text style={[T.klein, { color: F.tinte, textAlign: 'center' }]}>{e.name}</Text></View>)}</View>}
      {rest.length > 0 && <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 }}>{rest.map((e) => <View key={e.id} accessible accessibilityLabel={`${e.name}. ${e.text}`} style={{ width: '25%', alignItems: 'center', gap: 4 }}><Abzeichen e={e} groesse={62} /><Text numberOfLines={2} style={[T.klein, { fontSize: 13, lineHeight: 16, textAlign: 'center' }]}>{e.name}</Text></View>)}</View>}
    </View>
  );
}
export const Zahlen = ({ follower, gefolgt }: { follower?: number; gefolgt?: number }) => { useThema(); return follower === undefined ? null : <Text style={T.neben}><Text style={{ color: F.tinte }}>{follower}</Text> Follower, folgt <Text style={{ color: F.tinte }}>{gefolgt}</Text></Text>; };
