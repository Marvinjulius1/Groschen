import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Share, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { REGELN_STAND } from '@/config/konto';
import { server } from '@/konto/dienst';
import { useKonto } from '@/konto/Konto';
import { useAktion } from '@/konto/laden';
import { einladungslink } from '@/konto/link';
import { Baukasten, besuche, Fehler, Feld, Haken, Wahl, Zustand } from '@/konto/Teile';
import type { AvatarBau } from '@/konto/typen';
import { useStand } from '@/state/stand';
import { Knopf, RundKnopf, Schalter, Tipp } from '@/ui/Bausteine';
import { BewegteFigur } from '@/ui/Figur';
import { Qr } from '@/ui/Qr';
import { useOben } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { BREITE, F, T, stil } from '@/ui/theme';

type Schritt = 'email' | 'code' | 'name' | 'avatar' | 'sichtbar' | 'freunde';
const FOLGE: Schritt[] = ['name', 'avatar', 'sichtbar', 'freunde'];
const NAME = { frei: undefined, vergeben: 'Der Name ist schon weg.', gesperrt: 'Der Name geht leider nicht. Er darf nicht beleidigen oder offiziell wirken.', form: '3 bis 20 Zeichen: Buchstaben ohne Umlaute, Zahlen, Punkt und Unterstrich.' };

