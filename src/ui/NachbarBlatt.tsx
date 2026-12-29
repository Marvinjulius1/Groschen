import { useState } from 'react';
import { Text, View } from 'react-native';
import { MARKE } from '@/config/marke';
import { istOffen, type Szene } from '@/lesson/nachbarn';
import { useGefuehl } from '@/lib/gefuehl';
import { LOHN_FEST, useStand } from '@/state/stand';
import { Knopf, MiniMuenze, RundKnopf, Tipp } from './Bausteine';
import { Portrait } from './Person';
import { useThema } from './Thema';
import { stil, T } from './theme';

/** Ein Kapitel unter der Karte: erst die Geschichte, dann hilfst du. Auch eine falsche Antwort hilft weiter, die Erklärung zählt. */
export function NachbarBlatt({ x, onZu }: { x: Szene; onZu: () => void }) {
  useThema();
  const { stand, tu } = useStand(), g = useGefuehl(), [wahl, setWahl] = useState<number>(), [offen] = useState(() => istOffen(stand, x));
  const { wer, kapitel: k } = x, a = wahl === undefined ? undefined : k.antworten[wahl], fertig = !offen || !!a;
  const n = k.antworten.length, versatz = [...x.id].reduce((s, c) => s + c.charCodeAt(0), 0) % n;
  const antworte = (i: number) => { setWahl(i); tu({ t: 'ereignis', id: x.id }); if (k.antworten[i].richtig) g.groschen(); else g.kante(); };
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Portrait b={wer} groesse={58} froh={fertig} />
        <View style={{ flex: 1 }}>
          <Text style={T.klein}>{wer.name}. {wer.text}{/[?!.]$/.test(wer.text) ? '' : '.'}</Text>
          <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[T.titel, { fontSize: 22, lineHeight: 28 }]}>{a ? (a.richtig ? 'Genau.' : 'Nicht ganz.') : k.titel}</Text>
        </View>
        <RundKnopf name="zu" label="Schließen" onPress={onZu} />
      </View>
      {!fertig && <>
        <Text style={[T.text, { fontSize: 18, lineHeight: 26 }]}>{k.text}</Text>
        <Text style={T.fett}>{k.frage}</Text>
        {k.antworten.map((_, i) => (i + versatz) % n).map((i) => <Tipp key={i} onPress={() => antworte(i)} style={st.antwort}><Text style={[T.fett, { fontSize: 17, lineHeight: 23 }]}>{k.antworten[i].text}</Text></Tipp>)}
      </>}
      {a && <Text style={T.text}>{a.warum}</Text>}
      {fertig && <View style={st.sagt}><Text style={T.klein}>{wer.name} sagt</Text><Text style={T.fett}>{k.ende}</Text></View>}
      {a && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><MiniMuenze /><Text style={T.klein}>+{LOHN_FEST.kapitel} {MARKE.waehrung} fürs Helfen</Text></View>}
      {fertig && <Knopf text="Fertig" onPress={onZu} />}
    </View>
  );
}
const st = stil((F) => ({
  antwort: { minHeight: 52, borderRadius: 16, backgroundColor: F.feld, justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 10 },
  sagt: { borderRadius: 16, backgroundColor: F.feld, padding: 16, gap: 2 },
}));
