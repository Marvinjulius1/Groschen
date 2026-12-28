import { useState } from 'react';
import { Text, View } from 'react-native';
import { server } from '@/konto/dienst';
import { useKonto } from '@/konto/Konto';
import { useAktion } from '@/konto/laden';
import { Fehler, Klein, Wahl } from '@/konto/Teile';
import type { MeinKonto, Sicht } from '@/konto/typen';
import { Knopf } from '@/ui/Bausteine';
import { Seite, zurueck } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { T } from '@/ui/theme';

const WER: Record<Sicht, string> = { alle: 'Alle', follower: 'Nachbarn', niemand: 'Niemand' };
const WAS = { stadt: ['Deine Stadt', 'Gebäude, Viertel und Deko'], erfolge: ['Deine Abzeichen', 'Alle verdienten und angehefteten'], aktivitaet: ['Neuigkeiten', 'Wenn du etwas gebaut oder ein Abzeichen geholt hast'] } as const;
export default function Sichtbarkeit() {
  useThema(); const { ich } = useKonto(); return ich ? <Regler ich={ich} /> : <Seite titel="Wer sieht was?"><Text style={T.neben}>Moment …</Text></Seite>; }
function Regler({ ich }: { ich: MeinKonto }) {
  useThema();
  const { setzeIch } = useKonto(), a = useAktion(), [offen, setOffen] = useState(ich.oeffentlich), [sicht, setSicht] = useState(ich.sicht);
  const privat = () => { setOffen(false); setSicht((s) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v === 'alle' ? 'follower' : v])) as typeof s); };
  return (
    <Seite titel="Wer sieht was?" unten={<><Fehler f={a.fehler} /><Knopf text={a.laeuft ? 'Moment …' : 'Speichern'} disabled={a.laeuft} onPress={async () => { if (await a.los(async () => setzeIch(await server.sichtbarkeit(offen, sicht)))) zurueck(); }} /></>}>
      <View style={{ gap: 14 }}>
        <Wahl titel="Privat, ich bestätige Nachbarn" text="Fremde sehen nur deinen Avatar und deinen Nutzernamen." an={!offen} onPress={privat} />
        <Wahl titel="Öffentlich" text="Alle mit Konto können dich hinzufügen und sehen, was du unten freigibst." an={offen} onPress={() => setOffen(true)} />
        {(Object.keys(WAS) as (keyof typeof WAS)[]).map((k) => (
          <View key={k} style={{ gap: 8, marginTop: 14 }}><Text style={T.fett}>{WAS[k][0]}</Text><Text style={[T.klein, { marginTop: -6 }]}>{WAS[k][1]}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{(offen ? ['alle', 'follower', 'niemand'] as const : ['follower', 'niemand'] as const).map((w) => <Klein key={w} text={WER[w]} label={`${WAS[k][0]}: ${WER[w]}`} an={sicht[k] === w} onPress={() => setSicht({ ...sicht, [k]: w })} />)}</View></View>
        ))}
        <Text style={[T.klein, { marginTop: 16 }]}>Nie sichtbar für andere: deine E-Mail, falsche Antworten, deine Fragen an Groschen, dein Groschen-Stand und ob du Pro hast.</Text>
      </View>
    </Seite>
  );
}