export default function Konto() {
  useThema();
  const { stand, tu } = useStand(), { ich, schalter, einladung, merkeEinladung, verbinde, setzeIch, netz } = useKonto(), r = useSafeAreaInsets();
  const { schonda } = useLocalSearchParams<{ schonda?: string }>();
  const [schritt, setSchritt] = useState<Schritt>('email'), { laeuft, fehler, los, setFehler } = useAktion();
  const [email, setEmail] = useState(''), [code, setCode] = useState(''), [neuerCode, setNeuerCode] = useState(false);
  const [name, setName] = useState(''), [anzeige, setAnzeige] = useState(''), [nameFehler, setNameFehler] = useState<string>();
  const [avatar, setAvatar] = useState<AvatarBau>({ farbe: 'gelb', gesicht: 'froh', hut: 'ohne', grund: 'blau' });
  const [oeffentlich, setOeffentlich] = useState(false), [aktivitaet, setAktivitaet] = useState(false), [alt, setAlt] = useState(false), [regeln, setRegeln] = useState(false);

  // Ein Konto geht auch schon vor der ersten Lektion. Dann gibt es noch keine Stadt zu sichern.
  const leer = !Object.values(stand.stufen).some((x) => x > 0);
  const zurStadt = () => { if (!stand.begruesst) tu({ t: 'begruesst' }); router.dismissTo('/stadt'); };
  const gehe = (s: Schritt) => { setFehler(undefined); setSchritt(s); };
  const angemeldet = async (trotzdem = false) => { if (await verbinde(trotzdem)) zurStadt(); else gehe('name'); };
  const schicken = (nochmal = false) => los(async () => { await server.codeSchicken(email.trim()); setNeuerCode(nochmal); setCode(''); setSchritt('code'); });
  const pruefeCode = (c: string) => los(async () => { await server.codePruefen(email.trim(), c); await angemeldet(); });
  const mit = (f: () => Promise<void>) => los(async () => { await f(); await angemeldet(); });
  const pruefeName = () => los(async () => { const u = await server.namePruefen(name); setNameFehler(NAME[u]); if (u === 'frei') { if (!anzeige.trim()) setAnzeige(name); setSchritt('avatar'); } });
  const anlegen = () => los(async () => {
    try { setzeIch(await server.anlegen({ name, anzeige: anzeige.trim() || name, avatar, oeffentlich, aktivitaet, mindestens_16: alt, regeln: REGELN_STAND })); }
    catch (e) { const art = (e as { art?: string }).art; if (art === 'name_vergeben' || art === 'name_gesperrt' || art === 'name_form') { setSchritt('name'); if (art === 'name_gesperrt') setNameFehler(NAME.gesperrt); } throw e; }
    await verbinde();
    setSchritt('freunde');
  });

  // Schon angemeldet und hier gelandet, zum Beispiel über einen Link
  if (ich && schritt === 'email' && netz !== 'neu_anmelden') return <Rahmen><Zustand mimik="froh" titel="Du bist angemeldet." text={`@${ich.username}`} knopf="Zur Stadt" onPress={zurStadt} /></Rahmen>;

  const i = FOLGE.indexOf(schritt), apple = Platform.OS === 'ios' && schalter.anmeldung.apple;
  // Auf dem iPhone verlangt Apple neben Google auch eine datensparsame Anmeldung. Deshalb gibt es Google dort nur zusammen mit Apple.
  const google = schalter.anmeldung.google && (Platform.OS !== 'ios' || schalter.anmeldung.apple);
  const zurueck = schritt === 'email' ? () => (router.canGoBack() ? router.back() : router.replace('/')) : schritt === 'code' ? () => gehe('email') : i > 0 && schritt !== 'freunde' ? () => gehe(FOLGE[i - 1]) : undefined;

  return (
    <Rahmen oben={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 }}>
      {zurueck && <View style={{ marginLeft: -10 }}><RundKnopf name={schritt === 'email' ? 'zu' : 'zurueck'} label="Zurück" onPress={zurueck} leer /></View>}
      {i >= 0 && <View accessible accessibilityLabel={`Schritt ${i + 1} von ${FOLGE.length}`} style={{ flex: 1, flexDirection: 'row', gap: 6 }}>{FOLGE.map((f, k) => <View key={f} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: k <= i ? F.gruen : F.linie }} />)}</View>}
    </View>}
      unten={<View style={{ gap: 10, paddingBottom: Math.max(r.bottom, 18) }}>
        <Fehler f={fehler} />
        {fehler?.art === 'anderes_konto' && <Knopf art="leise" text="Trotzdem wechseln" onPress={() => los(() => angemeldet(true))} />}
        {schritt === 'email' && <Knopf text={laeuft ? 'Moment …' : 'Code schicken'} disabled={laeuft || !/^\S+@\S+\.\S{2,}$/.test(email.trim())} onPress={() => schicken()} />}
        {schritt === 'code' && <Knopf text={laeuft ? 'Moment …' : 'Weiter'} disabled={laeuft || code.length !== 6} onPress={() => pruefeCode(code)} />}
        {schritt === 'name' && <Knopf text={laeuft ? 'Moment …' : 'Weiter'} disabled={laeuft || name.length < 3} onPress={pruefeName} />}
        {schritt === 'avatar' && <Knopf text="Weiter" onPress={() => gehe('sichtbar')} />}
        {schritt === 'sichtbar' && <Knopf text={laeuft ? 'Moment …' : leer ? 'Konto anlegen' : 'Stadt sichern'} disabled={laeuft || !alt || !regeln} onPress={anlegen} />}
        {schritt === 'freunde' && <><Knopf text="Link teilen" onPress={() => { Share.share({ message: `Besuch meine Stadt in Groschen: ${einladungslink(name)}` }).catch(() => {}); }} />
          {einladung && einladung !== name ? <Knopf art="leise" text={`@${einladung} besuchen`} onPress={() => { const e = einladung; merkeEinladung(null); zurStadt(); besuche(e); }} /> : <Knopf art="leise" text="Zur Stadt" onPress={zurStadt} />}</>}
      </View>}>

      {schritt === 'email' && <>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><BewegteFigur auftritt="da" groesse={84} mimik="froh" /><Text accessibilityRole="header" style={[T.titel, { flex: 1 }]}>{stand.hatteKonto || schonda ? 'Willkommen zurück.' : leer ? 'Leg dein Konto an.' : 'Sichere deine Stadt und finde deine Freunde.'}</Text></View>
        <Text style={T.neben}>{schonda ? 'Melde dich mit derselben Adresse an wie beim letzten Mal.' : 'Ohne Passwort. Du bekommst einen Code per E-Mail. ' + (leer ? 'Deine erste Lektion geht auch ohne Konto.' : 'Was du schon gebaut hast, nimmst du mit.')}</Text>
        <Feld titel="E-Mail" value={email} onChangeText={setEmail} placeholder="du@beispiel.de" autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" autoCorrect={false} maxLength={200} onSubmitEditing={() => email.includes('@') && schicken()} returnKeyType="next" hinweis="Sieht niemand außer dir. Wir schicken keine Werbung." />
        {apple && <Knopf text="Mit Apple anmelden" onPress={() => mit(server.mitApple)} />}
        {google && <Knopf art="leise" text="Mit Google anmelden" onPress={() => mit(server.mitGoogle)} />}
      </>}
      {schritt === 'code' && <>
        <Text accessibilityRole="header" style={T.gross}>Schau in dein Postfach.</Text>
        <Text style={T.neben}>{neuerCode ? 'Neuer Code ist unterwegs an' : 'Der Code ist unterwegs an'} {email.trim()}. Vielleicht liegt er im Spam.</Text>
        <Feld titel="Code" value={code} onChangeText={(x) => { const c = x.replace(/\D/g, '').slice(0, 6); setCode(c); if (c.length === 6 && !laeuft) pruefeCode(c); }} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" placeholder="6 Ziffern" style={{ fontSize: 30, letterSpacing: 8, minHeight: 72 }} />
        <Tipp onPress={() => schicken(true)} disabled={laeuft} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={[T.fett, { textDecorationLine: 'underline' }]}>Neuen Code schicken</Text></Tipp>
      </>}
      {schritt === 'name' && <>
        <Text accessibilityRole="header" style={T.gross}>Wie heißt du hier?</Text>
        <Feld titel="Nutzername" value={name} onChangeText={(x) => { setName(x.toLowerCase().replace(/\s/g, '').slice(0, 20)); setNameFehler(undefined); }} autoCapitalize="none" autoCorrect={false} autoComplete="off" placeholder="zum Beispiel lena.baut" fehler={nameFehler} hinweis="Damit finden dich Freunde. Nimm lieber nicht deinen vollen Namen." />
        <Feld titel="Anzeigename" value={anzeige} onChangeText={setAnzeige} maxLength={24} autoComplete="off" placeholder="So sehen dich deine Freunde" hinweis="Freiwillig und jederzeit änderbar." />
      </>}
      {schritt === 'avatar' && <><Text accessibilityRole="header" style={T.gross}>Bau dir deine Münze.</Text><Baukasten a={avatar} onChange={setAvatar} /></>}
      {schritt === 'sichtbar' && <>
        <Text accessibilityRole="header" style={T.gross}>Wer darf dich besuchen?</Text>
        <Wahl titel="Privat, ich bestätige Nachbarn" text="Nur wen du annimmst, sieht deine Stadt und deine Abzeichen." an={!oeffentlich} onPress={() => setOeffentlich(false)} />
        <Wahl titel="Öffentlich" text="Alle mit Konto können deine Stadt und deine Abzeichen ansehen." an={oeffentlich} onPress={() => setOeffentlich(true)} />
        <Schalter titel="Neues Gebautes teilen" text="Nachbarn sehen, wenn du etwas gebaut hast" an={aktivitaet} onPress={() => setAktivitaet(!aktivitaet)} />
        <View style={{ gap: 6 }}>
          <Haken an={alt} onPress={() => setAlt(!alt)} label="Ich bin mindestens 16."><Text style={T.fett}>Ich bin mindestens 16.</Text><Text style={T.klein}>Dein Geburtsdatum speichern wir nicht.</Text></Haken>
          <Haken an={regeln} onPress={() => setRegeln(!regeln)} label="Ich bin mit den Regeln einverstanden."><Text style={T.fett}>Ich bin mit den Regeln einverstanden.</Text></Haken>
          <Tipp role="link" onPress={() => router.push('/regeln' as Href)} style={{ minHeight: 44, justifyContent: 'center', marginLeft: 41 }}><Text style={[T.fett, { fontSize: 16, textDecorationLine: 'underline' }]}>Regeln und Datenschutz lesen</Text></Tipp>
        </View>
      </>}
      {schritt === 'freunde' && <>
        <Text accessibilityRole="header" style={T.gross}>{leer ? 'Willkommen in der Stadt.' : 'Deine Stadt ist sicher.'}</Text>
        <Text style={T.neben}>Magst du jemanden einladen? Zeig den Code oder teile den Link. Geht auch jederzeit später im Profil.</Text>
        <View style={{ backgroundColor: F.gelb, borderRadius: 34, padding: 24, gap: 12, alignItems: 'center' }}><Qr text={einladungslink(name)} groesse={180} label={`QR-Code zu deiner Stadt, ${name}`} /><Text style={[T.titel, { color: F.schwarz }]}>@{name}</Text></View>
      </>}
    </Rahmen>
  );
}
function Rahmen({ children, oben, unten }: { children: React.ReactNode; oben?: React.ReactNode; unten?: React.ReactNode }) {
  useThema();
  const platzOben = useOben();
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={st.seite}>
      <View style={[st.breit, { paddingTop: platzOben }]}>{oben}</View>
      <ScrollView style={{ width: '100%', maxWidth: BREITE }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 22, paddingVertical: 14, gap: 20 }}>{children}</ScrollView>
      {unten && <View style={[st.breit, { paddingTop: 10 }]}>{unten}</View>}
    </KeyboardAvoidingView>
  );
}
const st = stil((F) => ({ seite: { flex: 1, backgroundColor: F.weiss, alignItems: 'center' }, breit: { width: '100%', maxWidth: BREITE, paddingHorizontal: 22 } }));
