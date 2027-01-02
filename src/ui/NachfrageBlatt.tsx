import { Text, View } from 'react-native';
import { gebaeude } from '@/content';
import type { Bewohner } from '@/content/typen';
import { FRISCH_LAENGE } from '@/lesson/ablauf';
import { Knopf, RundKnopf } from './Bausteine';
import { Portrait } from './Person';
import { useThema } from './Thema';
import { T } from './theme';

/** Jemand am Gebäude will wissen, ob etwas noch sitzt. Nein sagen ist völlig in Ordnung. */
export function NachfrageBlatt({ haus, wer, onLos, onZu }: { haus: string; wer: Bewohner; onLos: () => void; onZu: () => void }) {
  useThema();
  const g = gebaeude(haus)!;
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Portrait b={wer} groesse={58} />
        <View style={{ flex: 1 }}><Text style={T.klein}>{g.name}</Text><Text accessibilityRole="header" style={[T.titel, { fontSize: 22, lineHeight: 28 }]}>Weißt du das noch?</Text></View>
        <RundKnopf name="zu" label="Schließen" onPress={onZu} />
      </View>
      <Text style={T.text}>{FRISCH_LAENGE} kurze Fragen zu: {g.thema}.</Text>
      <Knopf text="Klar, frag mich" onPress={onLos} />
    </View>
  );
}
