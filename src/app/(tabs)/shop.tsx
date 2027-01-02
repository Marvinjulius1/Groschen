import { router, useLocalSearchParams } from 'expo-router';
import { memo, useMemo, useState, type ReactNode } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Zeichnung } from '@/city/Bild';
import { gipfel, zeichneMitDach } from '@/city/haus';
import { SeltenBild } from '@/city/Selten';
import { DREHT, misch, welt, mitte, ortVon, zeichneDach, zeichneDeko, zeichneGebaeude, zeichneRad, type Flaeche } from '@/city/zeichnen';
import { MARKE, PRO_OFFEN } from '@/config/marke';
import { DEKO, gebaeude, LEUCHTEN, OUTFITS, SELTENES, VIERTEL } from '@/content';
import type { Deko, Outfit, Platz } from '@/content/typen';
import { useGefuehl } from '@/lib/gefuehl';
import { tausend } from '@/lib/zahl';
import { bahnhofStufe, leuchtetBald, schein, scheine, stufeVon } from '@/state/bahnhof';
import { angezogen, dekoOffen, viertelBegonnen } from '@/state/regeln';
import { useStand } from '@/state/stand';
import { Knopf, MiniMuenze, MiniSchein, Reihe, Tipp, Zeichen } from '@/ui/Bausteine';
import { BewegteFigur, Figur } from '@/ui/Figur';
import { useThema } from '@/ui/Thema';
import { BREITE, F, FARBE, stil, T } from '@/ui/theme';

const BEREICHE = [{ id: 'deko', name: 'Deko' }, { id: 'kleidung', name: 'Kleidung' }, { id: 'accessoires', name: 'Accessoires' }, { id: 'effekte', name: 'Effekte' }] as const;
type Bereich = (typeof BEREICHE)[number]['id'];
const PLATZ: Record<Platz, string> = { kopf: 'Kopf', augen: 'Augen', ohren: 'Ohren', hals: 'Hals' };
interface Gruppe { titel?: string; ware: Ware[] }
/** Alles im Shop sieht gleich aus und funktioniert gleich: antippen, ansehen, unten kaufen. */
interface Ware { id: string; name: string; preis: number; /** Kostet Scheine statt Groschen. */ scheine?: number; /** Viertel, dessen Wahrzeichen leuchten. */ leuchten?: string; /** Warum man es noch nicht kaufen kann. */ erst?: string; text: string; bild: ReactNode; deko?: Deko; outfit?: Outfit; zu?: boolean }

