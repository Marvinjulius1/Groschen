import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { gebaeude } from '@/content';
import type { Bewohner } from '@/content/typen';
import { frageId, nachfragen, offeneSzenen, SZENEN, type Szene } from '@/lesson/nachbarn';
import { useStand } from '@/state/stand';
import { Tipp, Zeichen } from '@/ui/Bausteine';
import { Portrait } from '@/ui/Person';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { F, T } from '@/ui/theme';

/** Alle Fragen aus der Stadt: erst die offenen, dann die beantworteten zum Nachlesen. */
export default function Fragen() {
  useThema();
  const { stand } = useStand(), offen = offeneSzenen(stand), noch = nachfragen(stand), fertig = SZENEN.filter((x) => x.id in stand.ereignisse);
  return (
    <Seite titel="Fragen aus der Stadt">
      <Text style={[T.neben, { marginBottom: 14 }]}>{offen.length + noch.length ? 'Hilf mit dem, was du gelernt hast.' : fertig.length === SZENEN.length ? 'Du hast alle Fragen beantwortet.' : 'Gerade ist nichts offen. Mit neuen Gebäuden kommen neue Fragen.'}</Text>
      {noch.map((x) => <Zeile key={x.haus} wer={x.wer} id={frageId(x.haus)} titel="Weißt du das noch?" haus={x.haus} offen />)}
      {offen.map((x) => <Eintrag key={x.id} x={x} offen />)}
      {fertig.length > 0 && <Text accessibilityRole="header" style={[T.titel, { marginTop: offen.length + noch.length ? 28 : 4, marginBottom: 8 }]}>Beantwortet</Text>}
      {fertig.map((x) => <Eintrag key={x.id} x={x} />)}
    </Seite>
  );
}
const Eintrag = ({ x, offen = false }: { x: Szene; offen?: boolean }) => <Zeile wer={x.wer} id={x.id} titel={x.kapitel.titel} haus={x.kapitel.haus} offen={offen} />;
function Zeile({ wer, id, titel, haus, offen }: { wer: Bewohner; id: string; titel: string; haus: string; offen: boolean }) {
  const name = gebaeude(haus)!.name;
  return (
    <Tipp onPress={() => router.dismissTo({ pathname: '/stadt', params: { nachbar: id } })} label={`${titel}, ${name}, ${offen ? 'offen' : 'beantwortet'}`}
      style={{ minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10, borderTopWidth: 1, borderColor: F.linie }}>
      <Portrait b={wer} groesse={44} froh={!offen} />
      <View style={{ flex: 1, gap: 2 }}><Text style={T.fett}>{titel}</Text><Text style={T.klein}>{name}</Text></View>
      <Zeichen name="weiter" groesse={18} farbe={F.grau} />
    </Tipp>
  );
}
