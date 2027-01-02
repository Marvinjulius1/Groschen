import { router } from 'expo-router';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { memo, useMemo, useState, type ReactNode } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Zeichnung } from '@/city/Bild';
import { useNacht } from '@/city/useNacht';
import { bahnhofBox, GLEIS, HIMMEL, welt, zeichneBahnhof, zeichneGleis, zeichneSchmuck, zeichneZug } from '@/city/zeichnen';
import { MARKE } from '@/config/marke';
import { SCHEINE } from '@/config/spiel';
import { BAHNHOF_STUFEN, BAHNHOF_TEILE, VIERTEL } from '@/content';
import type { BahnhofTeil } from '@/content/typen';
import { useGefuehl, useRuhig } from '@/lib/gefuehl';
import { tausend } from '@/lib/zahl';
import { aufgestellt, bahnhofBau, bahnhofStufe, fehltNoch, gebaut, kannAusbauen, lerntageIn, naechsteStufe, schein, scheine, stufeVon, viertelMit } from '@/state/bahnhof';
import { heute } from '@/state/regeln';
import { useStand } from '@/state/stand';
import { Knopf, MiniMuenze, MiniSchein, RundKnopf, Tipp, Zeichen } from '@/ui/Bausteine';
import { useOben, zurueck } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { BREITE, F, stil, T } from '@/ui/theme';

const BEREICHE = [{ id: 'stufe', name: 'Ausbau' }, { id: 'platz', name: 'Schmuck' }, { id: 'dach', name: 'Dach' }, { id: 'zug', name: 'Zug' }, { id: 'stil', name: 'Stil' }] as const;
type Bereich = (typeof BEREICHE)[number]['id'];

