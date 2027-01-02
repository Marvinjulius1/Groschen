import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { Zeichnung } from '@/city/Bild';
import { useNacht } from '@/city/useNacht';
import { bahnhofBox, HIMMEL, zeichneBahnhof } from '@/city/zeichnen';
import { KONTEN_AN } from '@/config/konto';
import { gebaeude } from '@/content';
import { server } from '@/konto/dienst';
import { Gleis } from '@/konto/Gleis';
import { useKonto } from '@/konto/Konto';
import { useAktion, useLaden } from '@/konto/laden';
import { besuche, Fehler, Klein, Laden, Person, Zustand } from '@/konto/Teile';
import { GeschenkBild } from '@/konto/Geschenke';
import type { Bahnhof as Bahnhofsdaten, Neuigkeit, Reaktion } from '@/konto/typen';
import { GESCHENK, nachbarnAus, REAKTION, wasPassiert } from '@/konto/worte';
import { ERFOLGE } from '@/state/erfolge';
import { bahnhofBau, bahnhofStufe, fehltNoch, kannAusbauen, naechsteStufe, scheine, stufeVon } from '@/state/bahnhof';
import { useStand, type Stand } from '@/state/stand';
import { Abzeichen } from '@/ui/Abzeichen';
import { Avatar } from '@/ui/Avatar';
import { Knopf, MiniSchein, Reihe, Tipp, Zeichen } from '@/ui/Bausteine';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { F, FARBE, T } from '@/ui/theme';

const Titel = ({ text }: { text: string }) => { useThema(); return <Text accessibilityRole="header" style={[T.titel, { marginTop: 30, marginBottom: 6 }]}>{text}</Text>; };

