import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Share, Text, View } from 'react-native';
import { KONTEN_AN } from '@/config/konto';
import { gebaeude } from '@/content';
import { server } from '@/konto/dienst';
import { useKonto } from '@/konto/Konto';
import { useAktion, useLaden } from '@/konto/laden';
import { einladungslink } from '@/konto/link';
import { besuche, Fehler, Feld, Klein, Laden, Person, Zustand } from '@/konto/Teile';
import type { Neuigkeit, Reaktion } from '@/konto/typen';
import { REAKTION, wasPassiert } from '@/konto/worte';
import { ERFOLGE } from '@/state/erfolge';
import { useStand } from '@/state/stand';
import { Abzeichen } from '@/ui/Abzeichen';
import { Avatar } from '@/ui/Avatar';
import { Knopf, Tipp, Zeichen, Zeile } from '@/ui/Bausteine';
import { Qr } from '@/ui/Qr';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { F, FARBE, T } from '@/ui/theme';

const Titel = ({ text }: { text: string }) => { useThema(); return <Text accessibilityRole="header" style={[T.titel, { marginTop: 30, marginBottom: 6 }]}>{text}</Text>; };

export default function BahnhofSeite() {
  useThema();
  const { stand } = useStand();
  if (KONTEN_AN && stand.konto) return <Bahnhof />;
  return (
    <Seite titel="Freunde">
      {KONTEN_AN ? <Zustand mimik="froh" titel="Hol deine Freunde dazu." text="Mit einem Konto besuchst du ihre Städte und sie deine." knopf="Konto anlegen" onPress={() => router.push('/konto')} />
        : <Zustand mimik="denkt" titel="Hier fahren bald Züge zu deinen Freunden." text="In dieser Testversion sind Konten noch ausgeschaltet. Sobald sie an sind, findest du hier deine Freunde." />}
    </Seite>
  );
}
function Bahnhof() {
  useThema();
  const { ich, abgleichen } = useKonto(), { daten: d, fehler, neu } = useLaden(server.bahnhof), a = useAktion();
  const [code, setCode] = useState(false), [gewaehlt, setListe] = useState<'ich_folge' | 'follower'>();
  useFocusEffect(useCallback(() => { neu(); }, [neu]));
  const antworte = (id: string, ja: boolean) => a.los(async () => { await server.antworten(id, ja); await neu(); abgleichen(); });
  const reagiere = (n: Neuigkeit, wie: Reaktion) => a.los(async () => { await server.reagieren(n.id, n.meine === wie ? null : wie); await neu(); });
  if (!d) return <Seite titel="Bahnhof"><Laden fehler={fehler} neu={neu} was="Der Zug fährt gleich ein." /></Seite>;
  const link = ich ? einladungslink(ich.username) : '', liste = gewaehlt ?? (d.ich_folge.length || !d.follower.length ? 'ich_folge' : 'follower'), leute = d[liste], park = d.ziele.filter((z) => !z.erreicht)[0], parkFrage = d.ziele.filter((z) => !z.dabei && !z.erreicht).length;
  return (
    <Seite titel="Bahnhof">
      <Text style={[T.neben, { marginTop: -8, marginBottom: 16 }]}>Von hier fährst du in die Städte deiner Freunde.</Text>
      {fehler && <View style={{ marginBottom: 14 }}><Fehler f={fehler} /></View>}
      <Fehler f={a.fehler} />
      <Suche />

      {d.anfragen.length > 0 && <>
        <Titel text={d.anfragen.length === 1 ? 'Jemand möchte dich besuchen' : `${d.anfragen.length} möchten dich besuchen`} />
        {d.anfragen.map((p) => <View key={p.id} style={{ backgroundColor: F.gelbHell, borderRadius: 28, paddingHorizontal: 16, paddingTop: 6, paddingBottom: 14, marginTop: 8 }}>
          <Person p={p} />
          <View style={{ flexDirection: 'row', gap: 8 }}><Klein voll text="Annehmen" label={`${p.username} annehmen`} onPress={() => antworte(p.id, true)} /><Klein text="Ablehnen" label={`${p.username} ablehnen`} onPress={() => antworte(p.id, false)} /></View>
        </View>)}
      </>}

      {d.neuigkeiten.length > 0 && <Titel text="Post aus anderen Städten" />}
      {d.neuigkeiten.map((n) => <Postkarte key={n.id} n={n} onReaktion={(w) => reagiere(n, w)} />)}
      {d.reaktionen.length > 0 && <>
        <Titel text="Für dich" />
        {d.reaktionen.map((x, i) => <Person key={i} p={x.von} unter={`${REAKTION[x.wie]} Zu: ${x.art === 'erfolg' ? ERFOLGE.find((e) => e.id === x.ref)?.name : gebaeude(x.ref)?.name}`} />)}
      </>}

      <Titel text="Deine Leute" />
      {d.ich_folge.length + d.follower.length === 0 ? <Zustand mimik="frech" titel="Noch ist es ruhig am Gleis." text="Lade jemanden ein oder such oben nach einem Nutzernamen. Alleine lernen ist auch völlig okay." /> : <>
        <View style={{ flexDirection: 'row', gap: 8, marginVertical: 6 }}><Klein text={`Du folgst ${d.ich_folge.length}`} an={liste === 'ich_folge'} onPress={() => setListe('ich_folge')} /><Klein text={`Dir folgen ${d.follower.length}`} an={liste === 'follower'} onPress={() => setListe('follower')} /></View>
        {leute.map((p) => <Person key={p.id} p={p} unter={'status' in p && p.status === 'angefragt' ? 'Anfrage ist unterwegs' : undefined} />)}
        {leute.length === 0 && <Text style={[T.neben, { paddingVertical: 14 }]}>{liste === 'ich_folge' ? 'Du folgst noch niemandem.' : 'Dir folgt noch niemand.'}</Text>}
      </>}

      <View style={{ marginTop: 26, backgroundColor: F.blauHell, borderRadius: 30, padding: 20, gap: 12 }}>
        <Text style={T.titel}>Jemanden einladen</Text>
        <Text style={T.neben}>Wer den Link öffnet, landet direkt vor deiner Stadt.</Text>
        {code && <Qr text={link} label={`QR-Code zu deiner Stadt, ${ich?.username}`} />}
        <Knopf text="Link teilen" onPress={() => { Share.share({ message: `Besuch meine Stadt in Groschen: ${link}` }).catch(() => setCode(true)); }} />
        <Tipp onPress={() => setCode(!code)} style={{ minHeight: 44, justifyContent: 'center', alignItems: 'center' }}><Text style={T.fett}>{code ? 'QR-Code ausblenden' : 'QR-Code zeigen'}</Text></Tipp>
      </View>
      <Zeile zeichen="baum" farbe="gruen" titel="Zusammen einen Park bauen" text={parkFrage ? 'Du bist eingeladen' : park ? `${park.geschafft} von ${park.ziel} Schritten` : 'Freiwillig, mit bis zu 4 Freunden'} marke={parkFrage} onPress={() => router.push('/park')} />
    </Seite>
  );
}
function Suche() {
  useThema();
  const [name, setName] = useState(''), [leer, setLeer] = useState(false), a = useAktion(), n = name.trim().replace(/^@/, '').toLowerCase();
  const los = () => a.los(async () => { setLeer(false); if (await server.profil(n)) { setName(''); besuche(n); } else setLeer(true); });
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
        <View style={{ flex: 1 }}><Feld titel="Nutzername" value={name} onChangeText={(x) => { setName(x); setLeer(false); }} autoCapitalize="none" autoCorrect={false} autoComplete="off" placeholder="Genauer Name" onSubmitEditing={() => n.length > 2 && los()} returnKeyType="search" /></View>
        <Tipp label="Suchen" disabled={a.laeuft || n.length < 3} onPress={los} style={{ width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', backgroundColor: n.length < 3 ? F.matt : F.blau }}><Zeichen name="suche" farbe={F.rein} /></Tipp>
      </View>
      {leer && <Text accessibilityLiveRegion="polite" style={T.neben}>Unter diesem Namen haben wir niemanden gefunden. Stimmt jeder Buchstabe?</Text>}
      <Fehler f={a.fehler} />
    </View>
  );
}
/** Eine Neuigkeit als Postkarte mit Briefmarke. */
function Postkarte({ n, onReaktion }: { n: Neuigkeit; onReaktion: (w: Reaktion) => void }) {
  useThema();
  const e = n.art === 'erfolg' ? ERFOLGE.find((x) => x.id === n.ref) : undefined, g = gebaeude(n.ref);
  return (
    <View style={{ borderWidth: 2, borderColor: F.linie, borderRadius: 28, padding: 16, gap: 12, marginTop: 10 }}>
      <Tipp onPress={() => besuche(n.von.username)} label={`${n.von.anzeige ?? n.von.username} ${wasPassiert(n)}. Besuchen`} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Avatar a={n.von.avatar} groesse={48} />
        <Text style={[T.text, { flex: 1, fontSize: 18, lineHeight: 24 }]}><Text style={T.fett}>{n.von.anzeige ?? n.von.username}</Text> {wasPassiert(n)}</Text>
        {e ? <Abzeichen e={e} groesse={56} /> : <View style={{ width: 46, height: 54, borderRadius: 8, backgroundColor: FARBE[g?.farbe ?? 'blau'], alignItems: 'center', justifyContent: 'center' }}><Zeichen name={n.art === 'fertig' ? 'haken' : 'plus'} farbe={g?.farbe === 'gelb' ? F.schwarz : F.rein} /></View>}
      </Tipp>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{(Object.keys(REAKTION) as Reaktion[]).map((w) => <Klein key={w} text={REAKTION[w]} an={n.meine === w} onPress={() => onReaktion(w)} />)}</View>
    </View>
  );
}
