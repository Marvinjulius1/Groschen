import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { Zeichnung } from '@/city/Bild';
import { zeichneGeschenk } from '@/city/zeichnen';
import { Knopf, Tipp, Zeichen } from '@/ui/Bausteine';
import { useThema } from '@/ui/Thema';
import { F, T } from '@/ui/theme';
import type { Geschenk } from './typen';
import { GESCHENK } from './worte';

export function GeschenkBild({ was, groesse }: { was: Geschenk; groesse: number }) {
  useThema();
  const [bild, box] = useMemo(() => zeichneGeschenk(was), [was]);
  return <View aria-hidden style={{ width: groesse, height: groesse, borderRadius: groesse * 0.26, backgroundColor: F.feld, padding: groesse * 0.08 }}><Zeichnung flaechen={bild} nacht={false} box={box} /></View>;
}
/** Beim Besuch ein kleines Geschenk dalassen. Feste Auswahl, kein Text, je Person steht höchstens eines da. */
export function Schenken({ wer, da, laeuft, onWahl }: { wer: string; da: Geschenk | null; laeuft: boolean; onWahl: (was: Geschenk | null) => Promise<boolean> }) {
  useThema();
  const [auf, setAuf] = useState(false);
  const waehle = async (was: Geschenk | null) => { if (await onWahl(was)) setAuf(false); };
  if (!auf) return (
    <Tipp onPress={() => setAuf(true)} label={da ? `Dein Geschenk: ${GESCHENK[da]}. Ändern` : 'Geschenk dalassen'} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: F.feld, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, minHeight: 74 }}>
      {da ? <View style={{ backgroundColor: F.weiss, borderRadius: 13 }}><GeschenkBild was={da} groesse={50} /></View> : <Zeichen name="geschenk" groesse={28} />}
      <View style={{ flex: 1 }}><Text style={T.fett}>{da ? `Dein Geschenk: ${GESCHENK[da]}` : 'Geschenk dalassen'}</Text><Text style={T.klein}>{da ? `Steht am Bahnhof von ${wer}` : 'Kostet nichts und steht dann am Bahnhof'}</Text></View>
      <Zeichen name="weiter" groesse={18} farbe={F.grau} />
    </Tipp>
  );
  return (
    <View style={{ gap: 12 }}>
      <Text accessibilityRole="header" style={T.titel}>Was soll am Bahnhof stehen?</Text>
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5, rowGap: 10 }}>
        {(Object.keys(GESCHENK) as Geschenk[]).map((g) => (
          <View key={g} style={{ width: '33.33%', paddingHorizontal: 5 }}><Tipp role="radio" state={{ checked: da === g, selected: da === g, disabled: laeuft }} disabled={laeuft} label={GESCHENK[g]} onPress={() => waehle(g)} style={{ alignItems: 'center', gap: 6, backgroundColor: F.feld, borderRadius: 16, paddingVertical: 12, borderWidth: 2, borderColor: da === g ? F.blauText : F.feld }}>
            <GeschenkBild was={g} groesse={74} /><Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[T.fett, { fontSize: 15, lineHeight: 20 }]}>{GESCHENK[g]}</Text>
          </Tipp></View>))}
      </View>
      <Text style={T.klein}>{wer} sieht, dass es von dir ist. Andere Gäste sehen nur das Geschenk.</Text>
      {da && <Knopf art="leise" text="Geschenk zurücknehmen" disabled={laeuft} onPress={() => waehle(null)} />}
      <Knopf art="leise" text="Abbrechen" onPress={() => setAuf(false)} />
    </View>
  );
}