export default function Shop() {
  useThema();
  const { stand, tu } = useStand(), g = useGefuehl(), r = useSafeAreaInsets(), { height } = useWindowDimensions(), kachel = useKachel(), p = useLocalSearchParams<{ bereich?: string }>();
  const [bereich, setBereich] = useState<Bereich>('deko'), [wahl, setWahl] = useState<string>(), [mal, setMal] = useState(0);
  // Andere Seiten können einen Bereich öffnen.
  const [vonAussen, setVonAussen] = useState<string>();
  if (vonAussen !== p.bereich) { setVonAussen(p.bereich); const b = BEREICHE.find((x) => x.id === p.bereich); if (b) { setBereich(b.id); setWahl(undefined); } }
  const wechsle = (b: Bereich) => { g.tipp(); setBereich(b); setWahl(undefined); setMal(0); router.setParams({ bereich: undefined }); };

  const gruppen = useMemo((): Gruppe[] => {
    const anziehen = (art: Outfit['art']) => (['', ...Object.keys(PLATZ)] as ('' | Platz)[]).map((k) => ({ titel: k ? PLATZ[k] : 'Nur für Scheine', ware: OUTFITS.filter((o) => o.art === art && (k ? o.platz === k && !o.scheine : !!o.scheine)).map((o) => ({ ...o, text: 'Anprobieren ist umsonst.', outfit: o, bild: <View style={{ paddingTop: 16 }}><Figur groesse={44} outfit={[o.id]} schatten={false} /></View> })) })).filter((x) => x.ware.length);
    if (bereich === 'kleidung') return anziehen('kleidung');
    if (bereich === 'accessoires') return anziehen('accessoire');
    if (bereich === 'effekte') return [{ titel: 'Am Himmel', ware: SELTENES.map((x) => ({ ...x, bild: <SeltenBild id={x.id} g={kachel} /> })) },
      { titel: 'Leuchtende Wahrzeichen', ware: LEUCHTEN.map((x) => ({ ...x, preis: 0, leuchten: x.viertel, erst: leuchtetBald(stand.stufen, x.viertel) ? undefined : `Erst ein Haus in ${x.name} auf Stufe 3 bringen.`, text: 'Leuchtet Tag und Nacht.', bild: <LeuchtBild viertel={x.viertel} g={kachel} /> })) }];
    // Deko gibt es für Viertel, in denen schon ein Gebäude steht. Was jemand schon gekauft hat, bleibt immer zu sehen.
    return VIERTEL.map((v) => ({ titel: v.name, ware: DEKO.filter((d) => d.viertel === v.id && (dekoOffen(stand.stufen, d) || stand.deko.includes(d.id))).map((d) => { const haus = gebaeude(d.haus); return { id: d.id, name: d.name, preis: d.preis, deko: d, zu: d.pro && !PRO_OFFEN, text: haus ? `Fürs Dach: ${haus.name}` : `Für ${v.name}`, bild: <DekoBild d={d} g={kachel * 0.76} /> }; }) })).filter((x) => x.ware.length);
  }, [bereich, stand.stufen, stand.deko, kachel]);
  const w = gruppen.flatMap((x) => x.ware).find((x) => x.id === wahl), zumAnziehen = bereich === 'kleidung' || bereich === 'accessoires', figur = height < 700 ? 70 : 96;
  const naechstes = VIERTEL.find((v) => !viertelBegonnen(stand.stufen, v.id));

  return (
    <View style={{ flex: 1, backgroundColor: F.weiss, alignItems: 'center' }}>
      <View style={[st.kopf, { paddingTop: r.top + 14 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text accessibilityRole="header" style={[T.gross, { flex: 1 }]}>Shop</Text>
          {bereich !== 'deko' && <View accessible accessibilityLabel={schein(scheine(stand))} style={st.kasse}><MiniSchein groesse={17} /><Text style={T.fett}>{scheine(stand)}</Text></View>}
          <View accessible accessibilityLabel={`${tausend(stand.groschen)} ${MARKE.waehrung}`} style={st.kasse}><MiniMuenze /><Text style={T.fett}>{tausend(stand.groschen)}</Text></View>
        </View>
        <View accessibilityRole="tablist" style={st.reiter}>{BEREICHE.map((b) => (
          <Tipp key={b.id} role="tab" state={{ selected: bereich === b.id }} label={b.name} onPress={() => wechsle(b.id)} style={[st.tab, bereich === b.id && { borderColor: F.tinte }]}>
            <Text maxFontSizeMultiplier={1.15} style={[T.fett, { fontSize: 16 }, bereich !== b.id && { color: F.grau }]}>{b.name}</Text>
          </Tipp>
        ))}</View>
        {zumAnziehen && <View style={{ height: figur * 1.78, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 14 }}>
          <BewegteFigur key={mal} auftritt={mal ? 'faellt' : 'da'} hoehe={180} groesse={figur} mimik="froh" funken={mal > 0} outfit={w?.outfit ? angezogen(stand.traegt, w.id) : stand.traegt} />
        </View>}
      </View>
      <ScrollView key={bereich} style={{ width: '100%', maxWidth: BREITE }} contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: 28 }}>
        {!gruppen.length && <View style={{ alignItems: 'center', gap: 10, paddingTop: 44 }}>
          <Figur groesse={96} mimik="frech" /><Text style={[T.titel, { textAlign: 'center' }]}>Erst bauen, dann schmücken.</Text>
          <Text style={[T.neben, { textAlign: 'center' }]}>Steht dein erstes Gebäude, gibt es hier Deko dafür.</Text><Knopf text="Zur Stadt" onPress={() => router.navigate('/stadt')} style={{ marginTop: 10, paddingHorizontal: 34 }} />
        </View>}
        {bereich === 'deko' && <View style={{ marginTop: 8 }}><Reihe zeichen="zug" titel="Dein Bahnhof" wert={stufeVon(bahnhofStufe(stand.deko)).name} onPress={() => router.push('/bahnhof-bauen')} /></View>}
        {gruppen.map((x, i) => (
          <View key={x.titel ?? i} style={{ marginTop: 20 }}>
            {x.titel && <Text accessibilityRole="header" style={[T.titel, { marginBottom: 12 }]}>{x.titel}</Text>}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 20 }}>
              {x.ware.map((y) => <Kachel key={y.id} w={y} an={wahl === y.id} da={stand.deko.includes(y.id)} traegt={stand.traegt.includes(y.id)} onPress={() => setWahl(wahl === y.id ? undefined : y.id)} />)}
            </View>
          </View>
        ))}
        {bereich === 'deko' && gruppen.length > 0 && naechstes && <Text style={[T.neben, { textAlign: 'center', marginTop: 28 }]}>Als Nächstes gibt es Deko für {naechstes.name}. Dafür muss dort ein Gebäude stehen.</Text>}
        <Text style={[T.klein, { textAlign: 'center', marginTop: 24 }]}>{MARKE.waehrung}{bereich === 'deko' ? ' verdienst' : ' und Scheine verdienst'} du mit Lernen. Sie haben keinen echten Geldwert.</Text>
      </ScrollView>
      {w && <Kasse w={w} onKauf={() => { g.groschen(); tu({ t: 'deko', id: w.id }); if (w.outfit) { tu({ t: 'anziehen', id: w.id }); setMal(mal + 1); } }} onAn={(an) => { g.tipp(); tu({ t: an ? 'anziehen' : 'ausziehen', id: w.id }); if (an) setMal(mal + 1); else setWahl(undefined); }} />}
    </View>
  );
}
/** Drei nebeneinander, auf schmalen Handys etwas kleiner. */
const useKachel = () => Math.min(98, Math.floor((Math.min(useWindowDimensions().width, BREITE) - 44) / 3) - 8);
function Kachel({ w, an, da, traegt, onPress }: { w: Ware; an: boolean; da: boolean; traegt: boolean; onPress: () => void }) {
  useThema();
  const g = useKachel(), wo = traegt ? 'An' : w.deko ? 'Steht' : w.leuchten ? 'Leuchtet' : 'Deins';
  return (
    <View style={{ width: '33.33%', alignItems: 'center' }}><Tipp state={{ selected: an }} label={`${w.name}, ${da ? (traegt ? 'trägt er gerade' : w.deko ? 'steht in deiner Stadt' : 'gehört dir') : w.scheine ? schein(w.scheine) : `${tausend(w.preis)} ${MARKE.waehrung}`}`} onPress={onPress} style={{ alignItems: 'center', width: g + 4 }}>
      <View style={[st.kreis, { width: g, height: g, borderColor: an ? F.tinte : 'transparent' }]}>{w.bild}</View>
      <Text numberOfLines={2} maxFontSizeMultiplier={1.2} style={st.name}>{w.name}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 20 }}>{da ? <Zeichen name="haken" groesse={15} farbe={F.gruenText} /> : w.scheine ? <MiniSchein groesse={12} /> : <MiniMuenze groesse={14} />}<Text maxFontSizeMultiplier={1.2} style={[T.klein, da && { color: F.gruenText }]}>{da ? wo : tausend(w.scheine ?? w.preis)}</Text></View>
    </Tipp></View>
  );
}
/** Der eine Kaufknopf für alles. Er erscheint erst, wenn etwas ausgesucht ist. */
function Kasse({ w, onKauf, onAn }: { w: Ware; onKauf: () => void; onAn: (an: boolean) => void }) {
  useThema();
  const { stand } = useStand(), da = stand.deko.includes(w.id), traegt = stand.traegt.includes(w.id), preis = w.scheine ?? w.preis, geld = w.scheine ? scheine(stand) : stand.groschen, fehlt = preis - geld, geht = da || (!w.zu && !w.erst && fehlt <= 0);
  const text = da ? (w.outfit ? 'Gehört dir.' : w.deko ? 'Steht in deiner Stadt.' : w.leuchten ? 'Leuchtet in deiner Stadt.' : 'Ist an deinem Himmel.') : w.erst ? w.erst : w.zu ? `Später in ${MARKE.pro}` : fehlt > 0 ? `Dir fehlen noch ${w.scheine ? schein(fehlt) : tausend(fehlt)}` : w.text;
  const tun = () => { if (!da) onKauf(); else if (w.outfit) onAn(!traegt); else router.navigate(w.deko ? { pathname: '/stadt', params: { viertel: w.deko.viertel, haus: w.deko.haus } } : w.leuchten ? { pathname: '/stadt', params: { viertel: w.leuchten } } : '/stadt'); };
  const wort = w.outfit ? (traegt ? 'Ausziehen' : 'Anziehen') : 'Ansehen';
  return (
    <View style={st.unten}>
      <View accessibilityLiveRegion="polite" style={{ flex: 1, gap: 2 }}>
        <Text numberOfLines={2} style={T.fett}>{w.name}</Text><Text style={T.klein}>{text}</Text>
        {!da && !w.zu && !w.erst && fehlt > 0 && <View accessible accessibilityLabel={`${tausend(geld)} von ${w.scheine ? schein(preis) : `${tausend(preis)} ${MARKE.waehrung}`} gespart`} style={st.balken}><View style={{ height: 6, borderRadius: 3, width: `${(geld / preis) * 100}%`, backgroundColor: F.gruen }} /></View>}
      </View>
      <Tipp disabled={!geht} onPress={tun} label={da ? `${w.name}: ${wort}` : `${w.name} für ${w.scheine ? schein(preis) : `${tausend(preis)} ${MARKE.waehrung}`} kaufen`} style={[st.kauf, { backgroundColor: geht ? F.tinte : F.feld }]}>
        {!da && (w.scheine ? <MiniSchein groesse={16} /> : <MiniMuenze groesse={18} />)}<Text style={[T.fett, { color: geht ? F.weiss : F.grau }]}>{da ? wort : geht ? `Kaufen, ${tausend(preis)}` : tausend(preis)}</Text>
      </Tipp>
    </View>
  );
}
const st = stil((F) => ({
  kopf: { width: '100%', maxWidth: BREITE, paddingHorizontal: 22, backgroundColor: F.weiss, zIndex: 1 },
  kasse: { minHeight: 40, borderRadius: 14, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: F.feld },
  reiter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, borderBottomWidth: 1, borderColor: F.linie },
  tab: { minHeight: 46, justifyContent: 'center', borderBottomWidth: 2, borderColor: 'transparent', marginBottom: -1 },
  kreis: { borderRadius: 18, borderWidth: 2, /* Im Dunkeln heller, sonst verschwinden schwarze Teile. */ backgroundColor: F.weiss === '#FFFFFF' ? F.feld : '#525B68', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  name: { ...T.fett, fontSize: 14, lineHeight: 18, textAlign: 'center', marginTop: 7, marginBottom: 2 },
  unten: { width: '100%', maxWidth: BREITE, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 22, paddingVertical: 12, borderTopWidth: 1, borderColor: F.linie, backgroundColor: F.weiss },
  balken: { height: 6, borderRadius: 3, backgroundColor: F.linie, marginTop: 5, overflow: 'hidden' },
  kauf: { minHeight: 50, borderRadius: 14, paddingHorizontal: 18, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
}));
/** Das höchste Wahrzeichen des Viertels, so wie es leuchtet. Bei Nacht gezeigt, dort wirkt es am meisten. */
const LeuchtBild = memo(function LeuchtBild({ viertel, g }: { viertel: string; g: number }) {
  const [bild, box] = useMemo((): [Flaeche[], [number, number, number, number]] => {
    const k = VIERTEL.findIndex((v) => v.id === viertel), h = [...VIERTEL[k].gebaeude].sort((a, b) => gipfel(k, b, 3) - gipfel(k, a, 3))[0], o = ortVon(k, h, 3), r = 66;
    return [zeichneMitDach(k, h, 3, [`leucht-${viertel}`]), [o.x - r, o.fuss - gipfel(k, h, 3) - 16, 2 * r, 2 * r]];
  }, [viertel]);
  return <View style={{ width: g, height: g, backgroundColor: '#14224F' }}><Zeichnung nacht flaechen={bild} box={box} /></View>;
});
/** Ausschnitt je Art: halbe Breite und wie weit die Mitte über dem Boden liegt. */
const MASS: Partial<Record<Deko['art'], [number, number]>> = { ballon: [54, 48], brunnen: [24, 10], bank: [24, 6], beet: [24, 3], denkmal: [22, 13], fahrraeder: [20, 6], wagen: [26, 13], markt: [27, 13], cafe: [23, 17], spielplatz: [50, 8], sportplatz: [54, 6], teich: [48, 3], windrad: [48, 40], riesenrad: [42, 30], buehne: [46, 14] };
const DekoBild = memo(function DekoBild({ d, g }: { d: Deko; g: number }) {
  const [bild, box] = useMemo((): [Flaeche[], [number, number, number, number]] => {
    if (d.art === 'platz') return [[{ d: 'M24 6L42 15Q46 18 42 21L28 29Q24 31 20 29L6 21Q2 18 6 15L20 7Q24 5 24 6Z', f: misch(FARBE[d.farbe], '#ffffff', 0.35) }], [0, -6, 48, 48]];
    const g = gebaeude(d.haus), k = VIERTEL.findIndex((v) => v.id === d.viertel);
    if (g) { const o = ortVon(k, g, 1), r = 32; return [[...zeichneGebaeude(k, g, 1), ...zeichneDach(k, g, 1, d.art, d.farbe)], [o.x - r, o.y - o.hoehe - r * 1.25, 2 * r, 2 * r]]; }
    // Dieselbe Zeichnung wie in der Stadt, auf die Mitte des Viertels gerückt.
    const [x, y] = welt(mitte(0), 0, 0), [r, hoch] = MASS[d.art] ?? [22, 16];
    return [zeichneDeko(0, { ...d, ort: [0, 0] }), [x - r, y - hoch - r, 2 * r, 2 * r]];
  }, [d]);
  const rad = DREHT[d.art];
  return (
    <View style={{ width: g, height: g, overflow: 'hidden' }}>
      <Zeichnung flaechen={bild} box={box} />
      {rad && <View style={{ position: 'absolute', left: ((mitte(0)[0] - rad.r - box[0]) / box[2]) * g, top: ((mitte(0)[1] - rad.hoch - rad.r - box[1]) / box[3]) * g, width: ((2 * rad.r) / box[2]) * g, height: ((2 * rad.r) / box[3]) * g }}><Zeichnung flaechen={zeichneRad(d.art, d.farbe)} box={[-rad.r, -rad.r, 2 * rad.r, 2 * rad.r]} /></View>}
    </View>
  );
});
