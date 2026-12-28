import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { zeichnePark } from '@/city/zeichnen';
import { server } from '@/konto/dienst';
import { useAktion, useLaden } from '@/konto/laden';
import { Fehler, Laden, Person, Wahl, Zustand } from '@/konto/Teile';
import type { Ziel } from '@/konto/typen';
import { Avatar } from '@/ui/Avatar';
import { Knopf } from '@/ui/Bausteine';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { F, T } from '@/ui/theme';

function Bild({ teil }: { teil: number }) {
  const flaechen = useMemo(() => zeichnePark(teil), [teil]);
  return <Svg width="100%" height={210} viewBox="0 0 300 200" aria-hidden>{flaechen.map((f, i) => <Path key={i} d={f.d} fill={f.f ?? 'none'} stroke={f.s} strokeWidth={f.sw} opacity={f.o} strokeLinejoin="round" strokeLinecap="round" />)}</Svg>;
}
export default function Park() {
  useThema();
  const { daten: d, fehler, neu } = useLaden(server.bahnhof), a = useAktion(), [mit, setMit] = useState<string[]>([]);
  if (!d) return <Seite titel="Park"><Laden fehler={fehler} neu={neu} was="Wir schauen in den Park." /></Seite>;
  const laufend = d.ziele.some((z) => z.meins && !z.erreicht), tu = (f: () => Promise<unknown>) => a.los(async () => { await f(); await neu(); });
  return (
    <Seite titel="Zusammen einen Park bauen">
      <Text style={[T.neben, { marginBottom: 16 }]}>Jedes Gebäude und jede neue Stufe zählt mit. Bei 12 ist der Park fertig und alle bekommen 20 Groschen. Kein Zeitlimit, und niemand sieht, wer wie viel beigetragen hat.</Text>
      <Fehler f={a.fehler} />
      <View style={{ gap: 18, marginTop: 6 }}>
        {d.ziele.map((z) => <Karte key={z.id} z={z} tu={tu} />)}
        {!laufend && (d.follower.length === 0 ? <Zustand mimik="froh" titel="Für einen Park braucht es zwei." text="Sobald dich jemand als Nachbar hinzufügt, könnt ihr zusammen loslegen." /> : <View style={{ gap: 10 }}>
          <Text accessibilityRole="header" style={T.titel}>Neuer Park</Text><Text style={T.neben}>Wen möchtest du fragen? Bis zu 4.</Text>
          {d.follower.map((p) => <Wahl key={p.id} titel={p.anzeige ?? p.username} text={`@${p.username}`} an={mit.includes(p.id)} disabled={!mit.includes(p.id) && mit.length >= 4} onPress={() => setMit(mit.includes(p.id) ? mit.filter((x) => x !== p.id) : [...mit, p.id])} />)}
          <Knopf text="Einladen und loslegen" disabled={!mit.length || a.laeuft} onPress={() => tu(async () => { await server.zielStarten(mit); setMit([]); })} />
        </View>)}
      </View>
    </Seite>
  );
}
function Karte({ z, tu }: { z: Ziel; tu: (f: () => Promise<unknown>) => void }) {
  useThema();
  if (!z.dabei) return z.erreicht ? null : <View style={{ backgroundColor: F.gelbHell, borderRadius: 28, padding: 16, gap: 10 }}><Person p={z.von} unter="möchte mit dir einen Park bauen" /><Knopf text="Bin dabei" onPress={() => tu(() => server.zielAntworten(z.id, true))} /><Knopf art="leise" text="Nein danke" onPress={() => tu(() => server.zielAntworten(z.id, false))} /></View>;
  return (
    <View style={{ backgroundColor: F.gruenHell, borderRadius: 30, padding: 18, gap: 12 }}>
      <Bild teil={z.erreicht ? 12 : Math.round((z.geschafft / z.ziel) * 12)} />
      <Text style={T.titel}>{z.erreicht ? 'Euer Park ist fertig.' : `${z.geschafft} von ${z.ziel} Schritten`}</Text>
      <View style={{ flexDirection: 'row', gap: 6 }} accessible accessibilityLabel={`Dabei: ${z.leute.map((p) => p.anzeige ?? p.username).join(', ')}`}>{z.leute.map((p) => <Avatar key={p.id} a={p.avatar} groesse={44} />)}</View>
      {!z.erreicht && z.leute.length < 2 && <Text style={T.neben}>Deine Einladung ist unterwegs.</Text>}
      {!z.erreicht && <Knopf art="leise" text={z.meins ? 'Park auflösen' : 'Aussteigen'} onPress={() => tu(() => server.zielAntworten(z.id, false))} />}
    </View>
  );
}
