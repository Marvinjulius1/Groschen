import { useState } from 'react';
import { Text, View } from 'react-native';
import { MARKE } from '@/config/marke';
import type { Ereignis } from '@/content/typen';
import { useGefuehl } from '@/lib/gefuehl';
import { LOHN_FEST, useStand } from '@/state/stand';
import { Knopf, MiniMuenze, RundKnopf, Tipp } from './Bausteine';
import { useThema } from './Thema';
import { F, stil, T } from './theme';

/** Der Text zum Stadtereignis unter der Karte. i: -1 Einleitung, danach je Gebäude eine Station, am Ende eine Frage. */
export function EreignisBlatt({ e, i, onWeiter, onZu }: { e: Ereignis; i: number; onWeiter: () => void; onZu: () => void }) {
  useThema();
  const { stand, tu } = useStand(), g = useGefuehl(), [wahl, setWahl] = useState<number>(), [neu] = useState(() => !(e.id in stand.ereignisse));
  const s = e.stationen[i], frage = i >= e.stationen.length, n = e.frage.antworten.length, versatz = e.id.length % n;
  const antworten = e.frage.antworten.map((_, k) => (k + versatz) % n), a = wahl === undefined ? undefined : e.frage.antworten[wahl];
  const antworte = (k: number) => { setWahl(k); tu({ t: 'ereignis', id: e.id }); if (e.frage.antworten[k].richtig) g.groschen(); else g.kante(); };
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
        <View style={{ flex: 1, paddingTop: 2 }}>
          <Text style={T.klein}>{i < 0 ? 'Stadtereignis, ein Beispiel' : e.titel}</Text>
          <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={T.titel}>{a ? (a.richtig ? 'Genau.' : 'Nicht ganz.') : frage ? e.frage.frage : s ? s.titel : e.titel}</Text>
        </View>
        <RundKnopf name="zu" label="Stadtereignis schließen" onPress={onZu} />
      </View>
      {!frage && <Text style={T.text}>{s ? s.text : e.text}</Text>}
      {s && !(stand.stufen[s.haus] > 0) && <Text style={T.klein}>Dieses Gebäude baust du noch.</Text>}
      {frage && !a && antworten.map((k) => <Tipp key={k} onPress={() => antworte(k)} style={st.antwort}><Text style={T.fett}>{e.frage.antworten[k].text}</Text></Tipp>)}
      {a && <>
        <Text style={T.text}>{a.warum}</Text>
        <View style={st.merke}><Text style={T.fett}>{e.merke}</Text></View>
        {neu && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><MiniMuenze /><Text style={T.klein}>+{LOHN_FEST.ereignis} {MARKE.waehrung} fürs Mitdenken</Text></View>}
      </>}
      {!frage && <View style={{ flexDirection: 'row', gap: 6 }} accessible accessibilityLabel={`Schritt ${i + 2} von ${e.stationen.length + 1}`}>{[-1, ...e.stationen.keys()].map((k) => <View key={k} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: k <= i ? F.gruen : F.linie }} />)}</View>}
      {(!frage || a) && <Knopf text={a ? 'Fertig' : i < 0 ? 'Zeig mir das' : i === e.stationen.length - 1 ? 'Eine Frage dazu' : 'Weiter'} onPress={a ? onZu : onWeiter} />}
    </View>
  );
}
const st = stil((F) => ({
  antwort: { minHeight: 54, borderRadius: 24, backgroundColor: F.feld, justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 10 },
  merke: { borderRadius: 24, backgroundColor: F.gelbHell, padding: 16 },
}));
