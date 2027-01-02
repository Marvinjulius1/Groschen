import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { Zeichnung } from '@/city/Bild';
import { zeichneStadt } from '@/city/haus';
import { Seltenes } from '@/city/Selten';
import { useNacht } from '@/city/useNacht';
import { BAHNHOF, DREHT, HIMMEL, mitte, welt, WELT, zeichneRad, ortVonDeko } from '@/city/zeichnen';
import { MARKE } from '@/config/marke';
import { BAHNHOF_STUFEN, DEKO, GEBAEUDE, VIERTEL } from '@/content';
import { bildMachen, bildTeilen, bildWeg } from '@/lib/bildTeilen';
import { tausend } from '@/lib/zahl';
import { bahnhofBau, bahnhofStufe, stufeVon } from '@/state/bahnhof';
import type { Stand } from '@/state/regeln';
import { einwohner, useStand } from '@/state/stand';
import { Knopf, Tipp } from '@/ui/Bausteine';
import { Figur } from '@/ui/Figur';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { BREITE, F, schrift, stil, T } from '@/ui/theme';

/** Die Karte ist immer 360 Punkte breit, das Bild am Ende dreimal so groß: 1080 Bildpunkte, wie Instagram es mag. */
const B = 360, FORMAT = { hoch: 640, quadrat: 360, bahnhof: 450 } as const;
type Format = keyof typeof FORMAT;

