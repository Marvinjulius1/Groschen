import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Share, Text, useWindowDimensions, View } from 'react-native';
import { PASSWORT_AB, REGELN_STAND } from '@/config/konto';
import { BriefSzene, Buehne, CodeFeld, Empfaenger, SchildSzene, StadtSzene, Titel, TorSzene, Umschalter } from '@/konto/Buehne';
import { server } from '@/konto/dienst';
import { useKonto } from '@/konto/Konto';
import { useAktion } from '@/konto/laden';
import { einladungslink } from '@/konto/link';
import { Baukasten, besuche, Fehler, Feld, Haken, Klein, Wahl } from '@/konto/Teile';
import type { AvatarBau } from '@/konto/typen';
import { useStand } from '@/state/stand';
import { Avatar } from '@/ui/Avatar';
import { Knopf, Schalter, Tipp } from '@/ui/Bausteine';
import { Qr } from '@/ui/Qr';
import { useThema } from '@/ui/Thema';
import { F, FARBE, T } from '@/ui/theme';

type Schritt = 'start' | 'code' | 'vergessen' | 'neu' | 'name' | 'avatar' | 'sichtbar' | 'freunde';
const FOLGE: Schritt[] = ['name', 'avatar', 'sichtbar', 'freunde'];
const NAME = { frei: undefined, vergeben: 'Der Name ist schon weg.', gesperrt: 'Der Name geht leider nicht. Er darf nicht beleidigen oder offiziell wirken.', form: '3 bis 20 Zeichen: Buchstaben ohne Umlaute, Zahlen, Punkt und Unterstrich.' };
const istMail = (x: string) => /^\S+@\S+\.\S{2,}$/.test(x);