/** Der eigene Bahnhof: ausbauen mit Scheinen und gelernten Gebäuden, schmücken mit Groschen, Besonderes für Scheine. Oben sieht man immer sofort, wie es aussieht. */
export default function BahnhofBauen() {
  useThema();
  const { stand, tu } = useStand(), g = useGefuehl(), r = useSafeAreaInsets(), oben = useOben(), nacht = useNacht(), { height } = useWindowDimensions();
  const [bereich, setBereich] = useState<Bereich>('stufe'), [wahl, setWahl] = useState<string>(), [frisch, setFrisch] = useState(false), ruhig = useRuhig();
  const stufe = bahnhofStufe(stand.deko), n = naechsteStufe(stand), geld = scheine(stand), teil = BAHNHOF_TEILE.find((t) => t.id === wahl), plan = BAHNHOF_STUFEN.findIndex((s) => s.id === wahl) + 1;
  // Was ausgesucht ist, steht probeweise schon da.
  const zeigStufe = plan || Math.max(stufe, teil?.ab ?? 1), zeigt = teil ? aufgestellt(stand.bahnhof, teil.id) : stand.bahnhof, probe = zeigStufe !== stufe || (!!teil && !stand.deko.includes(teil.id));
  const bau = bahnhofBau(zeigStufe, zeigt), bild = [...zeichneGleis([0, 0]), ...zeichneBahnhof(bau, [0, 0]), ...(bereich === 'zug' ? zeichneZug(bau.zug, welt([0, 0], GLEIS, 1)) : [])];
  const wechsle = (b: Bereich) => { g.tipp(); setBereich(b); setWahl(undefined); setFrisch(false); };
  const farben = bereich !== 'stufe' && bereich !== 'platz', serie = { dach: 'Rotes Dach', zug: 'Blauer Zug', stil: 'Klassisch' }, ware = BAHNHOF_TEILE.filter((t) => t.gruppe === bereich), an = ware.find((t) => stand.bahnhof.includes(t.id));

  const haeuser = gebaut(stand.stufen), geht = kannAusbauen(stand);

  return (
    <View style={{ flex: 1, backgroundColor: F.weiss, alignItems: 'center' }}>
      <View style={[st.kopf, { paddingTop: oben }]}>
        <RundKnopf name="zu" label="Schließen" onPress={zurueck} />
        <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={[T.titel, { flex: 1 }]}>Bahnhof</Text>
        <View accessible accessibilityLabel={`${geld} Scheine`} style={st.kasse}><MiniSchein groesse={17} /><Text maxFontSizeMultiplier={1.2} style={T.fett}>{geld}</Text></View>
        <View accessible accessibilityLabel={`${tausend(stand.groschen)} ${MARKE.waehrung}`} style={st.kasse}><MiniMuenze groesse={18} /><Text maxFontSizeMultiplier={1.2} style={T.fett}>{tausend(stand.groschen)}</Text></View>
      </View>
      <View testID="bahnhofbild" style={[st.bild, { height: Math.min(260, height * 0.29), backgroundColor: HIMMEL[nacht ? 'nacht' : 'tag'].wiese }]}>
        <Animated.View key={`${stufe}${frisch}`} entering={frisch && !ruhig ? ZoomIn.springify().mass(1).damping(9).stiffness(120) : undefined} style={{ flex: 1 }}><Zeichnung flaechen={bild} nacht={nacht} box={bahnhofBox(zeigStufe, true)} /></Animated.View>
        {probe && <View style={st.probe}><Text maxFontSizeMultiplier={1.2} style={T.klein}>Vorschau{plan ? `: ${stufeVon(plan).name}` : ''}</Text></View>}
      </View>
      <View accessibilityRole="tablist" style={st.reiter}>{BEREICHE.map((b) => (
        <Tipp key={b.id} role="tab" state={{ selected: bereich === b.id }} label={b.name} onPress={() => wechsle(b.id)} style={[st.tab, bereich === b.id && { borderColor: F.tinte }]}>
          <Text maxFontSizeMultiplier={1.15} style={[T.fett, { fontSize: 16 }, bereich !== b.id && { color: F.grau }]}>{b.name}</Text>
        </Tipp>
      ))}</View>
      <ScrollView key={bereich} style={{ width: '100%', maxWidth: BREITE }} contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: r.bottom + 28 }}>
        {bereich === 'stufe' && <>
          {[...BAHNHOF_STUFEN.keys()].sort((a, b) => Number(a + 1 < stufe) - Number(b + 1 < stufe) || a - b).map((i) => ({ s: BAHNHOF_STUFEN[i], i })).map(({ s, i }) => <Stufe key={s.id} nr={i + 1} da={i + 1 <= stufe} jetzt={i + 1 === stufe} an={wahl === s.id} dran={i === stufe} onPress={() => { g.tipp(); setFrisch(false); setWahl(wahl === s.id ? undefined : s.id); }} />)}
          <Quellen />
        </>}
        {bereich !== 'stufe' && BAHNHOF_STUFEN.map((s, i) => ({ s, i, da: ware.filter((t) => (i === 0 ? t.ab <= stufe : t.ab === i + 1 && t.ab > stufe)) })).filter((x) => x.da.length || (farben && x.i === 0)).map(({ s, i, da }) => (
          <View key={s.id} style={{ marginTop: 20 }}>
            {i > 0 && <Text accessibilityRole="header" style={[T.neben, { marginBottom: 12 }]}>Ab {s.name}</Text>}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 20 }}>
              {farben && i === 0 && <Kachel name={serie[bereich as keyof typeof serie]} label="gehört dir" unten={an ? 'Deins' : 'An'} da an={!an && !wahl} onPress={() => { g.tipp(); setWahl(undefined); if (an) tu({ t: 'wegstellen', id: an.id }); }}><Muster art={bereich as BahnhofTeil['gruppe']} farbe={{ dach: '#ff5c49', zug: '#0a55f5', stil: '' }[bereich as 'dach']} /></Kachel>}
              {da.map((t) => { const deins = stand.deko.includes(t.id), steht = stand.bahnhof.includes(t.id); return (
                <Kachel key={t.id} name={t.name} zu={t.ab > stufe} da={deins} schein={!!t.scheine} an={wahl === t.id} unten={deins ? (steht ? (farben ? 'An' : 'Steht') : 'Deins') : tausend(t.scheine ?? t.preis)} label={deins ? (steht ? 'steht am Bahnhof' : 'gehört dir') : `${t.scheine ? schein(t.scheine) : `${tausend(t.preis)} ${MARKE.waehrung}`}${t.ab > stufe ? `, ab ${s.name}` : ''}`} onPress={() => { g.tipp(); setWahl(wahl === t.id ? undefined : t.id); }}>
                  {t.farbe ? <Muster art={t.gruppe} farbe={t.farbe} /> : <TeilBild id={t.id} />}
                </Kachel>); })}
            </View>
          </View>
        ))}
      </ScrollView>
      {frisch ? <Animated.View entering={ruhig ? undefined : FadeIn.duration(300)} style={[st.unten, { flexDirection: 'column', alignItems: 'stretch', paddingBottom: Math.max(r.bottom, 12) }]}>
        <View accessibilityLiveRegion="polite"><Text style={T.titel}>Dein {stufeVon(stufe).name} steht.</Text><Text style={T.neben}>{stufeVon(stufe).text}</Text></View>
        <Knopf text="Bahnhof teilen" onPress={() => router.push('/bild?format=bahnhof')} /><Knopf art="leise" text="Weiter schmücken" onPress={() => { setFrisch(false); setBereich('platz'); }} />
      </Animated.View> : (bereich === 'stufe' ? n && (!plan || plan === stufe + 1) : teil) && <View style={[st.unten, { paddingBottom: Math.max(r.bottom, 12) }]}>
        {bereich === 'stufe' && n ? <Kauf titel={n.name} text={geht ? n.text : `Dir fehlen noch ${fehltNoch(stand)}.`} teil={(Math.min(1, geld / n.scheine) + Math.min(1, haeuser / n.gebaeude)) / 2} geht={geht} knopf={geht ? `Ausbauen, ${n.scheine}` : String(n.scheine)} label={`${n.name} für ${schein(n.scheine)} bauen`} zeichen={<MiniSchein groesse={16} />} onPress={() => { g.bau(); tu({ t: 'deko', id: n.id }); setWahl(undefined); setFrisch(true); }} />
          : teil && <TeilKauf t={teil} stufe={stufe} />}
      </View>}
    </View>
  );
}
/** Wofür es Scheine gibt und wie weit man ist. */
function Quellen() {
  useThema();
  const { stand } = useStand(), woche = Math.min(SCHEINE.tage, lerntageIn(stand.lernwochen, heute()));
  const wege = [
    ...(gebaut(stand.stufen) < 3 ? [['Deine ersten 3 Häuser', SCHEINE.start[3], `${gebaut(stand.stufen)} von 3`] as const] : []),
    ['Viertel fertig gebaut', SCHEINE.viertel, `${viertelMit(stand.stufen, 1)} von ${VIERTEL.length}`], ['Viertel komplett auf Stufe 3', SCHEINE.pracht, `${viertelMit(stand.stufen, 3)} von ${VIERTEL.length}`],
    [`${SCHEINE.tage} Lerntage in einer Woche`, SCHEINE.woche, `Diese Woche ${woche} von ${SCHEINE.tage}`], ['Abzeichen', SCHEINE.abzeichen, `${Object.keys(stand.erfolge).length} geholt`],
  ] as const;
  return (
    <View style={{ marginTop: 28 }}>
      <Text accessibilityRole="header" style={T.fett}>So kommst du an Scheine</Text>
      <Text style={[T.klein, { marginTop: 2 }]}>Scheine sind selten. Es gibt sie nur für Großes.</Text>
      {wege.map(([name, n, da], i) => (
        <View key={name} accessible accessibilityLabel={`${name}: ${schein(n)}. ${da}`} style={[st.weg, i > 0 && { borderTopWidth: 1 }]}>
          <View style={{ flex: 1 }}><Text style={T.neben}>{name}</Text><Text style={T.klein}>{da}</Text></View><MiniSchein groesse={15} /><Text style={T.fett}>{n}</Text>
        </View>
      ))}
    </View>
  );
}
function TeilKauf({ t, stufe }: { t: BahnhofTeil; stufe: number }) {
  const { stand, tu } = useStand(), g = useGefuehl(), da = stand.deko.includes(t.id), steht = stand.bahnhof.includes(t.id), zu = t.ab > stufe;
  const preis = t.scheine ?? t.preis, geld = t.scheine ? scheine(stand) : stand.groschen, fehlt = preis - geld;
  if (da) return <Kauf titel={t.name} text={steht ? 'Ist an deinem Bahnhof zu sehen.' : 'Gehört dir.'} geht knopf={steht ? 'Wegräumen' : 'Aufstellen'} label={`${t.name}: ${steht ? 'wegräumen' : 'aufstellen'}`} onPress={() => { g.tipp(); tu({ t: steht ? 'wegstellen' : 'aufstellen', id: t.id }); }} />;
  return <Kauf titel={t.name} text={zu ? `Gibt es ab ${stufeVon(t.ab).name}.` : fehlt > 0 ? `Dir fehlen noch ${t.scheine ? schein(fehlt) : tausend(fehlt)}` : 'Bleibt für immer deins.'} teil={zu ? undefined : geld / preis} geht={!zu && fehlt <= 0} knopf={!zu && fehlt <= 0 ? `Kaufen, ${tausend(preis)}` : tausend(preis)} label={`${t.name} für ${t.scheine ? schein(preis) : `${tausend(preis)} ${MARKE.waehrung}`} kaufen`} zeichen={t.scheine ? <MiniSchein groesse={16} /> : <MiniMuenze groesse={18} />} onPress={() => { g.groschen(); tu({ t: 'deko', id: t.id }); tu({ t: 'aufstellen', id: t.id }); }} />;
}
function Kauf({ titel, text, teil, geht, knopf, label, zeichen, onPress }: { titel: string; text: string; teil?: number; geht: boolean; knopf: string; label: string; zeichen?: ReactNode; onPress: () => void }) {
  useThema();
  return <>
    <View accessibilityLiveRegion="polite" style={{ flex: 1, gap: 2 }}>
      <Text numberOfLines={2} style={T.fett}>{titel}</Text><Text style={T.klein}>{text}</Text>
      {!geht && teil !== undefined && <View style={st.balken}><View style={{ height: 6, borderRadius: 3, width: `${Math.min(1, teil) * 100}%`, backgroundColor: F.gruen }} /></View>}
    </View>
    <Tipp disabled={!geht} onPress={onPress} label={label} style={[st.kauf, { backgroundColor: geht ? F.tinte : F.feld }]}>{zeichen}<Text style={[T.fett, { color: geht ? F.weiss : F.grau }]}>{knopf}</Text></Tipp>
  </>;
}
const Stufe = memo(function Stufe({ nr, da, jetzt, dran, an, onPress }: { nr: number; da: boolean; jetzt: boolean; dran: boolean; an: boolean; onPress: () => void }) {
  useThema();
  const s = stufeVon(nr), bild = useMemo(() => zeichneBahnhof(bahnhofBau(nr, []), [0, 0]), [nr]);
  return (
    <Tipp onPress={onPress} state={{ selected: an }} label={`Stufe ${nr}: ${s.name}, ${jetzt ? 'dein Bahnhof' : da ? 'geschafft' : `${schein(s.scheine)} und ${s.gebaeude} Gebäude`}`} style={[st.stufe, { borderColor: an ? F.tinte : F.linie }]}>
      <View style={{ width: 92, height: 66, borderRadius: 12, overflow: 'hidden', backgroundColor: F.feld, opacity: da || dran || an ? 1 : 0.6 }}><Zeichnung flaechen={bild} box={bahnhofBox(nr, false)} /></View>
      <View style={{ flex: 1, gap: 1 }}><Text style={T.fett}>{s.name}</Text><Text style={T.klein}>{s.text}</Text>{!da && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 5 }}><MiniSchein groesse={14} /><Text style={T.fett}>{s.scheine}</Text><Text style={T.neben}>und {s.gebaeude} Gebäude</Text></View>}</View>
      {jetzt ? <Text style={[T.klein, { color: F.gruenText }]}>Deiner</Text> : da ? <Zeichen name="haken" groesse={18} farbe={F.gruenText} /> : null}
    </Tipp>
  );
});
const useKachel = () => Math.min(98, Math.floor((Math.min(useWindowDimensions().width, BREITE) - 44) / 3) - 8);
function Kachel({ name, unten, label, da, zu, schein: fuerSchein, an, onPress, children }: { name: string; unten: string; label: string; da?: boolean; zu?: boolean; schein?: boolean; an: boolean; onPress: () => void; children: ReactNode }) {
  useThema();
  const g = useKachel();
  return (
    <View style={{ width: '33.33%', alignItems: 'center' }}><Tipp state={{ selected: an }} label={`${name}, ${label}`} onPress={onPress} style={{ alignItems: 'center', width: g + 4 }}>
      <View style={[st.kreis, { width: g, height: g, borderColor: an ? F.tinte : 'transparent' }]}><View style={{ width: g * 0.8, height: g * 0.8, opacity: zu ? 0.55 : 1 }}>{children}</View></View>
      <Text numberOfLines={2} maxFontSizeMultiplier={1.2} style={st.name}>{name}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 20 }}>{da ? <Zeichen name="haken" groesse={15} farbe={F.gruenText} /> : zu ? <Zeichen name="schloss" groesse={14} farbe={F.grau} /> : fuerSchein ? <MiniSchein groesse={12} /> : <MiniMuenze groesse={14} />}<Text maxFontSizeMultiplier={1.2} style={[T.klein, da && { color: F.gruenText }]}>{unten}</Text></View>
    </Tipp></View>
  );
}
const TeilBild = memo(function TeilBild({ id }: { id: string }) { const [f, box] = useMemo(() => zeichneSchmuck(id), [id]); return <Zeichnung flaechen={f} box={box} />; });
const Muster = memo(function Muster({ art, farbe }: { art: BahnhofTeil['gruppe']; farbe: string }) {
  const f = useMemo(() => (art === 'zug' ? zeichneZug(farbe) : zeichneBahnhof({ ...bahnhofBau(art === 'stil' ? 3 : 2, []), ...(art === 'stil' ? { stil: farbe } : { dach: farbe }) }, [0, 0])), [art, farbe]);
  return <Zeichnung flaechen={f} box={art === 'zug' ? [-48, -44, 80, 80] : art === 'stil' ? [-88, -74, 120, 120] : [-46, -54, 84, 84]} />;
});
const st = stil((F) => ({
  kopf: { width: '100%', maxWidth: BREITE, paddingHorizontal: 22, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  kasse: { minHeight: 40, borderRadius: 14, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: F.feld },
  bild: { width: '100%', maxWidth: BREITE, paddingHorizontal: 10, paddingVertical: 6, overflow: 'hidden' },
  probe: { position: 'absolute', left: 14, top: 12, borderRadius: 10, paddingHorizontal: 11, paddingVertical: 5, backgroundColor: F.weiss },
  reiter: { width: '100%', maxWidth: BREITE, paddingHorizontal: 22, flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 1, borderColor: F.linie },
  tab: { minHeight: 48, paddingHorizontal: 4, justifyContent: 'center', borderBottomWidth: 2, borderColor: 'transparent', marginBottom: -1 },
  stufe: { flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 1.5, borderRadius: 16, padding: 10, paddingRight: 16, marginTop: 12 },
  weg: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 58, borderColor: F.linie },
  kreis: { borderRadius: 18, borderWidth: 2, backgroundColor: F.weiss === '#FFFFFF' ? F.feld : '#525B68', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  name: { ...T.fett, fontSize: 14, lineHeight: 18, textAlign: 'center', marginTop: 7, marginBottom: 2 },
  unten: { width: '100%', maxWidth: BREITE, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 22, paddingTop: 12, borderTopWidth: 1, borderColor: F.linie, backgroundColor: F.weiss },
  balken: { height: 6, borderRadius: 3, backgroundColor: F.linie, marginTop: 5, overflow: 'hidden' },
  kauf: { minHeight: 50, borderRadius: 14, paddingHorizontal: 18, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
}));
