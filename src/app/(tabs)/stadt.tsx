import { kommtDazu } from '@/city/ausbau';
import { istPracht, stufenbilder } from '@/city/haus';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Himmel } from '@/city/Himmel';
import { MARKTPLATZ, Stadt, type Auswahl } from '@/city/Stadt';
import { useNacht } from '@/city/useNacht';
import { Zeichnung } from '@/city/Bild';
import { HIMMEL, MARKT, mitte, ortVon, reihenmitte, WELT } from '@/city/zeichnen';
import { KONTEN_AN } from '@/config/konto';
import { MARKE, PRO_OFFEN } from '@/config/marke';
import { PREIS_PLATZ } from '@/config/spiel';
import { EREIGNISSE, gebaeude, lektion, SPIELBAR, VIERTEL } from '@/content';
import { naechstesHaus, weiterBei as naechstes } from '@/state/ziel';
import type { Gebaeude, Lektion } from '@/content/typen';
import { useKonto } from '@/konto/Konto';
import { ladeEin } from '@/konto/pflicht';
import { frageId, istOffen, nachfragen, offeneSzenen, SZENEN } from '@/lesson/nachbarn';
import { useGefuehl, useRuhig } from '@/lib/gefuehl';
import { tausend } from '@/lib/zahl';
import { bahnhofStufe, kannAusbauen, stufeVon } from '@/state/bahnhof';
import { flammeAm } from '@/state/flamme';
import { FERTIG, heute, lohnMix, tagVoll, viertelFertig } from '@/state/regeln';
import { useStand, type Modus } from '@/state/stand';
import { ErsterTag } from '@/ui/ErsterTag';
import { EreignisBlatt } from '@/ui/EreignisBlatt';
import { Flamme } from '@/ui/Flamme';
import { Hinweis } from '@/ui/Hinweis';
import { NachbarBlatt } from '@/ui/NachbarBlatt';
import { NachfrageBlatt } from '@/ui/NachfrageBlatt';
import { Knopf, MiniMuenze, RundKnopf, Tipp } from '@/ui/Bausteine';
import { useThema } from '@/ui/Thema';
import { BREITE, F, T, stil } from '@/ui/theme';

const lerne = (id: string, modus: Modus) => router.push({ pathname: '/lektion/[id]', params: { id, modus } });