export default function Konto() {
  useThema();
  const { stand, tu } = useStand(), { ich, schalter, einladung, merkeEinladung, verbinde, setzeIch, netz } = useKonto();
  const { schonda, passwort: reset } = useLocalSearchParams<{ schonda?: string; passwort?: string }>();
  const [schritt, setSchritt] = useState<Schritt>(reset ? 'vergessen' : 'start'), [weg, setWeg] = useState<'neu' | 'da'>(schonda || stand.hatteKonto || netz === 'neu_anmelden' ? 'da' : 'neu'), { laeuft, fehler, los, setFehler } = useAktion();
  const [mail, setMail] = useState(''), [passwort, setPasswort] = useState(''), [code, setCode] = useState(''), [neuerCode, setNeuerCode] = useState(false), [tippt, setTippt] = useState(false), [offen, setOffen] = useState(false);
  const [name, setName] = useState(''), [nameFehler, setNameFehler] = useState<string>();
  const [avatar, setAvatar] = useState<AvatarBau>({ farbe: 'gelb', gesicht: 'froh', hut: 'ohne', grund: 'blau' });
  const [oeffentlich, setOeffentlich] = useState(false), [aktivitaet, setAktivitaet] = useState(false), [alt, setAlt] = useState(false), [regeln, setRegeln] = useState(false);

  const { height } = useWindowDimensions();
  // Vom eigenen Konto aus: Der Code geht immer an die Adresse, mit der man angemeldet ist.
  useEffect(() => { if (reset) server.meineMail().then(setMail).catch(() => {}); }, [reset]);
  // Ein Konto geht auch schon vor der ersten Lektion. Dann gibt es noch keine Stadt zu sichern.
  const leer = !Object.values(stand.stufen).some((x) => x > 0), email = mail.trim().toLowerCase();
  const zurStadt = () => { if (!stand.begruesst) tu({ t: 'begruesst' }); router.dismissTo('/stadt'); };
  const gehe = (s: Schritt) => { setFehler(undefined); setCode(''); setNeuerCode(false); setSchritt(s); };
  const angemeldet = async (trotzdem = false) => { if (await verbinde(trotzdem)) zurStadt(); else gehe('name'); };
  const registrieren = () => los(async () => { await server.registrieren(email, passwort); gehe('code'); });
  const anmelden = () => los(async () => {
    try { await server.anmelden(email, passwort); } catch (e) {
      // Konto angelegt, aber die Mail nie bestätigt: gleich einen frischen Code schicken.
      if ((e as { art?: string }).art !== 'unbestaetigt') throw e;
      await server.nochmalSchicken(email); gehe('code'); return;
    }
    await angemeldet();
  });
  const vergessen = () => los(async () => { await server.passwortVergessen(email); setPasswort(''); gehe('neu'); });
  const nochmal = () => los(async () => { await (schritt === 'neu' ? server.passwortVergessen(email) : server.nochmalSchicken(email)); setCode(''); setNeuerCode(true); });
  const bestaetigen = (c: string) => los(async () => { await server.bestaetigen(email, c, passwort); await angemeldet(); });
  const neuesPasswort = () => los(async () => { await server.passwortNeu(email, code, passwort); if (reset) raus(); else await angemeldet(); });
  const mit = (f: () => Promise<void>) => los(async () => { await f(); await angemeldet(); });
  const pruefeName = () => los(async () => { const u = await server.namePruefen(name); setNameFehler(NAME[u]); if (u === 'frei') setSchritt('avatar'); });
  const anlegen = () => los(async () => {
    try { setzeIch(await server.anlegen({ name, avatar, oeffentlich, aktivitaet, mindestens_16: alt, regeln: REGELN_STAND })); }
    catch (e) { const art = (e as { art?: string }).art; if (art === 'name_vergeben' || art === 'name_gesperrt' || art === 'name_form') { setSchritt('name'); if (art === 'name_gesperrt') setNameFehler(NAME.gesperrt); } throw e; }
    await verbinde();
    setSchritt('freunde');
  });


  const kopf = FOLGE.indexOf(schritt), apple = Platform.OS === 'ios' && schalter.anmeldung.apple;
  // Auf dem iPhone verlangt Apple neben Google auch eine datensparsame Anmeldung. Deshalb gibt es Google dort nur zusammen mit Apple.
  const google = schalter.anmeldung.google && (Platform.OS !== 'ios' || schalter.anmeldung.apple);
  const raus = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const zurueck = schritt === 'start' ? { art: 'zu' as const, los: raus } : schritt === 'freunde' || schritt === 'name' ? undefined : { art: 'zurueck' as const, los: () => (reset && schritt === 'vergessen' ? raus() : gehe(kopf > 0 ? FOLGE[kopf - 1] : reset ? 'vergessen' : 'start')) };
  const wechsel = fehler?.art === 'anderes_konto' && <Knopf art="leise" text="Trotzdem wechseln" onPress={() => los(() => angemeldet(true))} />;
  const passwortFeld = (titel: string, frisch: boolean, fertig: () => void) => (
    // textContentType bleibt "password": "newPassword" legt ohne eigene Webadresse einen gelben Balken über das Feld.
    <Feld titel={titel} zeichen="schloss" geheim onSichtbar={setOffen} value={passwort} onChangeText={setPasswort} onFocus={() => setTippt(true)} onBlur={() => setTippt(false)} autoCapitalize="none" autoCorrect={false} autoComplete={frisch ? 'new-password' : 'current-password'} textContentType="password" maxLength={72} placeholder={frisch ? `Ab ${PASSWORT_AB} Zeichen` : 'Dein Passwort'} returnKeyType="go" onSubmitEditing={fertig} />
  );
  const mailFeld = <Feld titel="E-Mail" zeichen="mail" value={mail} onChangeText={setMail} placeholder="du@beispiel.de" autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="username" autoCorrect={false} maxLength={200} returnKeyType="next" />;
  const link = (text: string, onPress: () => void) => <Tipp onPress={onPress} disabled={laeuft} style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'center', paddingHorizontal: 12 }}><Text style={[T.fett, { fontSize: 17, color: F.blauText }]}>{text}</Text></Tipp>;
  // Beim Passwort schaut Groschen weg. Außer man zeigt es.
  const mimik = fehler ? 'denkt' : tippt ? (offen ? 'neutral' : 'froh') : 'frech';

  // Schon angemeldet und hier gelandet, zum Beispiel über einen Link
  if (ich && schritt === 'start' && netz !== 'neu_anmelden') return <Buehne grund={FARBE.blau} hoehe={270} szene={<StadtSzene stufen={stand.stufen} mimik="froh" />} zurueck={zurueck}><Titel text="Du bist angemeldet." unter={`@${ich.username}`} /><Knopf art="blau" text="Zur Stadt" onPress={zurStadt} /></Buehne>;

  if (schritt === 'start') {
    const neu = weg === 'neu', bereit = istMail(email) && passwort.length >= (neu ? PASSWORT_AB : 1), los_ = () => { if (bereit && !laeuft) (neu ? registrieren : anmelden)(); };
    return (
      <Buehne key="start" grund={FARBE.blau} hoehe={270} szene={<StadtSzene stufen={stand.stufen} mimik={mimik} />} zurueck={zurueck}>
        <Titel text={!neu ? 'Willkommen zurück.' : leer ? 'Leg dein Konto an.' : 'Sichere deine Stadt.'} unter={!neu ? 'Deine Stadt wartet schon.' : leer ? 'Kostenlos und schnell erledigt.' : 'Häuser und Groschen kommen mit.'} />
        <Umschalter werte={[['neu', 'Neues Konto'], ['da', 'Anmelden']]} wert={weg} onWahl={(w) => { setWeg(w); setFehler(undefined); }} />
        {mailFeld}
        {passwortFeld('Passwort', neu, los_)}
        <Fehler f={fehler} />
        {fehler?.art === 'schon_da' && <Klein text="Zum Anmelden" onPress={() => { setWeg('da'); setFehler(undefined); }} />}
        {wechsel}
        <Knopf art="blau" text={laeuft ? 'Moment …' : neu ? 'Konto anlegen' : 'Anmelden'} disabled={laeuft || !bereit} onPress={los_} />
        {neu ? <Text style={[T.klein, { textAlign: 'center' }]}>Deine E-Mail sieht niemand außer dir.</Text> : link('Passwort vergessen?', () => gehe('vergessen'))}
        {apple && <Knopf text="Mit Apple anmelden" onPress={() => mit(server.mitApple)} />}
        {google && <Knopf art="leise" text="Mit Google anmelden" onPress={() => mit(server.mitGoogle)} />}
      </Buehne>
    );
  }
  if (schritt === 'code') return (
    <Buehne key="code" grund={FARBE.blau} hoehe={236} szene={<BriefSzene mimik={fehler ? 'denkt' : 'froh'} />} zurueck={zurueck}>
      <Titel text="Bestätige deine E-Mail." />
      <Empfaenger text={neuerCode ? 'Ein neuer Code ging an' : 'Dein Code ging an'} email={email} />
      <CodeFeld wert={code} fehler={fehler?.art === 'code_falsch'} onWert={(c) => { setCode(c); if (c.length === 6 && !laeuft) bestaetigen(c); }} />
      <Fehler f={fehler} />{wechsel}
      <Knopf art="blau" text={laeuft ? 'Moment …' : 'Bestätigen'} disabled={laeuft || code.length !== 6} onPress={() => bestaetigen(code)} />
      <Text style={[T.klein, { textAlign: 'center' }]}>Nichts da? Schau auch im Spam nach.</Text>
      {link('Neuen Code schicken', nochmal)}
    </Buehne>
  );
  if (schritt === 'vergessen') return (
    <Buehne key="vergessen" grund={FARBE.koralle} hoehe={236} szene={<BriefSzene mimik="denkt" />} zurueck={zurueck}>
      <Titel text={reset ? 'Passwort zurücksetzen.' : 'Passwort vergessen?'} unter={reset ? undefined : 'Kein Drama. Hol dir einen Code.'} />
      {reset ? <Empfaenger text="Der Code geht an" email={email} /> : mailFeld}<Fehler f={fehler} />
      <Knopf art="blau" text={laeuft ? 'Moment …' : 'Code schicken'} disabled={laeuft || !istMail(email)} onPress={vergessen} />
    </Buehne>
  );
  if (schritt === 'neu') return (
    <Buehne key="neu" grund={FARBE.koralle} hoehe={210} szene={<BriefSzene mimik={fehler ? 'denkt' : 'froh'} />} zurueck={zurueck}>
      <Titel text="Neues Passwort." />
      <Empfaenger text={neuerCode ? 'Ein neuer Code ging an' : 'Code kommt, falls es das Konto gibt:'} email={email} />
      <CodeFeld wert={code} fehler={fehler?.art === 'code_falsch'} onWert={setCode} />
      {passwortFeld('Neues Passwort', true, () => { if (code.length === 6 && passwort.length >= PASSWORT_AB && !laeuft) neuesPasswort(); })}
      <Fehler f={fehler} />{wechsel}
      <Knopf art="blau" text={laeuft ? 'Moment …' : 'Passwort speichern'} disabled={laeuft || code.length !== 6 || passwort.length < PASSWORT_AB} onPress={neuesPasswort} />
      {link('Neuen Code schicken', nochmal)}
    </Buehne>
  );
  if (schritt === 'name') return (
    <Buehne key="name" grund={FARBE.koralle} hoehe={214} schritt={kopf} von={FOLGE.length} szene={<SchildSzene name={name} />} unten={<><Fehler f={fehler} /><Knopf art="blau" text={laeuft ? 'Moment …' : 'Weiter'} disabled={laeuft || name.length < 3} onPress={pruefeName} /></>}>
      <Titel text="Wie heißt du hier?" unter="Der Name bleibt für immer." />
      <Feld titel="Nutzername" zeichen="person" value={name} onChangeText={(x) => { setName(x.toLowerCase().replace(/\s/g, '').slice(0, 20)); setNameFehler(undefined); }} autoCapitalize="none" autoCorrect={false} autoComplete="off" placeholder="lena.baut" fehler={nameFehler} hinweis="So finden dich Freunde. Du kannst ihn später nicht ändern. Nimm lieber nicht deinen vollen Namen." />
    </Buehne>
  );
  if (schritt === 'avatar') return (
    <Buehne key="avatar" grund={FARBE[avatar.grund]} hoehe={250} schritt={kopf} von={FOLGE.length} zurueck={zurueck} szene={<View style={{ marginBottom: 46 }}><Avatar a={avatar} groesse={height < 640 ? 118 : 168} /></View>} unten={<Knopf art="blau" text="Weiter" onPress={() => gehe('sichtbar')} />}>
      <Titel text="Bau dir deine Münze." /><Baukasten a={avatar} onChange={setAvatar} ohneBild /><Text style={[T.neben, { textAlign: 'center' }]}>Ohrhörer, Ketten und coole Caps holst du dir später mit Groschen.</Text>
    </Buehne>
  );
  if (schritt === 'sichtbar') return (
    <Buehne key="sichtbar" grund={FARBE.gruen} hoehe={214} schritt={kopf} von={FOLGE.length} zurueck={zurueck} szene={<TorSzene offen={oeffentlich} />} unten={<><Fehler f={fehler} />{wechsel}<Knopf art="blau" text={laeuft ? 'Moment …' : leer ? 'Fertig' : 'Stadt sichern'} disabled={laeuft || !alt || !regeln} onPress={anlegen} /></>}>
      <Titel text="Wer darf dich besuchen?" />
      <Wahl titel="Privat, ich bestätige Nachbarn" text="Nur wen du annimmst, sieht deine Stadt und deine Abzeichen." an={!oeffentlich} onPress={() => setOeffentlich(false)} />
      <Wahl titel="Öffentlich" text="Alle mit Konto können deine Stadt und deine Abzeichen ansehen." an={oeffentlich} onPress={() => setOeffentlich(true)} />
      <Schalter titel="Neues Gebautes teilen" text="Nachbarn sehen, wenn du etwas gebaut hast" an={aktivitaet} onPress={() => setAktivitaet(!aktivitaet)} />
      <View style={{ gap: 6 }}>
        <Haken an={alt} onPress={() => setAlt(!alt)} label="Ich bin mindestens 16."><Text style={T.fett}>Ich bin mindestens 16.</Text><Text style={T.klein}>Dein Geburtsdatum speichern wir nicht.</Text></Haken>
        <Haken an={regeln} onPress={() => setRegeln(!regeln)} label="Ich stimme den Regeln zu."><Text style={T.fett}>Ich stimme den Regeln zu.</Text></Haken>
        <Tipp role="link" onPress={() => router.push('/regeln' as Href)} style={{ minHeight: 44, justifyContent: 'center', marginLeft: 41 }}><Text style={[T.fett, { fontSize: 16, color: F.blauText }]}>Regeln und Datenschutz</Text></Tipp>
      </View>
    </Buehne>
  );
  return (
    <Buehne key="freunde" grund={FARBE.blau} hoehe={250} szene={<StadtSzene stufen={stand.stufen} mimik="froh" />} unten={<><Knopf art="blau" text="Link teilen" onPress={() => { Share.share({ message: `Besuch meine Stadt in Groschen: ${einladungslink(name)}` }).catch(() => {}); }} />
      {einladung && einladung !== name ? <Knopf art="leise" text={`@${einladung} besuchen`} onPress={() => { const e = einladung; merkeEinladung(null); zurStadt(); besuche(e); }} /> : <Knopf art="leise" text="Zur Stadt" onPress={zurStadt} />}</>}>
      <Titel text={leer ? 'Willkommen in der Stadt.' : 'Deine Stadt ist sicher.'} unter="Hol dir jemanden als Nachbarn dazu." />
      <View style={{ backgroundColor: F.gelb, borderRadius: 16, padding: 20, gap: 10, alignItems: 'center' }}><Qr text={einladungslink(name)} groesse={156} label={`QR-Code zu deiner Stadt, ${name}`} /><Text style={[T.titel, { color: F.schwarz }]}>@{name}</Text></View>
    </Buehne>
  );
}
