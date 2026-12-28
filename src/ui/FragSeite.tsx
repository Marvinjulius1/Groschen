import { router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fragDienst, type FragAntwort } from '@/ask/dienst';
import { MARKE } from '@/config/marke';
import { fragenZu, SPIELBAR } from '@/content';
import { KI_FRAGEN_FREI, kiUebrig, useStand } from '@/state/stand';
import { Knopf, RundKnopf, Tipp, Zeichen } from '@/ui/Bausteine';
import { BewegteFigur } from '@/ui/Figur';
import { useOben, zurueck } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { BREITE, F, schrift, T, stil } from '@/ui/theme';

interface Runde { frage: string; antwort?: FragAntwort; fehler?: boolean }
/** Ohne Lektion: je eine Frage aus den Themen, die gerade dran waren oder als Nächstes kommen. */
const ausAllem = (stufen: Record<string, number>) => {
  const da = SPIELBAR.filter((g) => stufen[g.id] > 0).reverse(), reihe = [...da, ...SPIELBAR.filter((g) => !da.includes(g))].map((g) => fragenZu(g.lektion)).filter((x, i, alle) => alle.indexOf(x) === i);
  return reihe.flatMap((d) => d.antworten.find((a) => a.id === d.vorschlaege[0]) ?? []).filter((a, i, alle) => alle.findIndex((x) => x.frage === a.frage) === i);
};
/** lektion: Fragen zu diesem Thema. reiter: der eigene Bereich in der Leiste unten, dort geht es um alles. */
export function FragSeite({ lektion, reiter }: { lektion?: string; reiter?: boolean }) {
  useThema();
  const { stand, tu } = useStand(), r = useSafeAreaInsets(), oben = useOben();
  const [runden, setRunden] = useState<Runde[]>([]), [text, setText] = useState(''), [wartet, setWartet] = useState(false);
  const rolle = useRef<ComponentRef<typeof ScrollView>>(null);
  const datei = fragenZu(lektion), uebrig = kiUebrig(stand);
  const vorschlaege = reiter ? ausAllem(stand.stufen).filter((a) => !runden.some((x) => x.frage === a.frage)).slice(0, runden.length ? 3 : 4) : datei.antworten.filter((a) => (runden.length === 0 ? datei.vorschlaege.includes(a.id) : !runden.some((x) => x.frage === a.frage))).slice(0, runden.length ? 3 : 4);

  const stelle = async (frage: string) => {
    const f = frage.trim();
    if (!f || wartet || uebrig === 0) return;
    setText(''); setWartet(true); setRunden((x) => [...x, { frage: f }]);
    const setze = (teil: Partial<Runde>) => setRunden((x) => x.map((y, i) => (i === x.length - 1 ? { ...y, ...teil } : y)));
    try { const antwort = await fragDienst.frage({ frage: f, lektion }); setze({ antwort }); tu({ t: 'ki' }); } catch { setze({ fehler: true }); }
    setWartet(false);
  };
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: F.weiss, alignItems: 'center' }}>
      <View style={[st.kopf, { paddingTop: reiter ? r.top + 14 : oben }]}>
        {!reiter && <View style={{ marginLeft: -10 }}><RundKnopf name="zu" label="Zurück zur Lektion" onPress={zurueck} leer /></View>}
        <Text accessibilityRole="header" style={[reiter ? T.gross : T.titel, { flex: 1 }]}>Frag {MARKE.figur}</Text>
        {fragDienst.quelle === 'demo' && <View style={st.demo}><Text style={[T.fett, { fontSize: 15, color: F.schwarz }]}>Demo</Text></View>}
      </View>
      <ScrollView ref={rolle} style={{ width: '100%', maxWidth: BREITE }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 22, paddingTop: 10, gap: 18 }} onContentSizeChange={() => { if (runden.length) rolle.current?.scrollToEnd({ animated: true }); }}>
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <BewegteFigur auftritt="da" groesse={72} mimik={wartet ? 'denkt' : 'frech'} />
          <Text style={[T.text, { flex: 1, fontSize: 18, lineHeight: 25 }]}>{reiter ? 'Frag mich alles rund ums Geld.' : 'Frag alles zum Thema.'} In der Demo sind meine Antworten vorbereitet, noch keine echte KI.</Text>
        </View>
        {runden.map((x, i) => (
          <View key={i} style={{ gap: 10 }}>
            <View style={st.ich}><Text style={[T.fett, { color: F.weiss, fontSize: 17 }]}>{x.frage}</Text></View>
            <View accessibilityLiveRegion="polite" style={st.er}>
              {x.antwort ? <>
                <Text style={[T.text, { fontSize: 18, lineHeight: 26 }]}>{x.antwort.antwort}</Text>
                {x.antwort.beispiel && <View style={st.beispiel}><Text style={[T.klein, { color: F.tinte }]}>Beispiel</Text><Text style={[T.text, { fontSize: 17, lineHeight: 24 }]}>{x.antwort.beispiel}</Text></View>}
              </> : <Text style={T.neben}>{x.fehler ? 'Das hat gerade nicht geklappt. Versuch es noch mal.' : 'Moment …'}</Text>}
            </View>
          </View>
        ))}
        {uebrig > 0 ? !wartet && <View style={{ gap: 8 }}>{vorschlaege.map((a) => <Tipp key={a.id} onPress={() => stelle(a.frage)} style={st.vorschlag}><Text style={[T.fett, { fontSize: 17 }]}>{a.frage}</Text></Tipp>)}</View>
          : <View style={{ gap: 12 }}><Text style={T.neben}>Für heute sind deine {KI_FRAGEN_FREI} freien Fragen gestellt. Morgen gibt es neue. Lernen geht ganz normal weiter.</Text><Knopf art="leise" text={`${MARKE.pro} ansehen`} onPress={() => router.push('/pro')} /></View>}
      </ScrollView>
      <View style={[st.fuss, { paddingBottom: reiter ? 10 : Math.max(r.bottom, 14) }]}>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TextInput value={text} onChangeText={setText} onSubmitEditing={() => stelle(text)} editable={uebrig > 0} placeholder="Deine Frage" placeholderTextColor={F.grau} accessibilityLabel="Deine Frage" returnKeyType="send" maxLength={200} style={st.eingabe} />
          <Tipp onPress={() => stelle(text)} disabled={!text.trim() || wartet || uebrig === 0} label="Frage senden" style={[st.senden, !text.trim() && { backgroundColor: F.matt }]}><Zeichen name="senden" farbe={F.rein} /></Tipp>
        </View>
        <Text style={[T.klein, { textAlign: 'center' }]}>Noch {uebrig} von {KI_FRAGEN_FREI} Fragen heute. Keine Anlage-, Steuer- oder Rechtsberatung.</Text>
      </View>
    </KeyboardAvoidingView>
  );
}
const st = stil((F) => ({
  kopf: { width: '100%', maxWidth: BREITE, paddingHorizontal: 22, paddingBottom: 6, flexDirection: 'row', alignItems: 'center', gap: 6 },
  demo: { backgroundColor: F.gelb, borderRadius: 16, paddingHorizontal: 13, height: 32, justifyContent: 'center' },
  ich: { alignSelf: 'flex-end', maxWidth: '86%', backgroundColor: F.tinte, borderRadius: 24, borderBottomRightRadius: 8, paddingHorizontal: 17, paddingVertical: 12 },
  er: { alignSelf: 'flex-start', maxWidth: '94%', backgroundColor: F.feld, borderRadius: 24, borderBottomLeftRadius: 8, padding: 17, gap: 12 },
  beispiel: { backgroundColor: F.weiss, borderRadius: 16, padding: 14, gap: 3 },
  vorschlag: { minHeight: 52, borderRadius: 22, borderWidth: 2, borderColor: F.linie, paddingHorizontal: 17, paddingVertical: 12, justifyContent: 'center' },
  fuss: { width: '100%', maxWidth: BREITE, paddingHorizontal: 22, paddingTop: 10, gap: 8 },
  eingabe: { flex: 1, minWidth: 0, height: 54, borderRadius: 27, backgroundColor: F.feld, paddingHorizontal: 20, fontSize: 18, color: F.tinte, ...schrift(500) },
  senden: { width: 54, height: 54, borderRadius: 27, backgroundColor: F.blau, alignItems: 'center', justifyContent: 'center' },
}));