export default function BahnhofSeite() {
  useThema();
  const { stand } = useStand();
  if (KONTEN_AN && stand.konto) return <Bahnhof />;
  return (
    <Seite titel="Bahnhof">
      <Zuhause /><Ausbau stand={stand} />
      {KONTEN_AN ? <Zustand mimik="froh" titel="Hol deine Freunde dazu." text="Mit einem Konto besuchst du ihre Städte und sie deine." knopf="Konto anlegen" onPress={() => router.push('/konto')} />
        : <Zustand mimik="denkt" titel="Hier fahren bald Züge zu deinen Freunden." text="In dieser Testversion sind Konten noch ausgeschaltet. Sobald sie an sind, findest du hier deine Freunde." />}
    </Seite>
  );
}
/** Der eigene Bahnhof, solange es noch keine Strecke zu anderen gibt. */
function Zuhause() {
  useThema();
  const { stand } = useStand(), nacht = useNacht(), stufe = bahnhofStufe(stand.deko), bild = useMemo(() => zeichneBahnhof(bahnhofBau(stufe, stand.bahnhof), [0, 0]), [stufe, stand.bahnhof]);
  return <View style={{ height: 200, borderRadius: 20, overflow: 'hidden', backgroundColor: HIMMEL[nacht ? 'nacht' : 'tag'].wiese, padding: 10 }}><Zeichnung flaechen={bild} nacht={nacht} box={bahnhofBox(stufe, true)} /></View>;
}
/** Welche Stufe der Bahnhof hat und was als Nächstes geht. */
function Ausbau({ stand }: { stand: Stand }) {
  useThema();
  const stufe = bahnhofStufe(stand.deko), n = naechsteStufe(stand), da = scheine(stand);
  return (
    <Tipp onPress={() => router.push('/bahnhof-bauen')} label={`${stufeVon(stufe).name}, Stufe ${stufe} von 6. ${da} Scheine. Ausbauen und schmücken`} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: F.feld, borderRadius: 16, paddingHorizontal: 18, minHeight: 74, paddingVertical: 12, marginTop: 16 }}>
      <View style={{ flex: 1, gap: 2 }}><Text style={T.fett}>{stufeVon(stufe).name}</Text><Text style={T.klein}>{!n ? 'Fertig ausgebaut. Schmücken geht immer.' : kannAusbauen(stand) ? `Bereit für: ${n.name}` : `Noch ${fehltNoch(stand)} bis ${n.name}`}</Text></View>
      <MiniSchein /><Text style={T.fett}>{da}</Text><Zeichen name="weiter" groesse={18} farbe={F.grau} />
    </Tipp>
  );
}
function Bahnhof() {
  useThema();
  const { ich, abgleichen } = useKonto(), { daten: d, fehler, neu } = useLaden(server.bahnhof), a = useAktion(), { stand } = useStand();
  const [gewaehlt, setWahl] = useState<number>(), [ab, setAb] = useState(false), [alle, setAlle] = useState(false);
  useFocusEffect(useCallback(() => { neu(); return () => setAb(false); }, [neu]));
  const antworte = (id: string, ja: boolean) => a.los(async () => { await server.antworten(id, ja); await neu(); abgleichen(); });
  const reagiere = (n: Neuigkeit, wie: Reaktion) => a.los(async () => { await server.reagieren(n.id, n.meine === wie ? null : wie); await neu(); });
  // Am Gleis steht nur, wen man wirklich besuchen kann.
  const halte = d ? d.ich_folge.filter((p) => p.status === 'bestaetigt') : [], wahl = Math.min(gewaehlt ?? (halte.length ? 1 : 0), halte.length + 1), ziel = halte[wahl - 1], zielName = useRef<string>(undefined);
  useEffect(() => { zielName.current = ziel?.username; }, [ziel]);
  const weg = useCallback(() => { if (zielName.current) besuche(zielName.current); }, []);
  if (!d || !ich) return <Seite titel="Bahnhof"><Laden fehler={fehler} neu={neu} was="Der Zug fährt gleich ein." /></Seite>;
  const fahre = () => { if (ziel) setAb(true); else if (halte.length && wahl === 0) setWahl(1); else router.push('/einladen'); };
  const stufe = bahnhofStufe(stand.deko), geschenke = d.geschenke ?? [];
  const leute = nachbarnAus(d), beide = (id: string) => d.follower.some((x) => x.id === id) && halte.some((x) => x.id === id);
  return (
    <Seite titel="Bahnhof">
      <View style={{ marginHorizontal: -22, alignItems: 'center' }}><Gleis bau={bahnhofBau(stufe, stand.bahnhof, geschenke.slice(0, 6).reverse().map((x) => x.was))} key={halte.map((p) => p.id).join()} ich={{ ...ich.avatar, zubehoer: stand.traegt }} halte={halte} wahl={wahl} onWahl={setWahl} onTipp={fahre} ab={ab} onWeg={weg} /></View>
      <View style={{ gap: 10, marginTop: 18 }}>
        <Text accessibilityLiveRegion="polite" style={[T.neben, { textAlign: 'center' }]}>{ziel ? `Nächster Halt: ${ziel.username}${ziel.bahnhof ? `, ${stufeVon(ziel.bahnhof.stufe).name}` : ''}` : halte.length ? (wahl === 0 ? `${halte.length} ${halte.length === 1 ? 'Dorf liegt' : 'Dörfer liegen'} an deiner Strecke.` : 'Hier ist noch Platz für jemanden.') : 'Noch ist es ruhig am Gleis. Hol jemanden dazu, dann fährt hier ein Zug.'}</Text>
        <Knopf art="blau" text={ziel || (halte.length && wahl === 0) ? 'Ab ins Nachbardorf' : 'Nachbarn hinzufügen'} disabled={ab} onPress={fahre} />
      </View>
      <Ausbau stand={stand} />
      {fehler && <View style={{ marginTop: 14 }}><Fehler f={fehler} /></View>}
      <Fehler f={a.fehler} />

      {d.anfragen.length > 0 && <>
        <Titel text={d.anfragen.length === 1 ? 'Jemand möchte dich besuchen' : `${d.anfragen.length} möchten dich besuchen`} />
        {d.anfragen.map((p) => <View key={p.id} style={{ backgroundColor: F.feld, borderRadius: 16, paddingHorizontal: 16, paddingTop: 6, paddingBottom: 14, marginTop: 8 }}>
          <Person p={p} />
          <View style={{ flexDirection: 'row', gap: 8 }}><Klein voll text="Annehmen" label={`${p.username} annehmen`} onPress={() => antworte(p.id, true)} /><Klein text="Ablehnen" label={`${p.username} ablehnen`} onPress={() => antworte(p.id, false)} /></View>
        </View>)}
      </>}

      {geschenke.length > 0 && <>
        <Titel text={geschenke.length === 1 ? 'Ein Geschenk für dich' : `${geschenke.length} Geschenke für dich`} />
        <Text style={T.neben}>{geschenke.length > 6 ? 'Die neuesten sechs stehen an deinem Bahnhof.' : 'Sie stehen an deinem Bahnhof.'} Von wem sie sind, siehst nur du.</Text>
        {(alle ? geschenke : geschenke.slice(0, 4)).map((x) => <Gabe key={x.von.id} x={x} weg={() => a.los(async () => { await server.geschenkEntfernen(x.von.id); await neu(); abgleichen(); })} />)}
        {geschenke.length > 4 && !alle && <View style={{ alignSelf: 'flex-start', marginTop: 6 }}><Klein text="Alle zeigen" onPress={() => setAlle(true)} /></View>}
      </>}

      {d.neuigkeiten.length > 0 && <Titel text="Post aus anderen Städten" />}
      {d.neuigkeiten.map((n) => <Postkarte key={n.id} n={n} onReaktion={(w) => reagiere(n, w)} />)}
      {d.reaktionen.length > 0 && <>
        <Titel text="Für dich" />
        {d.reaktionen.map((x, i) => <Person key={i} p={x.von} unter={`${REAKTION[x.wie]} Zu: ${x.art === 'erfolg' ? ERFOLGE.find((e) => e.id === x.ref)?.name : gebaeude(x.ref)?.name}`} />)}
      </>}

      {leute.length > 0 && <Titel text="Alle Nachbarn" />}
      {leute.map(({ p, wartet }) => <Person key={p.id} p={p} unter={wartet ? 'Anfrage ist unterwegs' : beide(p.id) ? 'Ihr besucht euch gegenseitig' : halte.some((x) => x.id === p.id) ? 'Von dir hinzugefügt' : 'Kann dich besuchen'} />)}
      {leute.length > 0 && <Reihe zeichen="plus" titel="Nachbarn hinzufügen" onPress={() => router.push('/einladen')} />}
    </Seite>
  );
}
/** Ein Geschenk mit dem Namen, von dem es kommt. Besuchen, oder wegräumen mit einem zweiten Tipp. */
function Gabe({ x, weg }: { x: NonNullable<Bahnhofsdaten['geschenke']>[number]; weg: () => void }) {
  useThema();
  const [sicher, setSicher] = useState(false);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 }}>
      <Tipp onPress={() => besuche(x.von.username)} label={`${GESCHENK[x.was]} von ${x.von.username}. Besuchen`} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 64 }}>
        <GeschenkBild was={x.was} groesse={60} /><View style={{ flex: 1 }}><Text style={T.fett}>{GESCHENK[x.was]}</Text><Text numberOfLines={1} style={T.klein}>von {x.von.username}</Text></View>
      </Tipp>
      <Klein text={sicher ? 'Wirklich weg?' : 'Wegräumen'} label={`${GESCHENK[x.was]} von ${x.von.username} ${sicher ? 'wirklich wegräumen' : 'wegräumen'}`} onPress={() => (sicher ? weg() : setSicher(true))} />
    </View>
  );
}
/** Eine Neuigkeit als Postkarte mit Briefmarke. */
function Postkarte({ n, onReaktion }: { n: Neuigkeit; onReaktion: (w: Reaktion) => void }) {
  useThema();
  const e = n.art === 'erfolg' ? ERFOLGE.find((x) => x.id === n.ref) : undefined, g = gebaeude(n.ref);
  return (
    <View style={{ borderWidth: 2, borderColor: F.linie, borderRadius: 16, padding: 16, gap: 12, marginTop: 10 }}>
      <Tipp onPress={() => besuche(n.von.username)} label={`${n.von.username} ${wasPassiert(n)}. Besuchen`} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Avatar a={n.von.avatar} groesse={48} />
        <Text style={[T.text, { flex: 1, fontSize: 18, lineHeight: 24 }]}><Text style={T.fett}>{n.von.username}</Text> {wasPassiert(n)}</Text>
        {e ? <Abzeichen e={e} groesse={56} /> : <View style={{ width: 46, height: 54, borderRadius: 8, backgroundColor: FARBE[g?.farbe ?? 'blau'], alignItems: 'center', justifyContent: 'center' }}><Zeichen name={n.art === 'fertig' ? 'haken' : 'plus'} farbe={g?.farbe === 'gelb' ? F.schwarz : F.rein} /></View>}
      </Tipp>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{(Object.keys(REAKTION) as Reaktion[]).map((w) => <Klein key={w} text={REAKTION[w]} an={n.meine === w} onPress={() => onReaktion(w)} />)}</View>
    </View>
  );
}
