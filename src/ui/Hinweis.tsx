import { Text, View } from 'react-native';
import { FERTIG } from '@/state/regeln';
import { useStand } from '@/state/stand';
import { Tipp } from './Bausteine';
import { Figur } from './Figur';
import { useThema } from './Thema';
import { F, T } from './theme';

/** Ein Schritt der Anleitung. Er verdeckt nichts, sperrt nichts und verschwindet für immer, sobald die Anleitung durch oder übersprungen ist. */
export function Hinweis({ text }: { text: string }) {
  useThema();
  const { stand, tu } = useStand();
  if (stand.anleitung >= FERTIG) return null;
  return (
    <View testID="hinweis" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: F.gelbHell, borderRadius: 16, paddingLeft: 14, paddingRight: 8, paddingTop: 12, paddingBottom: 4 }}>
      <Figur groesse={34} mimik="froh" schatten={false} />
      <View style={{ flex: 1 }}><Text style={[T.neben, { color: F.tinte, paddingRight: 8 }]}>{text}</Text>
      <Tipp onPress={() => tu({ t: 'anleitung', schritt: FERTIG })} label="Anleitung überspringen" style={{ minHeight: 34, alignSelf: 'flex-start', justifyContent: 'center' }} hitSlop={8}><Text style={[T.klein, { textDecorationLine: 'underline' }]}>Überspringen</Text></Tipp></View>
    </View>
  );
}
