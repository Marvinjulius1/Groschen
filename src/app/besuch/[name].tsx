import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Himmel } from '@/city/Himmel';
import { Stadt, type Auswahl } from '@/city/Stadt';
import { useNacht } from '@/city/useNacht';
import { HIMMEL, WELT } from '@/city/zeichnen';
import { gebaeude } from '@/content';
import { server } from '@/konto/dienst';
import { Schenken } from '@/konto/Geschenke';
import { useKonto } from '@/konto/Konto';
import { useAktion, useLaden } from '@/konto/laden';
import { Abzeichenwand, Zahlen } from '@/konto/ProfilTeile';
import { Fehler, Laden, Wahl, Zustand } from '@/konto/Teile';
import type { Meldegrund, Profil } from '@/konto/typen';
import { GRUND } from '@/konto/worte';
import { stufeVon } from '@/state/bahnhof';
import { START } from '@/state/regeln';
import { useStand } from '@/state/stand';
import { Avatar } from '@/ui/Avatar';
import { Knopf, RundKnopf, Zeichen } from '@/ui/Bausteine';
import { zurueck } from '@/ui/Seite';
import { Skyline } from '@/ui/Skyline';
import { useThema } from '@/ui/Thema';
import { BREITE, F, T, stil } from '@/ui/theme';

