import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { BEWOHNER, gebaeude } from '@/content';
import { istOffen, SZENEN } from '@/lesson/nachbarn';
import { useStand } from '@/state/stand';
import { Tipp, Zeichen } from '@/ui/Bausteine';
import { Portrait } from '@/ui/Person';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { F, T } from '@/ui/theme';

export default function Nachbarn() {
  useThema();
  const { stand } = useStand();
  const leute = BEWOHNER.map((b) => {
    const x = SZENEN.filter((s) => s.wer === b), offen = x.find((s) => istOffen(stand, s)), fertig = x.filter((s) => s.id in stand.ereignisse), naechste = x.find((s) => !(s.id in stand.ereignisse));
    return { b, offen, fertig, naechste, da: !!offen || fertig.length > 0 };
  }).sort((a, b) => Number(!!b.offen) - Number(!!a.offen));
  const da = leute.filter((x) => x.da), rest = leute.filter((x) => !x.da);
  return (
    <Seite titel="Deine Nachbarn">
      <Text style={[T.neben, { marginBottom: 14 }]}>{da.length ? 'Alle erfunden, aber mit echten Fragen. Du hilfst ihnen mit dem, was du gelernt hast.' : 'Noch ist es ruhig hier. Mit deinem ersten Gebäude zieht jemand ein.'}</Text>
      {da.map(({ b, offen, fertig, naechste }) => {
        const ziel = offen ?? fertig.at(-1)!;
        return (
          <Tipp key={b.id} onPress={() => router.dismissTo({ pathname: '/stadt', params: { nachbar: ziel.id } })} label={`${b.name}. ${offen ? `Hat eine Frage: ${offen.kapitel.titel}` : `${fertig.length} von ${b.kapitel.length} Kapiteln`}`}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderTopWidth: 1, borderColor: F.linie }}>
            <Portrait b={b} groesse={64} froh={!offen} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={T.fett}>{b.name}</Text>
              <Text style={[T.klein, !!offen && { color: F.tinte }]}>{offen ? `Fragt: ${offen.kapitel.titel}` : naechste ? `Weiter geht es, wenn dieses Haus steht: ${gebaeude(naechste.kapitel.haus)!.name}` : b.text}</Text>
              <View style={{ flexDirection: 'row', gap: 5, marginTop: 5 }}>{b.kapitel.map((k, i) => <View key={k.haus} style={{ width: 26, height: 6, borderRadius: 3, backgroundColor: i < fertig.length ? F.gruen : F.linie }} />)}</View>
            </View>
            <Zeichen name="weiter" groesse={18} farbe={F.grau} />
          </Tipp>
        );
      })}
      {rest.length > 0 && <View style={{ marginTop: 22, gap: 12 }}>
        <Text style={T.fett}>{rest.length === 1 ? 'Eine Person zieht noch ein' : `${rest.length} Leute ziehen noch ein`}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{rest.map((x) => <Portrait key={x.b.id} b={x.b} groesse={48} aus />)}</View>
      </View>}
    </Seite>
  );
}
