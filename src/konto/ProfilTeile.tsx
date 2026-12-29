import { Text, View } from 'react-native';
import { ERFOLGE } from '@/state/erfolge';
import { Abzeichen } from '@/ui/Abzeichen';
import { useThema } from '@/ui/Thema';
import { F, T } from '@/ui/theme';

export function Abzeichenwand({ ids, oben }: { ids: string[]; oben: string[] }) {
  useThema();
  const finde = (l: string[]) => l.flatMap((i) => ERFOLGE.find((e) => e.id === i) ?? []), pins = finde(oben), rest = finde(ids.filter((i) => !oben.includes(i)));
  if (!ids.length) return <Text style={T.neben}>Noch keine Abzeichen. Das erste kommt mit der ersten Lektion.</Text>;
  return (
    <View style={{ gap: 18 }}>
      {pins.length > 0 && <View style={{ flexDirection: 'row', backgroundColor: F.feld, borderRadius: 16, paddingVertical: 18, paddingHorizontal: 6 }}>{pins.map((e) => <View key={e.id} accessible accessibilityLabel={`Lieblingsabzeichen ${e.name}`} style={{ flex: 1, alignItems: 'center', gap: 6 }}><Abzeichen e={e} groesse={84} /><Text style={[T.klein, { color: F.tinte, textAlign: 'center' }]}>{e.name}</Text></View>)}</View>}
      {rest.length > 0 && <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 }}>{rest.map((e) => <View key={e.id} accessible accessibilityLabel={`${e.name}. ${e.text}`} style={{ width: '25%', alignItems: 'center', gap: 4 }}><Abzeichen e={e} groesse={62} /><Text numberOfLines={2} style={[T.klein, { fontSize: 13, lineHeight: 16, textAlign: 'center' }]}>{e.name}</Text></View>)}</View>}
    </View>
  );
}
/** Fehlt die Zahl, ist sie nicht freigegeben. */
export const Zahlen = ({ follower }: { follower?: number }) => { useThema(); return follower === undefined ? null : <Text style={T.neben}>{follower === 1 ? 'Von einer Person hinzugefügt' : `Von ${follower} Leuten hinzugefügt`}</Text>; };