/** Zu Besuch in einer anderen Stadt: ansehen ja, verändern nein. */
export default function Besuch() {
  useThema();
  const { stand } = useStand(), { merkeEinladung } = useKonto(), r = useSafeAreaInsets();
  const name = String(useLocalSearchParams<{ name: string }>().name ?? '').replace(/^@/, '').toLowerCase(), gueltig = /^[a-z0-9_.]{3,20}$/.test(name);
  useEffect(() => { if (!stand.konto && gueltig) merkeEinladung(name); }, [stand.konto, gueltig, name, merkeEinladung]);
  return (
    <View style={{ flex: 1, backgroundColor: F.weiss }}>
      {stand.konto && gueltig ? <Drin key={name} name={name} /> : (
        <View style={[st.breit, { flex: 1, justifyContent: 'center' }]}>
          {!gueltig ? <Zustand mimik="denkt" titel="Diese Stadt gibt es nicht." knopf="Zurück" onPress={zurueck} />
            : <><Zustand mimik="froh" titel={`@${name} lädt dich ein.`} text="Mit einem kostenlosen Konto könnt ihr euch besuchen. Die Einladung heben wir für dich auf." knopf="Konto anlegen" onPress={() => router.push('/konto')} />
              {!Object.keys(stand.stufen).length && <Knopf art="leise" text="Erst mal spielen" onPress={() => router.replace('/')} />}</>}
        </View>
      )}
      <View style={{ position: 'absolute', top: Math.max(r.top, 14), left: 14 }}><RundKnopf name="zu" label="Schließen" onPress={zurueck} /></View>
    </View>
  );
}
function Drin({ name }: { name: string }) {
  useThema();
  const { daten: p, fehler, laedt, neu } = useLaden(() => server.profil(name), name), { width, height } = useWindowDimensions(), r = useSafeAreaInsets();
  const [wahl, setWahl] = useState<Auswahl>({ viertel: 'keins' }), [menue, setMenue] = useState(false), [dach, setDach] = useState<number>(), a = useAktion(), nacht = useNacht(), y = useSharedValue(0);
  const m = Math.min(width, 620) / WELT.b, kopf = r.top + 108, himmelHoch = kopf + 52;
  // Der Himmel bleibt oben stehen, bis das Profil ihn beim Scrollen hinausschiebt.
  const karteHoch = p?.stufen ? kopf - 34 + (WELT.h - 56 + (p.bahnhof?.geschenke?.length ? 70 : 0)) * m : himmelHoch + 50, blattOben = karteHoch - 40;
  const beimScrollen = useAnimatedScrollHandler((e) => { y.set(e.contentOffset.y); });
  const geschoben = useAnimatedStyle(() => ({ transform: [{ translateY: Math.min(0, blattOben - himmelHoch - y.get()) }] }));
  // Alles am Himmel ist weg, bevor es Uhrzeit und Akku erreicht. Der leere Himmel schiebt sich dann allein hinaus.
  const bewegt = blattOben - himmelHoch, ab = Math.max(0, bewegt - 36), bis = bewegt + 10;
  const blass = useAnimatedStyle(() => { const o = Math.max(0, Math.min(1, 1 - (y.get() - ab) / (bis - ab))); return { opacity: o, transform: [{ translateY: o > 0 ? 0 : -500 }] }; });
  // Kommt das Profil oben an, liegt es unter einer ruhigen Leiste mit Uhrzeit und Schließen-Knopf.
  const leiste = Math.max(r.top, 14) + 52, KOPFZEILE = 124, anschlag = blattOben - leiste;
  const grund = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, (y.get() - anschlag + 30) / 30)) }));
  const kurz = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, (y.get() - anschlag - 80) / 24)) }));
  // Ganz unten soll das Profilbild nie halb unter der Leiste stehen bleiben. Dann geht es lieber ein kleines Stück weiter.
  const [inhalt, setInhalt] = useState(0), rest = inhalt + r.bottom + 30 - (height - leiste), luft = rest > 0 && rest < KOPFZEILE ? KOPFZEILE - rest : 0;
  if (!p) return <View style={[st.breit, { flex: 1, justifyContent: 'center' }]}>{!laedt && !fehler ? <Zustand mimik="denkt" titel="Hier wohnt niemand." text="Vielleicht hat sich der Name geändert. Oder das Konto gibt es nicht mehr." knopf="Zurück" onPress={zurueck} /> : <Laden fehler={fehler} neu={neu} was="Der Zug rollt los." />}</View>;
  const himmel = HIMMEL[nacht ? 'nacht' : 'tag'];
  const wer = `@${p.username}`, breite = Math.min(width, 620), haus = gebaeude(wahl.gebaeude);
  const tu = (f: () => Promise<unknown>) => a.los(async () => { await f(); await neu(); });
  return (<>
    <Stack.Screen options={{ statusBarStyle: nacht ? 'light' : 'dark' }} />
    <Animated.ScrollView onScroll={beimScrollen} scrollEventThrottle={16} bounces={false} overScrollMode="never" contentContainerStyle={{ alignItems: 'center', paddingBottom: r.bottom + 30 + luft }}>
      {p.stufen ? <View style={{ width: '100%', backgroundColor: himmel.wiese, alignItems: 'center', overflow: 'hidden', paddingTop: kopf - 34, height: karteHoch }}><View style={{ marginTop: -26 * m }}><Stadt stand={{ ...START, stufen: p.stufen, deko: p.deko ?? [], bahnhof: p.bahnhof?.teile ?? [] }} geschenke={p.bahnhof?.geschenke} breite={breite} auswahl={wahl} onWahl={setWahl} zuBesuch /></View></View>
        : <View style={{ height: karteHoch, width: '100%', backgroundColor: himmel.wiese }} />}
      <View onLayout={(e) => setInhalt(Math.round(e.nativeEvent.layout.height))} style={[st.breit, st.blatt]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Avatar a={p.avatar} groesse={92} />
          <View style={{ flex: 1, gap: 2 }}><Text accessibilityRole="header" numberOfLines={2} style={T.titel}>{wer}</Text><Zahlen follower={p.follower} /></View>
        </View>
        {haus && <View style={st.haus}><Text style={T.fett}>{haus.name}</Text><Text style={T.neben}>{(p.stufen?.[haus.id] ?? 0) > 0 ? `Verstanden: ${haus.thema}` : 'Steht hier noch nicht.'}</Text></View>}
        <Fehler f={a.fehler} />
        {!p.ich && p.beziehung === 'bestaetigt' && p.bahnhof && <Schenken wer={wer} da={p.mein_geschenk ?? null} laeuft={a.laeuft} onWahl={(was) => tu(() => server.schenken(p.id, was))} />}
        {!p.bahnhof && !!p.mein_geschenk && <Knopf art="leise" text="Dein Geschenk zurücknehmen" disabled={a.laeuft} onPress={() => tu(() => server.schenken(p.id, null))} />}
        {!p.ich && p.beziehung === 'bestaetigt' && p.folgt_mir === 'bestaetigt' && <Knopf art="blau" text={a.laeuft ? 'Moment …' : 'Quiz zu zweit'} disabled={a.laeuft} onPress={() => a.los(async () => { const q = await server.quizStarten(p.id); router.push({ pathname: '/quiz/[id]', params: { id: q.id } }); })} />}
        {p.ich ? <Knopf text="Das bist du. Zum Profil" onPress={() => router.dismissTo('/profil')} />
          : p.beziehung === 'keine' ? <Knopf text={a.laeuft ? 'Moment …' : p.privat ? 'Als Nachbar anfragen' : 'Als Nachbar hinzufügen'} disabled={a.laeuft} onPress={() => tu(() => server.folgen(p.id))} />
          : p.beziehung === 'angefragt' ? <Knopf art="leise" text="Anfrage zurückziehen" disabled={a.laeuft} onPress={() => tu(() => server.entfolgen(p.id))} /> : null}
        {p.folgt_mir === 'angefragt' && <View style={[st.haus, { gap: 10 }]}><Text style={T.fett}>{wer} möchte dich besuchen.</Text><Knopf text="Annehmen" onPress={() => tu(() => server.antworten(p.id, true))} /><Knopf art="leise" text="Ablehnen" onPress={() => tu(() => server.antworten(p.id, false))} /></View>}
        {p.privat && p.beziehung !== 'bestaetigt' && !p.ich && <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><Zeichen name="schloss" /><Text style={[T.neben, { flex: 1 }]}>{p.beziehung === 'angefragt' ? 'Deine Anfrage ist unterwegs. Nach der Bestätigung siehst du die Stadt.' : 'Dieses Profil ist privat. Die Stadt siehst du nach der Bestätigung.'}</Text></View>}
        {p.stufen && <View style={{ marginHorizontal: -22, alignItems: 'center', overflow: 'hidden' }}><Skyline figur={p.avatar} stufen={p.stufen} deko={p.deko ?? []} wahl={dach} onWahl={setDach} onOeffnen={() => {}} /></View>}
        {!p.stufen && (p.beziehung === 'bestaetigt' || !p.privat) && <Text style={T.neben}>Die Stadt ist gerade nicht freigegeben.</Text>}
        {p.erfolge && <View style={{ gap: 12 }}><Text accessibilityRole="header" style={T.titel}>Abzeichen</Text><Abzeichenwand ids={p.erfolge} oben={p.angeheftet ?? []} /></View>}
        {p.beziehung === 'bestaetigt' && <Knopf art="leise" text="Aus der Nachbarschaft entfernen" disabled={a.laeuft} onPress={() => tu(() => server.entfolgen(p.id))} />}
        {!p.ich && (menue ? <Sicherheit p={p} wer={wer} tu={tu} /> : <Knopf art="leise" text="Blockieren oder melden" onPress={() => setMenue(true)} />)}
      </View>
    </Animated.ScrollView>
    <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, height: himmelHoch }, geschoben]}>
      <Himmel deko={p.deko ?? []} hoehe={himmelHoch} oben={r.top} nacht={nacht} blass={blass} />
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: r.top + 14, left: 72, right: 22 }, blass]}>
        <Text accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={1.2} style={[T.gross, { fontSize: 26, lineHeight: 34, color: himmel.schrift }]}>Zu Besuch</Text>
        <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[T.neben, { color: himmel.neben }]}>bei {wer}{p.bahnhof && width >= 360 ? `, ${stufeVon(p.bahnhof.stufe).name}` : ''}</Text>
      </Animated.View>
    </Animated.View>
    <Animated.View pointerEvents="none" aria-hidden style={[{ position: 'absolute', top: 0, left: 0, right: 0, height: leiste, backgroundColor: himmel.oben }, grund]}>
      <Animated.View style={[{ position: 'absolute', top: Math.max(r.top, 14), left: 72, right: 72, height: 44, justifyContent: 'center' }, kurz]}><Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[T.fett, { textAlign: 'center', color: himmel.schrift }]}>{wer}</Text></Animated.View>
    </Animated.View>
  </>);
}
function Sicherheit({ p, wer, tu }: { p: Profil; wer: string; tu: (f: () => Promise<unknown>) => Promise<boolean> }) {
  useThema();
  const [teil, setTeil] = useState<'menue' | 'melden' | 'gemeldet'>('menue'), [grund, setGrund] = useState<Meldegrund>();
  if (teil === 'gemeldet') return <View style={[st.haus, { gap: 10 }]}><Text style={T.fett}>Danke für den Hinweis.</Text><Text style={T.neben}>Wir schauen es uns an. {wer} erfährt nicht, wer gemeldet hat.</Text><Knopf text={`${wer} auch blockieren`} onPress={async () => { if (await tu(() => server.blockieren(p.id))) zurueck(); }} /></View>;
  if (teil === 'melden') return (
    <View style={{ gap: 10 }} accessibilityRole="radiogroup">
      <Text style={T.titel}>Was ist los?</Text>
      {(Object.keys(GRUND) as Meldegrund[]).map((g) => <Wahl key={g} titel={GRUND[g]} an={grund === g} onPress={() => setGrund(g)} />)}
      <Knopf text="Melden" disabled={!grund} onPress={async () => { if (grund && await tu(() => server.melden(p.id, grund))) setTeil('gemeldet'); }} />
      <Knopf art="leise" text="Abbrechen" onPress={() => setTeil('menue')} />
    </View>
  );
  return (
    <View style={{ gap: 10 }}>
      <Text style={T.neben}>Blockieren wirkt sofort: Ihr seht euch gegenseitig nicht mehr. {wer} bekommt keine Nachricht darüber.</Text>
      <Knopf text={`${wer} blockieren`} onPress={async () => { if (await tu(() => server.blockieren(p.id))) zurueck(); }} />
      <Knopf art="leise" text="Profil melden" onPress={() => setTeil('melden')} />
      {p.folgt_mir === 'bestaetigt' && <Knopf art="leise" text="Darf mich nicht mehr besuchen" onPress={() => tu(() => server.followerEntfernen(p.id))} />}
    </View>
  );
}
const st = stil((F) => ({
  breit: { width: '100%', maxWidth: BREITE, alignSelf: 'center', paddingHorizontal: 22 },
  blatt: { backgroundColor: F.weiss, borderTopLeftRadius: 24, borderTopRightRadius: 24, marginTop: -40, paddingTop: 24, gap: 20 },
  haus: { backgroundColor: F.feld, borderRadius: 16, padding: 18, gap: 3 },
}));
