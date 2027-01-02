import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { MARKE } from '@/config/marke';
import { lektion } from '@/content';
import { useKonto } from '@/konto/Konto';
import { server } from '@/konto/dienst';
import { useAktion, useLaden } from '@/konto/laden';
import { Fehler, Laden, Zustand } from '@/konto/Teile';
import type { Quiz } from '@/konto/typen';
import { silben } from '@/lesson/ablauf';
import { LektionsBild } from '@/lesson/Bilder';
import { FrageAnsicht } from '@/lesson/FrageAnsicht';
import { quizFrage, zusammen } from '@/lesson/quiz';
import { useGefuehl } from '@/lib/gefuehl';
import { useStand } from '@/state/stand';
import { Avatar } from '@/ui/Avatar';
import { Knopf, MiniMuenze, Zeichen } from '@/ui/Bausteine';
import { Seite, zurueck } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { F, stil, T } from '@/ui/theme';

export default function QuizSpiel() {
  const { id } = useLocalSearchParams<{ id: string }>(), { stand } = useStand();
  return stand.konto ? <Drin id={id} /> : <Seite titel="Quiz zu zweit"><Zustand mimik="denkt" titel="Bitte melde dich an." knopf="Zurück" onPress={zurueck} /></Seite>;
}
function Drin({ id }: { id: string }) {
  const { daten, fehler, neu } = useLaden(async () => ({ q: (await server.quizListe()).find((x) => x.id === id) }), id), [fertig, setFertig] = useState<Quiz>(), q = fertig ?? daten?.q;
  if (!daten && !fertig) return <Seite titel="Quiz zu zweit"><Laden fehler={fehler} neu={neu} was="Die Fragen kommen." /></Seite>;
  if (!q) return <Seite titel="Quiz zu zweit"><Zustand mimik="denkt" titel="Dieses Quiz ist nicht mehr da." text="Das ist nicht schlimm. Ihr könnt jederzeit ein neues starten." knopf="Zurück" onPress={zurueck} /></Seite>;
  // Ältere Apps kennen neue Fragen vielleicht noch nicht.
  if (!q.fragen.every(quizFrage)) return <Seite titel="Quiz zu zweit"><Zustand mimik="denkt" titel="Hier sind neue Fragen drin." text="Aktualisiere die App, dann kannst du mitmachen." knopf="Zurück" onPress={zurueck} /></Seite>;
  return !q.meine ? <Fragen q={q} onFertig={setFertig} /> : q.andere ? <Ergebnis q={q} meine={q.meine} andere={q.andere} /> : <Warten q={q} />;
}
function Fragen({ q, onFertig }: { q: Quiz; onFertig: (q: Quiz) => void }) {
  useThema();
  const [i, setI] = useState(-1), [wahl, setWahl] = useState<number[]>([]), a = useAktion(), g = useGefuehl(), { tu } = useStand(), { abgleichen } = useKonto(), wer = `@${q.mit.username}`;
  const weglegen = () => a.los(async () => { await server.quizBeenden(q.id); abgleichen(); zurueck(); });
  if (i < 0) return (
    <Seite titel="Quiz zu zweit" unten={<><Knopf text="Los geht’s" onPress={() => setI(0)} /><Knopf art="leise" text="Lieber nicht" disabled={a.laeuft} onPress={weglegen} /></>}>
      <View style={{ alignItems: 'center', gap: 16, marginTop: 20 }}>
        <Avatar a={q.mit.avatar} groesse={120} />
        <Text accessibilityRole="header" style={[T.titel, { textAlign: 'center' }]}>{q.von_mir ? `Du und ${wer}` : `${wer} möchte mit dir quizzen.`}</Text>
        <Text style={[T.text, { textAlign: 'center' }]}>Fünf Fragen zu Themen, die ihr beide schon hattet. {q.andere_fertig ? `${wer} ist schon fertig.` : 'Jeder antwortet, wann es passt.'}</Text>
        <View style={st.kasten}><Text style={T.fett}>Gut zu wissen</Text><Text style={T.neben}>Am Ende seht ihr beide, was der andere geantwortet hat, auch wenn es falsch war. Sonst sieht das niemand.</Text></View>
        <Fehler f={a.fehler} />
      </View>
    </Seite>
  );
  const f = quizFrage(q.fragen[i])!, letzte = i === q.fragen.length - 1;
  const weiter = () => {
    if (!letzte) { g.tipp(); return setI(i + 1); }
    a.los(async () => {
      const neu = await server.quizAntworten(q.id, wahl);
      // Was nicht saß, kommt beim Üben noch mal. Das bleibt auf dem Gerät.
      q.fragen.forEach((x, k) => { const y = quizFrage(x)!; tu({ t: 'antwort', frage: y.stamm, richtig: !!y.frage.antworten[wahl[k]].richtig }); });
      g.groschen(); onFertig(neu); abgleichen();
    });
  };
  return (
    <Seite titel={`Frage ${i + 1} von ${q.fragen.length}`} unten={<><Fehler f={a.fehler} /><Knopf disabled={wahl[i] === undefined || a.laeuft} text={a.laeuft ? 'Moment …' : letzte ? 'Abschicken' : 'Weiter'} onPress={weiter} /></>}>
      <View key={f.id} style={{ gap: 20, marginTop: 8 }}>
        {f.frage.bild && <LektionsBild bild={f.frage.bild} lektion={lektion(f.lektion)!} />}
        <Text accessibilityRole="header" style={[T.titel, { fontSize: 24, lineHeight: 31 }]}>{silben(f.frage.frage)}</Text>
        {f.frage.beispiel && <Text style={[T.klein, { marginTop: -12 }]}>Beispielrechnung</Text>}
        <FrageAnsicht frage={f.frage} schluessel={`${q.id}${f.id}`} gesperrt={a.laeuft} onAntwort={(x) => { g.tipp(); setWahl((alt) => { const n = [...alt]; n[i] = x.wahl!; return n; }); }} />
      </View>
    </Seite>
  );
}
function Warten({ q }: { q: Quiz }) {
  const a = useAktion();
  return (
    <Seite titel="Quiz zu zweit" unten={<Knopf text="Fertig" onPress={zurueck} />}>
      <Zustand mimik="froh" titel="Deine Antworten sind drin." text={`Sobald @${q.mit.username} auch fertig ist, seht ihr beide das Ergebnis. Du findest es im Profil unter „Quiz zu zweit“.`} />
      <Fehler f={a.fehler} />
      <Knopf art="leise" text="Quiz doch beenden" disabled={a.laeuft} onPress={() => a.los(async () => { await server.quizBeenden(q.id); zurueck(); })} />
    </Seite>
  );
}
/** Beide Antworten nebeneinander. Gezählt wird nur gemeinsam. */
function Ergebnis({ q, meine, andere }: { q: Quiz; meine: number[]; andere: number[] }) {
  useThema();
  const { abgleichen } = useKonto(), gemeldet = useRef(false), wer = `@${q.mit.username}`, n = zusammen(q.fragen, meine, andere), alle = q.fragen.length;
  useEffect(() => { if (gemeldet.current || q.gesehen) return; gemeldet.current = true; server.quizGesehen(q.id).then(() => abgleichen(), () => {}); }, [q.id, q.gesehen, abgleichen]);
  return (
    <Seite titel="Euer Ergebnis" unten={<Knopf text="Fertig" onPress={zurueck} />}>
      <View style={{ alignItems: 'center', gap: 12, marginTop: 6, marginBottom: 24 }}>
        <Avatar a={q.mit.avatar} groesse={92} />
        <Text style={[T.titel, { textAlign: 'center' }]}>Zusammen wusstet ihr {n} von {alle}.</Text>
        <Text style={[T.neben, { textAlign: 'center' }]}>{n === alle ? 'Zu zweit kommt ihr überall durch.' : 'Den Rest klärt ihr unten.'}</Text>
        {q.lohn > 0 && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} accessible accessibilityLabel={`${q.lohn} ${MARKE.waehrung} für euch beide`}><MiniMuenze /><Text style={T.fett}>+{q.lohn} {MARKE.waehrung} für euch beide</Text></View>}
      </View>
      {q.fragen.map((id, i) => {
        const { frage } = quizFrage(id)!, r = frage.antworten.find((x) => x.richtig)!, gleich = meine[i] === andere[i];
        const feld = (wessen: string, k: number) => { const x = frage.antworten[k]; return x && (
          <View style={[st.antwort, x.richtig && { backgroundColor: F.gruenHell }]} accessible accessibilityLabel={`${wessen}: ${x.text}. ${x.richtig ? 'Richtig' : 'Nicht richtig'}`}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Text numberOfLines={1} style={[T.klein, { flexShrink: 1 }]}>{wessen}</Text>{x.richtig && <Zeichen name="haken" groesse={15} farbe={F.gruenText} />}</View>
            <Text style={[T.fett, { fontSize: 16, lineHeight: 22 }]}>{silben(x.text)}</Text>
          </View>); };
        return (
          <View key={id} style={{ gap: 10, paddingVertical: 20, borderTopWidth: 1, borderColor: F.linie }}>
            <Text style={T.fett}>{frage.frage}</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>{gleich ? feld('Ihr beide', meine[i]) : <>{feld('Du', meine[i])}{feld(wer, andere[i])}</>}</View>
            {frage.antworten[meine[i]] !== r && frage.antworten[andere[i]] !== r && <Text style={T.fett}>Richtig ist: {r.text}</Text>}
            <Text style={T.neben}>{r.warum}</Text>
          </View>
        );
      })}
    </Seite>
  );
}
const st = stil((F) => ({
  kasten: { alignSelf: 'stretch', backgroundColor: F.feld, borderRadius: 16, padding: 18, gap: 4 },
  antwort: { flex: 1, backgroundColor: F.feld, borderRadius: 14, padding: 14, gap: 4 },
}));
