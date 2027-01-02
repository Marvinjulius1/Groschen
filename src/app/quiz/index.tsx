import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Text, View } from 'react-native';
import { server } from '@/konto/dienst';
import { useAktion, useLaden } from '@/konto/laden';
import { Fehler, Klein, Laden, Person, Zustand } from '@/konto/Teile';
import type { Quiz } from '@/konto/typen';
import { quizWort } from '@/konto/worte';
import { zusammen } from '@/lesson/quiz';
import { useStand } from '@/state/stand';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { T } from '@/ui/theme';

const oeffne = (id: string) => router.push({ pathname: '/quiz/[id]', params: { id } });
/** Quiz zu zweit: wer mitmachen kann, was gerade läuft und was herauskam. */
export default function QuizSeite() {
  const { stand } = useStand();
  return <Seite titel="Quiz zu zweit">{stand.konto ? <Liste /> : <Zustand mimik="froh" titel="Zusammen macht es mehr Spaß." text="Mit einem Konto beantwortest du mit einem Nachbarn dieselben fünf Fragen." knopf="Konto anlegen" onPress={() => router.push('/konto')} />}</Seite>;
}
function Liste() {
  useThema();
  const { daten: d, fehler, neu } = useLaden(async () => { const [b, q] = await Promise.all([server.bahnhof(), server.quizListe()]); return { b, q }; }), a = useAktion();
  useFocusEffect(useCallback(() => { neu(); }, [neu]));
  if (!d) return <Laden fehler={fehler} neu={neu} was="Wir schauen, wer Lust hat." />;
  const offen = d.q.filter((q) => !q.andere), fertig = d.q.filter((q) => q.andere), zurueck = new Set(d.b.follower.map((p) => p.id));
  // Mitspielen können nur Nachbarn, die sich gegenseitig hinzugefügt haben.
  const leute = d.b.ich_folge.filter((p) => p.status === 'bestaetigt' && zurueck.has(p.id)), frei = leute.filter((p) => !offen.some((q) => q.mit.id === p.id));
  const starte = (id: string) => a.los(async () => { oeffne((await server.quizStarten(id)).id); });
  const zeile = (q: Quiz) => <Person key={q.id} p={q.mit} unter={q.andere ? `Zusammen ${zusammen(q.fragen, q.meine!, q.andere)} von ${q.fragen.length}` : quizWort(q)} onPress={() => oeffne(q.id)} rechts={<Klein voll={!q.meine || !!(q.andere && !q.gesehen)} text={q.andere ? 'Ansehen' : q.meine ? 'Öffnen' : 'Antworten'} label={`Quiz mit ${q.mit.username} öffnen`} onPress={() => oeffne(q.id)} />} />;
  return (
    <View style={{ gap: 6 }}>
      <Text style={[T.neben, { marginBottom: 10 }]}>Ihr beantwortet dieselben fünf Fragen, jeder, wann es passt. Danach seht ihr beide Antworten nebeneinander.</Text>
      <Fehler f={a.fehler} />
      {offen.length > 0 && <Text accessibilityRole="header" style={T.titel}>Läuft gerade</Text>}
      {offen.map(zeile)}
      {frei.length > 0 && <Text accessibilityRole="header" style={[T.titel, offen.length > 0 && { marginTop: 18 }]}>Mit wem?</Text>}
      {frei.map((p) => <Person key={p.id} p={p} rechts={<Klein text={a.laeuft ? '…' : 'Starten'} label={`Quiz mit ${p.username} starten`} onPress={() => { if (!a.laeuft) starte(p.id); }} />} />)}
      {!leute.length && <Zustand mimik="froh" titel="Noch fehlt jemand." text="Mitspielen können Nachbarn, die sich gegenseitig hinzugefügt haben." knopf="Nachbarn hinzufügen" onPress={() => router.push('/einladen')} />}
      {fertig.length > 0 && <Text accessibilityRole="header" style={[T.titel, { marginTop: 18 }]}>Ergebnisse</Text>}
      {fertig.map(zeile)}
      {d.q.length > 0 && <Text style={[T.klein, { marginTop: 14 }]}>Nach 14 Tagen löschen wir jedes Quiz.</Text>}
    </View>
  );
}