export default function StadtSeite() {
  useThema();
  const { stand, tu } = useStand(), { ich, muss, netz, schalter } = useKonto(), g = useGefuehl(), ruhig = useRuhig(), r = useSafeAreaInsets();
  const { width, height: fenster } = useWindowDimensions(), [height, setHoehe] = useState(fenster - 90); // Ohne die Leiste unten.
  const p = useLocalSearchParams<{ neu?: string; alt?: string; viertel?: string; haus?: string; ereignis?: string; nachbar?: string }>();
  const neu = useMemo(() => (p.neu ? { id: p.neu, alt: Number(p.alt ?? 0) } : undefined), [p.neu, p.alt]);
  const [gewaehlt, setWahl] = useState<Auswahl | undefined>(p.viertel ? { viertel: p.viertel, gebaeude: p.haus } : undefined);
  // Andere Seiten können ein Viertel oder Gebäude öffnen.
  const [vonAussen, setVonAussen] = useState(`${p.viertel}/${p.haus}`);
  if (vonAussen !== `${p.viertel}/${p.haus}`) { setVonAussen(`${p.viertel}/${p.haus}`); if (p.viertel) setWahl({ viertel: p.viertel, gebaeude: p.haus }); }
  // Stadtereignis: Groschen läuft von Gebäude zu Gebäude. Die Karte fährt mit, als hätte man das Gebäude angetippt.
  const [schritt, setSchritt] = useState(-1), lauf = muss || neu ? undefined : EREIGNISSE.find((e) => e.id === p.ereignis), station = lauf?.stationen[schritt];
  // Ein anderes Ereignis beginnt immer vorn.
  const [ereignis, setEreignis] = useState(p.ereignis);
  if (ereignis !== p.ereignis) { setEreignis(p.ereignis); setSchritt(-1); }
  // Jemand aus der Stadt erzählt. Das Kapitel bleibt offen, bis man es schließt.
  const szene = muss || neu || lauf ? undefined : SZENEN.find((x) => x.id === p.nachbar && (istOffen(stand, x) || x.id in stand.ereignisse));
  const nachfrage = muss || neu || lauf || szene ? undefined : nachfragen(stand).find((x) => frageId(x.haus) === p.nachbar);
  const besuche = (id?: string) => { setWahl(undefined); setFrisch(undefined); router.setParams({ nachbar: id, viertel: undefined, haus: undefined }); };
  const starte = (id?: string) => { setSchritt(-1); setWahl(undefined); setFrisch(undefined); router.setParams({ ereignis: id, viertel: undefined, haus: undefined }); };
  const wahl: Auswahl | undefined = neu ? undefined : lauf ? (station && { viertel: gebaeude(station.haus)!.viertel.id, gebaeude: station.haus }) : szene ? { viertel: gebaeude(szene.kapitel.haus)!.viertel.id, gebaeude: szene.kapitel.haus } : nachfrage ? { viertel: gebaeude(nachfrage.haus)!.viertel.id, gebaeude: nachfrage.haus } : gewaehlt;
  const [frisch, setFrisch] = useState<string>();
  // Die Anleitung läuft nur, solange nichts anderes offen ist. Überspringen geht jederzeit.
  const erste = naechstes(stand), fuehrt = stand.anleitung < 2 && !muss && netz !== 'neu_anmelden' && !neu && !lauf && !szene && !wahl && !frisch;
  const weiterGehts = !(stand.stufen[erste.id] > 0) && !tagVoll(stand, erste.lektion ?? '', schalter.neue_am_tag);
  const zeigt = station ? { haus: station.haus, pfeil: station.pfeil } : fuehrt && stand.anleitung === 1 ? { haus: erste.id, pfeil: undefined } : undefined;
  const [blatt, setBlatt] = useState(200);
  const rolle = useRef<ComponentRef<typeof ScrollView>>(null);
  const breite = Math.min(width, 900), m = breite / WELT.b;

  const nacht = useNacht(), himmel = HIMMEL[nacht ? 'nacht' : 'tag'];
  const kopf = r.top + 108;
  // Vorne liegt der Anfang: Die Karte startet so, dass die ersten Viertel über dem Blatt stehen.
  const zeige = useCallback((weltY: number, sanft: boolean) => {
    const frei = height - blatt - kopf;
    const y = weltY * m - 34 - frei * 0.66;
    rolle.current?.scrollTo({ y: Math.max(0, y), animated: sanft && !ruhig });
  }, [m, kopf, height, blatt, ruhig]);

  const start = useRef(false);
  // Noch mal auf "Start" tippen: Alles zu, und die Karte zeigt, wo es weitergeht.
  const navigation = useNavigation();
  useEffect(() => navigation.addListener('tabPress' as never, () => { if (!navigation.isFocused()) return; setWahl(undefined); setFrisch(undefined); setSchritt(-1); router.setParams({ ereignis: undefined, nachbar: undefined, viertel: undefined, haus: undefined }); }), [navigation]);
  useEffect(() => { if (neu) g.bau(); }, [neu]); // eslint-disable-line react-hooks/exhaustive-deps
  // Das gewählte oder gerade gebaute Gebäude soll nie hinter dem Blatt liegen.
  const ziel = neu?.id ?? wahl?.gebaeude, vWahl = wahl?.viertel;
  useEffect(() => {
    const k = VIERTEL.findIndex((v) => (ziel ? v.gebaeude.some((x) => x.id === ziel) : v.id === vWahl));
    if (vWahl === MARKTPLATZ) return zeige(reihenmitte(MARKT)[1] + 40, true);
    if (k < 0) return;
    const x = VIERTEL[k].gebaeude.find((y) => y.id === ziel);
    zeige(x ? ortVon(k, x).fuss + 14 : mitte(k)[1] + 30, true);
  }, [ziel, vWahl, zeige]);
  // Nach dem Anmelden liegt ein anderes Blatt unten, dann rückt das aktuelle Viertel wieder ins Bild.
  const kNaechstes = VIERTEL.indexOf(naechstes(stand).viertel), mitKonto = !!stand.konto;
  useEffect(() => { if (!mitKonto || ziel || vWahl) return; const t = setTimeout(() => zeige(mitte(kNaechstes)[1] + 30, true), 80); return () => clearTimeout(t); }, [mitKonto, ziel, vWahl, kNaechstes, zeige]);
  const gebaut = useCallback(() => {
    if (!neu) return;
    const v = gebaeude(neu.id)?.viertel.id;
    if (v) setWahl({ viertel: v, gebaeude: neu.id });
    setFrisch(neu.id);
    router.setParams({ neu: undefined, alt: undefined, viertel: undefined, haus: undefined });
  }, [neu, setFrisch, setWahl]);

  const flamme = flammeAm(stand.flamme, heute());
  const aktuell = VIERTEL.find((v) => v.id === wahl?.viertel) ?? naechstes(stand).viertel, markt = wahl?.viertel === MARKTPLATZ, kopfzeile = markt ? 'Marktplatz' : aktuell.name;
  const steht = aktuell.gebaeude.filter((x) => (stand.stufen[x.id] ?? 0) > 0).length;
  const unter = markt ? 'Mitten in deiner Stadt' : steht === aktuell.gebaeude.length ? 'Alle gebaut' : `${steht} von ${aktuell.gebaeude.length}${width < 360 ? '' : ' gebaut'}`;

  return (
    <View onLayout={(e) => setHoehe(e.nativeEvent.layout.height)} style={{ flex: 1, backgroundColor: himmel.wiese }}>
      <ScrollView ref={rolle} bounces={false} overScrollMode="never" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: kopf - 34, paddingBottom: Math.max(0, blatt - 30), alignItems: 'center' }}
        onLayout={() => { if (!start.current) { start.current = true; zeige(mitte(VIERTEL.indexOf(aktuell))[1] + 30, false); } }}>
        <View style={{ width: breite, height: WELT.h * m, overflow: 'visible' }}>
          <Stadt stand={stand} geschenke={ich?.geschenke} breite={breite} auswahl={wahl} zeiger={zeigt} onWahl={(a) => { if (lauf) return; g.tipp(); setFrisch(undefined); router.setParams({ nachbar: undefined, viertel: undefined, haus: undefined }); setWahl(a); }} onNachbar={lauf || muss ? undefined : (id) => { g.tipp(); besuche(id); }} neu={neu} onGebaut={gebaut} onBahnhof={() => router.push('/bahnhof')} anfragen={(ich?.anfragen ?? 0) + (ich?.quiz ?? 0)} />
        </View>
      </ScrollView>

      <Himmel deko={stand.deko} hoehe={kopf + 52} oben={r.top} nacht={nacht} />
      <View style={{ position: 'absolute', top: r.top + 14, left: 0, right: 0, alignItems: 'center' }} pointerEvents="box-none">
        <View style={st.kopf} pointerEvents="box-none">
          <View style={{ flex: 1 }}><Text accessibilityRole="header" maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit style={[T.gross, { fontSize: width < 360 ? 20 : kopfzeile.length > 13 ? 23 : 26, lineHeight: 34, color: himmel.schrift }]}>{kopfzeile}</Text><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[T.neben, { color: himmel.neben, flexShrink: 1 }]}>{unter}</Text>
            {flamme.reihe > 0 && <Tipp onPress={() => router.push('/flamme')} hitSlop={10} label={`Deine Flamme: ${flamme.reihe} ${flamme.reihe === 1 ? 'Lerntag' : 'Lerntage'}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 3, minHeight: 30 }}><Flamme reihe={flamme.reihe} groesse={26} gesicht={false} /><Text maxFontSizeMultiplier={1.2} style={[T.fett, { color: himmel.schrift }]}>{flamme.reihe}</Text></Tipp>}</View></View>
          <Tipp onPress={() => router.navigate('/shop')} label={`${stand.groschen} ${MARKE.waehrung}. Zum Shop`} style={st.kasse}><MiniMuenze /><Text maxFontSizeMultiplier={1.2} style={T.fett}>{tausend(stand.groschen)}</Text></Tipp>
        </View>
      </View>

      <View style={st.unten} pointerEvents="box-none">
        <View onLayout={(e) => setBlatt(e.nativeEvent.layout.height)} style={st.blatt}>
          {/* Lange Blätter lassen sich schieben, damit die Stadt immer zu sehen bleibt. */}
          <ScrollView key={`${wahl?.gebaeude}${szene?.id}${!!nachfrage}`} showsVerticalScrollIndicator={false} alwaysBounceVertical={false} style={{ flexGrow: 0, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: wahl?.gebaeude && !frisch && !szene && !lauf ? height * 0.62 : height - r.top - 70 }} contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 22, paddingBottom: 18 }}>
          <Animated.View key={lauf ? `${lauf.id}${Math.min(schritt, lauf.stationen.length)}` : szene ? szene.id : nachfrage ? `n${nachfrage.haus}` : fuehrt ? `a${stand.anleitung}` : `${wahl?.viertel}${wahl?.gebaeude}${frisch}`} entering={ruhig ? undefined : FadeInDown.duration(220)}>
            {neu ? <Baustelle name={gebaeude(neu.id)?.name ?? ''} /> : lauf ? <EreignisBlatt e={lauf} i={schritt} onWeiter={() => setSchritt(schritt + 1)} onZu={() => starte()} /> : szene ? <NachbarBlatt x={szene} onZu={() => besuche()} /> : nachfrage ? <NachfrageBlatt haus={nachfrage.haus} wer={nachfrage.wer} onZu={() => besuche()} onLos={() => { const { haus } = nachfrage; besuche(); router.push({ pathname: '/lektion/[id]', params: { id: 'auffrischen', haus } }); }} /> : fuehrt ? <Fuehrung i={stand.anleitung} haus={erste.name} onWeiter={() => tu({ t: 'anleitung', schritt: weiterGehts ? stand.anleitung + 1 : FERTIG })} /> : <Blatt wahl={wahl} frisch={frisch} onZu={() => { setWahl(undefined); router.setParams({ viertel: undefined, haus: undefined }); }} />}
          </Animated.View>
          </ScrollView>
        </View>
      </View>
    </View>
  );
}
const Baustelle = ({ name }: { name: string }) => { useThema(); return <View style={{ minHeight: 120, justifyContent: 'center' }}><Text style={T.titel}>Hier wird gebaut.</Text><Text style={T.neben}>{name}</Text></View>; };

/** Die ersten zwei Schritte der Anleitung. Danach zeigt ein Hinweis auf „Starten“, und in der Lektion geht es weiter. */
function Fuehrung({ i, haus, onWeiter }: { i: number; haus: string; onWeiter: () => void }) {
  useThema();
  const { tu } = useStand();
  return (
    <Rahmen titel={i === 0 ? 'Das ist deine Stadt.' : 'Hier wird als Nächstes gebaut.'}>
      <Text style={T.text}>{i === 0 ? 'Sie wächst mit dem, was du verstehst. Eine Lektion, ein Haus.' : `Schaffst du die Lektion, steht dort: ${haus}.`}</Text>
      <Knopf text="Weiter" onPress={onWeiter} />
      <Knopf art="leise" text="Anleitung überspringen" onPress={() => tu({ t: 'anleitung', schritt: FERTIG })} />
    </Rahmen>
  );
}
const NACH: Record<number, { knopf: string; modus: Modus }> = {
  0: { knopf: 'Starten', modus: 'lektion' }, 1: { knopf: 'Wiederholen und aufstocken', modus: 'wiederholung' },
  2: { knopf: 'Profi-Aufgabe und aufstocken', modus: 'profi' }, 3: { knopf: 'Noch mal üben', modus: 'wiederholung' },
};
function Blatt({ wahl, frisch, onZu }: { wahl?: Auswahl; frisch?: string; onZu: () => void }) {
  useThema();
  const { stand } = useStand(), { stufen } = stand, { muss, netz, schalter } = useKonto(), [spaeter, setSpaeter] = useState(false);
  if (KONTEN_AN && (muss || (frisch && !spaeter && ladeEin(stand, frisch)))) return (
    <Rahmen titel={frisch ? `${gebaeude(frisch)?.name} steht.` : Object.keys(stufen).length ? 'Deine Stadt wartet.' : 'Schön, dass du da bist.'}>
      <Text style={T.text}>Sichere deine Stadt und finde deine Freunde.</Text>
      <Text style={[T.neben, { marginTop: -6 }]}>{muss ? 'Ab jetzt geht es mit einem kostenlosen Konto weiter. Dauert etwa eine Minute.' : 'Ein kostenloses Konto dauert etwa eine Minute.'}</Text>
      <Knopf text="Konto anlegen oder anmelden" onPress={() => router.push('/konto')} />
      {!muss && <Knopf art="leise" text="Später" onPress={() => setSpaeter(true)} />}
    </Rahmen>
  );
  if (netz === 'neu_anmelden' && !wahl && !frisch) return (
    <Rahmen titel="Bitte melde dich neu an."><Text style={T.neben}>Alles, was du lernst, bleibt hier gespeichert und wird danach gesichert.</Text><Knopf text="Neu anmelden" onPress={() => router.push('/konto')} /><Knopf art="leise" text="Erst mal weiterlernen" onPress={() => { const x = naechstesHaus(stand) ?? SPIELBAR[0]; lerne(x.lektion!, stufen[x.id] ? 'wiederholung' : 'lektion'); }} /></Rahmen>
  );
  // Drei Häuser stehen: Der erste Ausbau ist der Höhepunkt des ersten Tages.
  if (!wahl && !frisch && !spaeter && bahnhofStufe(stand.deko) === 1 && kannAusbauen(stand)) return (
    <Rahmen titel="Dein Bahnhof kann wachsen.">
      <Text style={[T.neben, { marginTop: -4 }]}>Drei Häuser stehen und du hast genug Scheine.</Text>
      <Knopf text={`${stufeVon(2).name} bauen`} onPress={() => router.push('/bahnhof-bauen')} />
      <Knopf art="leise" text="Später" onPress={() => setSpaeter(true)} />
    </Rahmen>
  );
  if (wahl?.viertel === MARKTPLATZ) return <Markt onZu={onZu} />;
  const v = VIERTEL.find((x) => x.id === wahl?.viertel);
  if (v && !wahl?.gebaeude) return (
    <Rahmen titel={v.name} onZu={onZu}>
      <Text style={T.neben}>Hier geht es um {v.thema}. Tippe auf ein Gebäude.</Text>
      {v.pro && <ProHinweis />}
    </Rahmen>
  );
  const offen = stand.angefangen;
  const x = gebaeude(wahl?.gebaeude) ?? (offen ? SPIELBAR.find((y) => y.lektion === offen.lektion) : naechstesHaus(stand));
  const l = lektion(x?.lektion);
  if (!x) { // Alles Spielbare steht schon
    const y = [...SPIELBAR].sort((a, b) => stufen[a.id] - stufen[b.id])[0];
    return <Rahmen titel={stufen[y.id] < 3 ? `${y.name} kann noch wachsen.` : 'Deine Stadt ist komplett.'}><Text style={T.neben}>{stufen[y.id] < 3 ? y.thema : lohnMix(stand) ? `Eine Übungsrunde bringt jetzt ${lohnMix(stand)} ${MARKE.waehrung}.` : 'Üben geht immer. Neue Groschen dafür gibt es später wieder.'}</Text>{stufen[y.id] < 3 ? <Knopf text={NACH[stufen[y.id]].knopf} onPress={() => lerne(y.lektion!, NACH[stufen[y.id]].modus)} /> : <Knopf text="Bunt gemischt üben" onPress={() => router.push('/lektion/mix')} />}</Rahmen>;
  }
  const stufe = stufen[x.id] ?? 0;
  if (!l) return <Rahmen titel={x.name} onZu={onZu}><Text style={T.neben}>Hier lernst du: {x.thema}. Die Lektion dazu kommt noch.</Text></Rahmen>;
  if (x.viertel.pro && !PRO_OFFEN) return <Rahmen titel={l.titel} onZu={onZu}><Text style={T.neben}>Hier lernst du: {x.thema}.</Text><ProHinweis /></Rahmen>;
  // Mitten in einer Lektion aufgehört? Dann geht es genau dort weiter.
  if (offen?.lektion === l.id && !frisch) return (
    <Rahmen titel={l.titel} onZu={wahl ? onZu : undefined}>
      <Text style={[T.neben, { marginTop: -4 }]}>Du warst schon mittendrin.</Text>
      {!wahl && <Hinweis text="Tippe hier, dann geht es weiter." />}
      <Knopf text="Hier weitermachen" onPress={() => lerne(l.id, offen.modus)} />
    </Rahmen>
  );
  if (tagVoll(stand, l.id, schalter.neue_am_tag)) return <TagVoll x={x} l={l} grenze={schalter.neue_am_tag} onZu={wahl ? onZu : undefined} />;
  if (stufe === 0) return (
    <Rahmen titel={l.titel} onZu={wahl ? onZu : undefined}>
      <Text style={[T.neben, { marginTop: -4 }]}>{x.name}, {l.minuten} Minuten{x.viertel.pro ? `, ${MARKE.pro}, zum Testen offen` : ''}</Text>
      {!wahl && Object.keys(stufen).length > 0 && <ErsterTag stand={stand} />}
      <Hinweis text="Tippe auf Starten. Aufhören geht jederzeit, dein Platz bleibt gemerkt." />
      <Knopf text="Starten" onPress={() => lerne(l.id, 'lektion')} />
    </Rahmen>
  );
  const bahnhofBereit = frisch && bahnhofStufe(stand.deko) === 1 && kannAusbauen(stand);
  const neuesDeko = frisch && !bahnhofBereit && stufe === 1 && x.viertel.gebaeude.filter((b) => stufen[b.id] > 0).length === 1;
  return (
    <Rahmen titel={frisch ? (stufe > 1 ? `${x.name} ist gewachsen.` : `${x.name} steht.`) : x.name} onZu={onZu} onZettel={frisch ? undefined : () => router.push({ pathname: '/spickzettel', params: { haus: x.id } })}>
      {frisch && <Text style={T.neben}>{stufe === 1 ? 'Das ist jetzt deins. Es bleibt stehen.' : `Neu: ${kommtDazu(x, stufe === 2 ? 2 : 3)}.`}</Text>}
      {!frisch && <Text style={[T.neben, { marginTop: -8 }]}>{x.thema}</Text>}
      <Stufen stufe={stufe} haus={frisch ? undefined : x} />
      {!frisch && stufe < 3 && <Text style={T.klein}>Als Nächstes: {kommtDazu(x, stufe === 1 ? 2 : 3)}.</Text>}
      {neuesDeko && <><Text style={T.text}>Ab jetzt gibt es Deko für {x.viertel.name}.</Text><Knopf art="leise" text="Zum Shop" onPress={() => router.navigate('/shop?bereich=deko')} /></>}
      {frisch && stufe === 3 && istPracht(x.viertel.gebaeude, stufen) && <><Text style={T.text}>{x.viertel.name} ist jetzt ein Prachtviertel.</Text><Knopf art="leise" text="Stadt teilen" onPress={() => router.push('/bild')} /></>}
      {frisch && stufe === 1 && viertelFertig(stufen, x.viertel.id) && <><Text style={T.text}>{x.viertel.name} ist komplett.</Text><Knopf art="leise" text="Stadt teilen" onPress={() => router.push('/bild')} /></>}
      {bahnhofBereit ? <><Text style={T.text}>Und dein Bahnhof kann jetzt wachsen.</Text><Knopf text={`${stufeVon(2).name} bauen`} onPress={() => router.push('/bahnhof-bauen')} /></> : <Knopf text={NACH[stufe].knopf} onPress={() => lerne(l.id, NACH[stufe].modus)} />}
    </Rahmen>
  );
}
/** Heute ist genug gebaut. Kein Zähler, der rückwärts läuft: Wiederholen geht immer, und wer will, nimmt einen Bauplatz mehr. */
function TagVoll({ x, l, grenze, onZu }: { x: Gebaeude; l: Lektion; grenze: number; onZu?: () => void }) {
  useThema();
  const { stand, tu } = useStand(), g = useGefuehl(), fehlt = PREIS_PLATZ - stand.groschen;
  const y = [...SPIELBAR].filter((b) => stand.stufen[b.id] > 0 && stand.stufen[b.id] < 3).sort((a, b) => stand.stufen[a.id] - stand.stufen[b.id])[0];
  return (
    <Rahmen titel={grenze === 1 ? 'Dein Bauplatz für heute steht voll.' : `Heute stehen schon ${grenze} neue Häuser.`} onZu={onZu}>
      <Text style={[T.neben, { marginTop: -4 }]}>Morgen geht es mit „{l.titel}“ weiter. {y ? 'Wiederholen geht immer.' : 'Üben geht immer.'}</Text>
      {y ? <Knopf text={`${y.name} aufstocken`} onPress={() => lerne(y.lektion!, NACH[stand.stufen[y.id]].modus)} /> : <Knopf text="Bunt gemischt üben" onPress={() => router.push('/lektion/mix')} />}
      <Knopf art="leise" disabled={fehlt > 0} text={fehlt > 0 ? `Bauplatz für ${PREIS_PLATZ}, dir fehlen noch ${fehlt}` : `Heute noch bauen, ${PREIS_PLATZ} ${MARKE.waehrung}`} onPress={() => { g.groschen(); tu({ t: 'platz', lektion: l.id }); }} />
    </Rahmen>
  );
}
/** Der Marktplatz: Treffpunkt für alles, was quer durch die Viertel geht. */
function Markt({ onZu }: { onZu: () => void }) {
  useThema();
  const { stand } = useStand(), fragen = offeneSzenen(stand).length + nachfragen(stand).length, staende = VIERTEL.filter((v) => v.gebaeude.some((g) => stand.stufen[g.id] > 0)).length;
  return (
    <Rahmen titel="Marktplatz" onZu={onZu}>
      <Text style={[T.neben, { marginTop: -8 }]}>{staende === VIERTEL.length ? 'Alle Stände sind da. Hier trifft sich die ganze Stadt.' : 'Für jedes Viertel, in dem du baust, kommt ein Stand dazu.'}</Text>
      {staende > 0 && <Knopf text={lohnMix(stand) ? `Bunt gemischt üben, +${lohnMix(stand)}` : 'Bunt gemischt üben'} onPress={() => router.push('/lektion/mix')} />}
      <Knopf art="leise" text={fragen ? `Fragen aus der Stadt, ${fragen} offen` : 'Fragen aus der Stadt'} onPress={() => router.push('/nachbarn')} />
    </Rahmen>
  );
}
function ProHinweis() {
  useThema();
  return PRO_OFFEN ? <Text style={T.neben}>Gehört später zu {MARKE.pro}. Zum Testen ist alles offen.</Text>
    : <><Text style={T.neben}>Dieses Viertel gehört zu {MARKE.pro}.</Text><Knopf art="leise" text={`${MARKE.pro} ansehen`} onPress={() => router.push('/pro')} /></>;
}

function Rahmen({ titel, children, onZu, onZettel }: { /** Öffnet den Spickzettel zu diesem Gebäude. */ onZettel?: () => void; titel: string; children: React.ReactNode; onZu?: () => void }) {
  useThema();
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}><Text accessibilityRole="header" style={[T.titel, { flex: 1, paddingTop: 6 }]}>{titel}</Text>{onZettel && <RundKnopf name="blatt" label="Spickzettel" onPress={onZettel} />}{onZu && <RundKnopf name="zu" label="Schließen" onPress={onZu} />}</View>
      {children}
    </View>
  );
}
/** Lektion, Wiederholung, Profi. Mit haus zeigt es auch, wie das Gebäude jeweils aussieht. */
function Stufen({ stufe, haus }: { stufe: number; haus?: Gebaeude }) {
  useThema();
  const { height } = useWindowDimensions(), bild = haus && height >= 720;
  const plaene = useMemo(() => {
    if (!haus) return null;
    return stufenbilder(haus);
  }, [haus]);
  return (
    <View style={{ flexDirection: 'row', gap: 6 }} accessible accessibilityLabel={`Stufe ${stufe} von 3`}>
      {['Lektion', 'Wiederholung', 'Profi'].map((n, i) => (
        <View key={n} style={{ flex: i === 1 ? 1.3 : 1, gap: 5 }}>{bild && plaene && <View style={{ /* Die mittlere Spalte ist für ihr langes Wort breiter, das Bild soll es nicht sein. */ width: i === 1 ? '77%' : '100%', alignSelf: 'center', height: height >= 800 ? 118 : 92, opacity: i <= stufe ? 1 : 0.4 }}><Zeichnung flaechen={plaene.bilder[i]} box={plaene.box} /></View>}<View style={{ height: 8, borderRadius: 4, backgroundColor: i < stufe ? F.gruen : F.linie }} /><Text maxFontSizeMultiplier={1.15} style={[T.klein, i < stufe && { color: F.tinte }]}>{n}</Text></View>
      ))}
    </View>
  );
}
const st = stil((F) => ({
  kopf: { width: '100%', maxWidth: 620, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  kasse: { height: 44, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 13, borderRadius: 14, backgroundColor: F.feld },
  unten: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  blatt: { width: '100%', maxWidth: BREITE, backgroundColor: F.weiss, borderTopLeftRadius: 24, borderTopRightRadius: 24, boxShadow: '0 -8px 30px rgba(12,60,36,0.12)' },
}));