export default function BildSeite() {
  useThema();
  const { stand } = useStand(), jetztNacht = useNacht(), { width, height } = useWindowDimensions(), karte = useRef<ComponentRef<typeof View>>(null);
  const [format, setFormat] = useState<Format>(useLocalSearchParams<{ format?: string }>().format === 'bahnhof' ? 'bahnhof' : 'hoch'), [nacht, setNacht] = useState(jetztNacht), [laeuft, setLaeuft] = useState(false), [hinweis, setHinweis] = useState('');
  const h = FORMAT[format], passt = Math.min((Math.min(width, BREITE) - 44) / B, (height * 0.5) / h, 1);
  // Das Bild entsteht schon, während man noch schaut. Beim Tippen geht dann sofort das Teilen-Menü auf.
  const fertig = useRef<Promise<string>>(undefined);
  useEffect(() => {
    const t = setTimeout(() => { fertig.current ??= bildMachen(karte, 1080, h * 3); fertig.current.catch(() => {}); }, 600);
    return () => { clearTimeout(t); fertig.current?.then(bildWeg, () => {}); fertig.current = undefined; };
  }, [format, h, nacht, stand.stufen, stand.deko, stand.bahnhof]);
  const teile = async () => {
    setLaeuft(true); setHinweis('');
    try { fertig.current ??= bildMachen(karte, 1080, h * 3); if (!(await bildTeilen(await fertig.current))) setHinweis('Teilen geht nur in der App auf dem Handy.'); }
    catch { fertig.current = undefined; setHinweis('Das hat nicht geklappt. Versuch es bitte noch einmal.'); }
    setLaeuft(false);
  };
  return (
    <Seite titel="Stadt teilen" unten={<>{!!hinweis && <Text accessibilityLiveRegion="polite" style={[T.neben, { textAlign: 'center' }]}>{hinweis}</Text>}<Knopf text={laeuft ? 'Einen Moment' : 'Bild teilen'} disabled={laeuft} onPress={teile} /></>}>
      <View style={{ height: h * passt, alignItems: 'center' }}>
        <View style={{ width: B, height: h, transform: [{ scale: passt }], transformOrigin: 'top', borderRadius: 26, overflow: 'hidden' }} accessible accessibilityRole="image" accessibilityLabel="Vorschau: ein Bild deiner Stadt">
          <View ref={karte} collapsable={false} style={{ width: B, height: h }}><Karte stand={stand} stufen={stand.stufen} deko={stand.deko} nacht={nacht} format={format} /></View>
        </View>
      </View>
      <View style={{ gap: 10, marginTop: 18 }}>
        <Wahl label="Format" teile={[['hoch', 'Story'], ['quadrat', 'Quadrat'], ['bahnhof', 'Bahnhof']]} wert={format} onWahl={(x) => !laeuft && setFormat(x as Format)} />
        <Wahl label="Tageszeit" teile={[['tag', 'Tag'], ['nacht', 'Nacht']]} wert={nacht ? 'nacht' : 'tag'} onWahl={(x) => !laeuft && setNacht(x === 'nacht')} />
      </View>
      <Text style={[T.klein, { marginTop: 12, textAlign: 'center' }]}>Dein Name steht nicht auf dem Bild.</Text>
    </Seite>
  );
}
function Wahl({ label, teile, wert, onWahl }: { label: string; teile: [string, string][]; wert: string; onWahl: (x: string) => void }) {
  useThema();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={st.wahl}>
      {teile.map(([id, name]) => <Tipp key={id} role="radio" state={{ checked: wert === id }} onPress={() => onWahl(id)} style={[st.teil, wert === id && { backgroundColor: F.tinte }]}><Text style={[T.fett, { fontSize: 17, color: wert === id ? F.weiss : F.tinte }]}>{name}</Text></Tipp>)}
    </View>
  );
}
/** So viel Umgebung zeigt das Bahnhofsbild je Stufe. */
const NAH = [170, 180, 200, 230, 250, 270];
/** Das eigentliche Bild. Farben hängen nur an Tag und Nacht, nicht am Aussehen der App. */
function Karte({ stand, stufen, deko, nacht, format }: { stand: Stand; stufen: Record<string, number>; deko: string[]; nacht: boolean; format: Format }) {
  const { boden, stadt } = useMemo(() => zeichneStadt(stufen, deko, bahnhofBau(bahnhofStufe(deko), stand.bahnhof)), [stufen, deko, stand.bahnhof]), himmel = HIMMEL[nacht ? 'nacht' : 'tag'];
  const steht = GEBAEUDE.filter((g) => stufen[g.id] > 0), leute = einwohner({ stufen }), h = FORMAT[format];
  const nah = format === 'bahnhof', stufe = bahnhofStufe(deko), weit = nah ? NAH[stufe - 1] : format === 'hoch' ? WELT.b + 150 : WELT.b, M = B / weit, links = nah ? BAHNHOF[0] - 8 - weit / 2 : (WELT.b - weit) / 2;
  // Hochkant passt die ganze Stadt aufs Bild, dafür etwas kleiner. Im Quadrat steht das Viertel in der Mitte, an dem zuletzt gebaut wurde.
  const letztes = steht.length ? VIERTEL.indexOf(steht[steht.length - 1].viertel) : 0;
  const oben = nah ? BAHNHOF[1] + 44 + 74 / M - h / M : format === 'hoch' ? WELT.h + 26 - h / M : Math.max(-40, Math.min(WELT.h - h / M, mitte(letztes)[1] - 215)), box = [links, oben, weit, h / M] as const;
  const fest = { allowFontScaling: false } as const, schild = nacht ? '#1B2A5C' : '#ffffff';
  return (
    <View style={{ width: B, height: h, backgroundColor: himmel.wiese }}>
      <View style={st.voll}><Zeichnung flaechen={boden} boden nacht={nacht} box={box} /></View>
      <View style={st.voll}><Zeichnung flaechen={stadt} nacht={nacht} box={box} /></View>
      {DEKO.filter((d) => DREHT[d.art] && deko.includes(d.id)).map((d) => {
        const rad = DREHT[d.art]!, [x, y] = welt(mitte(VIERTEL.findIndex((v) => v.id === d.viertel)), ...ortVonDeko(d.ort));
        return <View key={d.id} style={{ position: 'absolute', left: (x - rad.r - links) * M, top: (y - rad.hoch - rad.r - oben) * M, width: 2 * rad.r * M, height: 2 * rad.r * M }}><Zeichnung flaechen={zeichneRad(d.art, d.farbe)} nacht={nacht} box={[-rad.r, -rad.r, 2 * rad.r, 2 * rad.r]} /></View>;
      })}
      <View style={[st.titel, { backgroundColor: himmel.oben, overflow: 'hidden' }]}>
        <Seltenes deko={deko} nacht={nacht} breite={B} oben={-26} ruhig />
        <Text {...fest} style={[schrift(700), { fontSize: 31, lineHeight: 36, letterSpacing: -0.8, color: himmel.schrift }]}>{nah ? 'Mein Bahnhof' : 'Meine Stadt'}</Text>
        <Text {...fest} style={[schrift(600), { fontSize: 15, lineHeight: 20, color: himmel.neben }]}>{nah ? `${stufeVon(stufe).name}, Stufe ${stufe} von ${BAHNHOF_STUFEN.length}` : <>{steht.length === GEBAEUDE.length ? 'Komplett gebaut' : `${steht.length} von ${GEBAEUDE.length} Gebäuden`}, {tausend(leute)} Leute</>}</Text>
      </View>
      <View style={[st.marke, { backgroundColor: schild }]}>
        <Figur groesse={42} mimik="frech" schatten={false} />
        <View><Text {...fest} style={[schrift(700), { fontSize: 18, lineHeight: 22, color: himmel.schrift }]}>{MARKE.name}</Text><Text {...fest} style={[schrift(600), { fontSize: 13, lineHeight: 17, color: himmel.neben }]}>{MARKE.slogan}</Text></View>
      </View>
    </View>
  );
}
const st = stil((F) => ({
  voll: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  titel: { paddingTop: 20, paddingBottom: 16, paddingHorizontal: 22, borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
  marke: { position: 'absolute', left: 14, bottom: 16, borderRadius: 16, paddingVertical: 9, paddingLeft: 12, paddingRight: 20, flexDirection: 'row', alignItems: 'center', gap: 11 },
  wahl: { flexDirection: 'row', borderRadius: 16, backgroundColor: F.feld, padding: 4 },
  teil: { flex: 1, minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
}));
