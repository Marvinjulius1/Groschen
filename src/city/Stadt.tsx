import { Fragment, memo, useEffect, useMemo, useRef } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import Animated, { Easing, FadeInUp, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { DEKO, gebaeude, VIERTEL } from '@/content';
import type { Gebaeude } from '@/content/typen';
import { bauplatz, frageId, istOffen, nachfragen, naechsterBau, szeneIn, werSteht } from '@/lesson/nachbarn';
import { weiterBei } from '@/state/ziel';
import { useRuhig } from '@/lib/gefuehl';
import { bahnhofBau, bahnhofStufe, kannAusbauen, stufeVon } from '@/state/bahnhof';
import type { Stand } from '@/state/stand';
import { Zeichen } from '@/ui/Bausteine';
import { BewegteFigur } from '@/ui/Figur';
import { traegtHut } from '@/ui/Outfit';
import { FARBE, schrift } from '@/ui/theme';
import { Bild } from './Bild';
import { SCHWEBT } from './wahrzeichen';
import { istPracht, zeichneGeruest, zeichneMitDach } from './haus';
import { Brunnenwasser, Fest, Gluehwuermchen, Muetze, Rad, Rauch, Saison, Schweber, Voegel, Wolkenschatten } from './Leben';
import { Leute } from './Leute';
import { Nachbar, NachbarTipp, useSpaziergang } from './Nachbarn';
import { sucheTreffer } from './treffer';
import { useNacht } from './useNacht';
import { Auto, fahrten, useFahrt, Zug } from './Verkehr';
import { BAHNHOF, bahnhofSchild, DREHT, GROSS, istRechts, MARKT, mitte, ortVon, RAND, reihenmitte, reiheVon, schildY, vonHintenNachVorn, WELT, weit, welt, zeichneBahnhof, zeichneBoden, zeichneDeko, zeichneGleis, zeichneMarkt, zeichnePracht, zeichneStrasse, type Flaeche } from './zeichnen';
import { jahreszeit } from './zeit';

/** Schilder gehören zur Stadt: hell am Tag, dunkel bei Nacht, egal welches Aussehen die App hat. */
const SCHILD = { tag: { grund: '#ffffff', schrift: '#111318' }, nacht: { grund: '#1B2A5C', schrift: '#ffffff' } };
const GLEISE = zeichneGleis();
const EigenerBahnhof = memo(function EigenerBahnhof({ stufe, teile, geschenke, m, nacht }: { stufe: number; teile: string[]; geschenke?: readonly string[]; m: number; nacht: boolean }) {
  const bild = useMemo(() => zeichneBahnhof(bahnhofBau(stufe, teile, geschenke)), [stufe, teile, geschenke]);
  return <Bild flaechen={bild} nacht={nacht} m={m} von={BAHNHOF[1] - 250} bis={BAHNHOF[1] + 88} />;
});
/** Von hinten nach vorn. In der Mitte steht statt eines Viertels der Marktplatz. */
const REIHEN = Array.from({ length: VIERTEL.length + 1 }, (_, i) => VIERTEL.length - i);
const viertelIn = (r: number) => VIERTEL.findIndex((_, k) => reiheVon(k) === r);
/** So heißt der Marktplatz in der Auswahl. */
export const MARKTPLATZ = 'markt';
/** So weit ragen Gebäude, Laternen und Deko einer Reihe nach oben und unten. */
const HOCH = 225, TIEF = 100, MITTE = reihenmitte(MARKT);

export interface Auswahl { viertel: string; gebaeude?: string }
/** neu: Dieses Gebäude wird gerade gebaut, von Stufe `alt` auf die gespeicherte Stufe. */
export function Stadt({ stand, breite, auswahl, onWahl, neu, onGebaut, onBahnhof, anfragen = 0, zuBesuch, zeiger, onNachbar, geschenke }: {
  /** Was Nachbarn am Bahnhof dagelassen haben. */ geschenke?: readonly string[];
  /** Jemand mit einer Geschichte wurde angetippt. */ onNachbar?: (szene: string) => void;
  /** Stadtereignis: Groschen steht auf diesem Gebäude und zeigt, ob dort etwas steigt oder sinkt. */ zeiger?: { haus: string; pfeil?: 'hoch' | 'runter' };
  stand: Stand; breite: number; auswahl?: Auswahl; onWahl: (a: Auswahl) => void; neu?: { id: string; alt: number }; onGebaut?: () => void;
  /** Der eigene Bahnhof am Stadtrand führt zu den Nachbarn. */
  onBahnhof?: () => void; anfragen?: number; /** Fremde Stadt: ohne den eigenen Groschen. */ zuBesuch?: boolean;
}) {
  const m = breite / WELT.b, nacht = useNacht(), ruhig = useRuhig(), schild = SCHILD[nacht ? 'nacht' : 'tag'];
  const { stufen, deko } = stand;
  const bfStufe = bahnhofStufe(deko), [bfX, bfY] = bahnhofSchild(bfStufe), bfNeu = !zuBesuch && kannAusbauen(stand);
  const platz = zuBesuch ? undefined : bauplatz(stand), geruest = zuBesuch ? undefined : naechsterBau(stand), steht = werSteht(stand), muetze = nacht && !traegtHut(stand.traegt);
  const boden = useMemo(() => {
    const da = DEKO.filter((d) => deko.includes(d.id));
    return zeichneBoden(Object.fromEntries(da.filter((d) => d.art === 'platz').map((d) => [d.viertel, FARBE[d.farbe]])), da.filter((d) => GROSS.includes(d.art)).map((d) => d.viertel));
  }, [deko]);
  // Jedes Viertel ist eine Reihe für sich: Dazwischen fahren Autos, und ein neues Gebäude wächst richtig zwischen seinen Nachbarn.
  const reihen = useMemo(() => VIERTEL.map((v, k) => {
    const e: { hinten: Flaeche[]; ziel: Flaeche[]; vorn: Flaeche[] } = { hinten: [], ziel: [], vorn: [] }, da = DEKO.filter((d) => d.viertel === v.id && deko.includes(d.id));
    const pracht = istPracht(v.gebaeude, stufen);
    if (pracht) e.hinten.push(...zeichnePracht(k));
    let ebene = e.hinten;
    for (const g of vonHintenNachVorn(v.gebaeude)) {
      const stufe = stufen[g.id] ?? 0, zeichne = (s: number) => zeichneMitDach(k, g, s, deko, false);
      if (g.id === neu?.id) { if (neu.alt > 0) e.hinten.push(...zeichne(neu.alt)); e.ziel.push(...zeichne(stufe)); ebene = e.vorn; }
      else ebene.push(...zeichne(stufe), ...(g.id === geruest ? zeichneGeruest(k, g) : []));
    }
    for (const d of da.filter((x) => !x.haus).sort((a, b) => a.ort[0] + a.ort[1] - b.ort[0] - b.ort[1])) ebene.push(...zeichneDeko(k, d));
    ebene.push(...zeichneStrasse(k, v.gebaeude.every((g) => stufen[g.id] > 0), pracht));
    return e;
  }), [stufen, deko, neu, geruest]);
  const gebaut = VIERTEL.map((v) => v.gebaeude.filter((g) => stufen[g.id] > 0).length), alle = gebaut.reduce((a, b) => a + b, 0);
  const markt = useMemo(() => zeichneMarkt(VIERTEL.map((v) => v.gebaeude.some((g) => stufen[g.id] > 0))), [stufen]), uhr = useSpaziergang(ruhig);
  // Solange Groschen etwas sagt, macht das Schild an dieser Stelle Platz.
  const frei = (r: number) => { const y = schildY(r); return !morgen || !!zo || (r % 2 === 1) !== (fx > WELT.b / 2) || (y + 32 / m) < fy - 42 - 56 / m || y > fy; };
  const autos = ruhig ? [] : fahrten(alle);
  const takte = [useFahrt(autos[0]), useFahrt(autos[1]), useFahrt(autos[2]), useFahrt(autos[3]), useFahrt(autos[4]), useFahrt(autos[5]), useFahrt(autos[6])];
  const verkehr = (luecke: number) => autos.map((f, i) => Math.abs(f.k - luecke) <= 1 && <Auto key={i} f={f} t={takte[i]} luecke={luecke} m={m} nacht={nacht} />);
  const heizwerk = stufen.heizwerk > 0 ? VIERTEL.findIndex((v) => v.gebaeude.some((g) => g.id === 'heizwerk')) : -1;

  const naechstes = weiterBei(stand);
  const kf = VIERTEL.findIndex((v) => v.id === naechstes.viertel.id);
  // Heute schon gelernt: Groschen wartet neugierig über dem nächsten Bauplatz.
  const kb = platz && !platz.da && !neu ? VIERTEL.findIndex((v) => v.gebaeude.some((g) => g.id === platz.haus)) : -1, morgen = kb >= 0 ? ortVon(kb, VIERTEL[kb].gebaeude.find((g) => g.id === platz!.haus)!) : undefined;
  const [fx, fy] = morgen ? [morgen.x, morgen.y - Math.min(morgen.hoehe, 2.9 * 18) - 14] : welt(mitte(kf), ...weit([3.05, istRechts(kf) ? 2.4 : 2])); // Vorn auf dem Platz, wo gerade niemand läuft.
  const zk = zeiger ? VIERTEL.findIndex((v) => v.gebaeude.some((g) => g.id === zeiger.haus)) : -1, zo = zk >= 0 ? ortVon(zk, VIERTEL[zk].gebaeude.find((g) => g.id === zeiger!.haus)!, stufen[zeiger!.haus] ?? 0) : undefined;

  // Wer wo steht. Gezeichnet wird jede Person in ihrer Reihe, angetippt über allen Häusern.
  const fragt = onNachbar ? nachfragen(stand) : [];
  const wohnen = VIERTEL.flatMap((v, k) => {
    const nach = fragt.find((y) => gebaeude(y.haus)?.viertel.id === v.id && y.haus !== neu?.id);
    const offen = nach ? undefined : v.gebaeude.map((h) => szeneIn(h.id)).find((y) => y && istOffen(stand, y)); // Je Viertel winkt nur eine Person.
    return v.gebaeude.flatMap((g) => {
      const b = steht[g.id], x = szeneIn(g.id);
      if (g.id === geruest && platz?.da && x) return [{ g, k, b: x.wer, kartons: true, frage: false, tipp: () => onWahl({ viertel: v.id, gebaeude: g.id }) }];
      if (nach?.haus === g.id) return [{ g, k, b: nach.wer, kartons: false, frage: true, tipp: () => onNachbar!(frageId(g.id)) }];
      if (!b || !x || g.id === neu?.id || fragt.some((y) => y.wer === b) || (platz?.da && b === szeneIn(platz.haus)?.wer)) return []; // Wer am Bauplatz wartet oder woanders nachfragt, steht nicht noch mal hier.
      return [{ g, k, b, kartons: false, frage: !!onNachbar && x === offen, tipp: onNachbar && (() => onNachbar(x.id)) }];
    });
  }).sort((a, b) => +a.frage - +b.frage); // Wer fragt, steht vor den anderen.
  const leuteTipp = (wichtig: boolean) => wohnen.map(({ tipp, ...x }) => tipp && (x.frage || x.kartons) === wichtig && <NachbarTipp key={x.g.id} {...x} uhr={uhr} m={m} onPress={tipp} />);

  // Ein Tipp öffnet das Haus, das man dort sieht. links und oben: Ecke der getippten Fläche in Weltpunkten. Wer sich vorlesen lässt, bekommt immer das vorgelesene Haus.
  const vorgelesen = useVorgelesen(), treffer = useMemo(() => sucheTreffer(stufen, deko), [stufen, deko]);
  const gesehen = (e: GestureResponderEvent, links: number, oben: number, genau = true) => {
    const n = e.nativeEvent as unknown as { locationX?: number; locationY?: number; offsetX?: number; offsetY?: number; detail?: number };
    const x = n.locationX ?? n.offsetX, y = n.locationY ?? n.offsetY; // Im Browser heißen sie anders. detail 0: per Tastatur ausgelöst.
    return vorgelesen.current || n.detail === 0 || x === undefined || y === undefined ? undefined : treffer(links + x / m, oben + y / m, genau);
  };
  const oeffne = (z: { g: Gebaeude; k: number }) => onWahl({ viertel: VIERTEL[z.k].id, gebaeude: z.g.id });

  return (
    <View style={{ width: breite, height: WELT.h * m }}>
      <Bild boden flaechen={boden} nacht={nacht} m={m} von={-RAND} bis={WELT.h + RAND} />
      {!ruhig && verkehr(REIHEN.length)}
      {REIHEN.map((r) => {
        if (r === MARKT) return (
          <Fragment key={MARKTPLATZ}>
            <Bild flaechen={markt} nacht={nacht} m={m} von={MITTE[1] - 90} bis={MITTE[1] + TIEF} />
            {!ruhig && <><Brunnenwasser x={MITTE[0]} y={MITTE[1]} m={m} nacht={nacht} />{alle > 0 && <Leute k={r} markt gebaut={alle} m={m} nacht={nacht} />}</>}
            {verkehr(r)}
          </Fragment>
        );
        const k = viertelIn(r), { hinten, ziel, vorn } = reihen[k], y = mitte(k)[1], von = y - HOCH, bis = y + TIEF;
        return (
          <Fragment key={VIERTEL[k].id}>
            <Bild flaechen={hinten} nacht={nacht} m={m} von={von} bis={bis} />
            {neu && ziel.length > 0 && <Neubau key={`${neu.id}${stufen[neu.id]}`} id={neu.id} alt={neu.alt} stufe={stufen[neu.id] ?? 0} m={m} flaechen={ziel} nacht={nacht} onGebaut={onGebaut ?? (() => {})} />}
            <Bild flaechen={vorn} nacht={nacht} m={m} von={von} bis={bis} />
            {DEKO.filter((d) => d.viertel === VIERTEL[k].id && DREHT[d.art] && deko.includes(d.id)).map((d) => <Rad key={d.id} k={k} d={d} m={m} nacht={nacht} ruhig={ruhig} />)}
            {VIERTEL[k].gebaeude.filter((g) => stufen[g.id] >= 3 && SCHWEBT.includes(g.id) && g.id !== neu?.id).map((g) => <Schweber key={g.id} leuchtet={deko.includes(`leucht-${VIERTEL[k].id}`)} k={k} g={g} m={m} nacht={nacht} ruhig={ruhig} />)}
            {!ruhig && k === heizwerk && (() => { const g = VIERTEL[k].gebaeude.find((x) => x.id === 'heizwerk')!, o = ortVon(k, g, stufen.heizwerk); return <Rauch x={o.x} y={o.y - o.hoehe - 4} m={m} nacht={nacht} />; })()}
            {!ruhig && <Leute k={r} gebaut={gebaut[k]} m={m} nacht={nacht} />}
            {wohnen.filter((x) => x.k === k).map(({ tipp, ...x }) => <Nachbar key={x.g.id} {...x} uhr={uhr} m={m} nacht={nacht} />)}
            {verkehr(r)}
          </Fragment>
        );
      })}
      {!ruhig && (nacht ? <Gluehwuermchen m={m} /> : <><Wolkenschatten m={m} /><Voegel m={m} /></>)}
      {!ruhig && <Saison zeit={jahreszeit(new Date())} m={m} />}
      {zo && zeiger && <Animated.View key={zeiger.haus} entering={ruhig ? undefined : FadeInUp.duration(320)} pointerEvents="none" style={{ position: 'absolute', left: (zo.x - 22) * m, top: (zo.y - zo.hoehe - 46) * m }}>
        <BewegteFigur auftritt="schwebt" groesse={44 * m} mimik={zeiger.pfeil ? 'denkt' : 'frech'} schatten={false} kopf={muetze && <Muetze g={44 * m} />} />
        {zeiger.pfeil && <View style={{ position: 'absolute', left: zo.x > 300 ? -26 : 40 * m, top: -6 * m, width: 30, height: 30, borderRadius: 15, backgroundColor: '#ffffff', borderWidth: 2, borderColor: '#111318', alignItems: 'center', justifyContent: 'center' }}><Zeichen name={zeiger.pfeil} groesse={18} farbe="#111318" /></View>}
      </Animated.View>}
      {/* Fängt alles auf, was über die Tippflächen der Häuser hinausragt: Wahrzeichen, Fahnen, Ballons. Schilder und Leute liegen darüber. */}
      <Pressable testID="karte" accessible={false} focusable={false} aria-hidden style={StyleSheet.absoluteFill} onPress={(e) => { const z = gesehen(e, 0, 0, false); if (z) oeffne(z); }} />
      <>
        <Bild flaechen={GLEISE} nacht={nacht} m={m} von={BAHNHOF[1] - 102} bis={WELT.h + RAND} />
        <EigenerBahnhof stufe={bfStufe} teile={stand.bahnhof} geschenke={geschenke} m={m} nacht={nacht} />
        <Zug m={m} nacht={nacht} ruhig={ruhig} farbe={bahnhofBau(bfStufe, stand.bahnhof).zug} />
        <Pressable onPress={onBahnhof} disabled={!onBahnhof} accessibilityRole="button" accessibilityLabel={`${stufeVon(bfStufe).name}, Stufe ${bfStufe} von 6${bfNeu ? ', kann ausgebaut werden' : ''}${anfragen ? `, ${anfragen} neu` : ''}`} testID="bahnhof" style={{ position: 'absolute', left: (bfX - 62) * m, top: bfY * m - 32, width: (BAHNHOF[0] - bfX + 128) * m, height: (BAHNHOF[1] - bfY + 38) * m + 32 }}>
          <View style={{ width: 124 * m, alignItems: 'center' }}><View style={{ minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 16, paddingHorizontal: 10, backgroundColor: schild.grund }}>
            <Text maxFontSizeMultiplier={1.2} style={[schrift(600), { fontSize: 14.5, color: schild.schrift }]}>Bahnhof</Text>{bfNeu && <Zeichen name="hoch" groesse={15} farbe={nacht ? '#8FE3B5' : '#00834A'} />}{anfragen > 0 && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: FARBE.koralle }} />}
          </View></View>
        </Pressable>
      </>
      {/* Das Viertel im Seitentitel braucht kein eigenes Schild. */}
      {VIERTEL.map((v, k) => v.id !== (auswahl?.viertel ?? naechstes.viertel.id) && frei(reiheVon(k)) && <Schild key={v.id} c={schild} name={v.name} r={reiheVon(k)} m={m} onPress={() => onWahl({ viertel: v.id })} />)}
      {auswahl?.viertel !== MARKTPLATZ && frei(MARKT) && <Schild c={schild} name="Marktplatz" r={MARKT} m={m} onPress={() => onWahl({ viertel: MARKTPLATZ })} />}
      {!zuBesuch && !zo && <View pointerEvents="none" style={{ position: 'absolute', left: (fx - 21) * m, top: (fy - 38) * m }}><BewegteFigur auftritt="schwebt" groesse={42 * m} mimik={neu ? 'froh' : 'frech'} kopf={muetze && <Muetze g={42 * m} />} /></View>}
      {leuteTipp(false)}
      {/* Was vorn steht, wird auch zuerst getroffen: erst die hinteren Viertel, dann die vorderen. Nur wer etwas möchte, liegt über den Häusern. */}
      <Pressable onPress={(e) => { const z = gesehen(e, MITTE[0] - 32, MITTE[1] - 34); if (z) oeffne(z); else onWahl({ viertel: MARKTPLATZ }); }} testID="marktplatz" accessibilityRole="button" accessibilityLabel="Brunnen auf dem Marktplatz" style={{ position: 'absolute', left: (MITTE[0] - 32) * m, top: (MITTE[1] - 34) * m, width: 64 * m, height: 56 * m }} />
      {REIHEN.map((r) => { const k = viertelIn(r), v = VIERTEL[k]; return v && vonHintenNachVorn(v.gebaeude).map((g) => <TippFlaeche key={g.id} g={g} k={k} m={m} stufe={stufen[g.id] ?? 0} aktiv={auswahl?.gebaeude === g.id} onPress={(e, links, oben) => oeffne(gesehen(e, links, oben) ?? { g, k })} />); })}
      {leuteTipp(true)}
      {morgen && !zo && <View pointerEvents="none" style={{ position: 'absolute', top: (fy - 40) * m - 56, left: Math.max(8, Math.min(breite - 146, fx * m - 69)), width: 138, alignItems: 'center' }}>
        <View style={{ borderRadius: 17, paddingHorizontal: 13, paddingVertical: 7, backgroundColor: schild.grund }}><Text numberOfLines={2} maxFontSizeMultiplier={1.1} style={[schrift(600), { fontSize: 14.5, lineHeight: 19, textAlign: 'center', color: schild.schrift }]}>Morgen zieht hier jemand ein.</Text></View>
      </View>}
    </View>
  );
}

/** Steht über dem Viertel, am äußeren Rand. */
function Schild({ name, r, m, c, onPress }: { c: { grund: string; schrift: string }; name: string; r: number; m: number; onPress: () => void }) {
  const rechts = r % 2 === 1;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={r === MARKT ? name : `Viertel ${name}`} testID={`schild-${r}`} hitSlop={8}
      style={[{ position: 'absolute', top: schildY(r) * m, minHeight: 32, justifyContent: 'center', borderRadius: 16, paddingHorizontal: 10, backgroundColor: c.grund }, rechts ? { right: 8 * m } : { left: 8 * m }]}
      ><Text maxFontSizeMultiplier={1.2} style={[schrift(600), { fontSize: 14.5, color: c.schrift }]}>{name}</Text></Pressable>
  );
}
/** Läuft gerade VoiceOver oder TalkBack? Im Browser lässt sich das nicht feststellen, dort hieße es immer ja. */
function useVorgelesen() {
  const an = useRef(false);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    AccessibilityInfo.isScreenReaderEnabled().then((x) => { an.current = x; }).catch(() => {});
    const hoert = AccessibilityInfo.addEventListener('screenReaderChanged', (x) => { an.current = x; });
    return () => hoert.remove();
  }, []);
  return an;
}
const STUFENTEXT = ['noch nicht gebaut', 'gebaut', 'aufgestockt', 'fertig mit Groschen auf dem Dach'];
function TippFlaeche({ g, k, m, stufe, aktiv, onPress }: { g: Gebaeude; k: number; m: number; stufe: number; aktiv: boolean; onPress: (e: GestureResponderEvent, links: number, oben: number) => void }) {
  const o = ortVon(k, g, stufe), h = Math.max(44, o.hoehe + 16);
  return (
    <Pressable onPress={(e) => onPress(e, o.x - 23, o.fuss - h)} accessibilityRole="button" accessibilityLabel={`${g.name}, ${STUFENTEXT[stufe]}`} testID={`gebaeude-${g.id}`}
      style={{ position: 'absolute', left: (o.x - 23) * m, width: 46 * m, top: (o.fuss - h) * m, height: h * m, alignItems: 'center' }}>
      {aktiv && <View pointerEvents="none" style={{ position: 'absolute', top: -6 * m, width: 10, height: 10, borderRadius: 5, backgroundColor: '#111318', borderWidth: 2, borderColor: '#ffffff' }} />}
    </Pressable>
  );
}

/** Bauanimation: Das Gebäude wächst aus dem Boden oder aus dem alten Haus, ein Ring läuft nach außen. */
function Neubau({ id, alt, stufe, m, flaechen, nacht, onGebaut }: { nacht: boolean; id: string; alt: number; stufe: number; m: number; flaechen: Flaeche[]; onGebaut: () => void }) {
  const ruhig = useRuhig();
  const k = VIERTEL.findIndex((v) => v.gebaeude.some((g) => g.id === id));
  const g = VIERTEL[k].gebaeude.find((x) => x.id === id)!, o = ortVon(k, g, stufe);
  // Beim Aufstocken wächst es genau aus dem alten Haus heraus.
  const w = useSharedValue(ruhig ? 1 : alt === 0 ? 0 : ortVon(k, g, alt).hoehe / o.hoehe), ring = useSharedValue(0), sicht = useSharedValue(ruhig || alt === 0 ? 1 : 0);
  useEffect(() => {
    if (ruhig) { const t = setTimeout(onGebaut, 250); return () => clearTimeout(t); }
    sicht.value = withDelay(450, withTiming(1, { duration: 120 }));
    w.value = withDelay(450, withSpring(1, { damping: 9, stiffness: 95, mass: 0.9 }));
    ring.value = withDelay(620, withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }));
    const t = setTimeout(onGebaut, 2150); // Das Fest darf zu Ende gehen.
    return () => clearTimeout(t);
    // Die Animation läuft genau einmal je Gebäude und Stufe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const haus = useAnimatedStyle(() => ({ opacity: sicht.value, transform: [{ scaleY: Math.max(0.001, w.value) }, { scaleX: alt ? 1 : 0.75 + 0.25 * w.value }] }));
  const kreis = useAnimatedStyle(() => ({ opacity: ring.value === 0 ? 0 : 0.9 * (1 - ring.value), transform: [{ scaleX: 0.3 + ring.value * 1.5 }, { scaleY: (0.3 + ring.value * 1.5) / 2 }] }));
  const r = 46 * m;
  return (
    <>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: o.x * m - r, top: o.y * m - r, width: 2 * r, height: 2 * r, borderRadius: r, borderWidth: 9, borderColor: FARBE.gelb }, kreis]} />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { transformOrigin: [o.x * m, o.fuss * m, 0] }, haus]}><Bild flaechen={flaechen} nacht={nacht} m={m} /></Animated.View>
      {!ruhig && <Fest x={o.x} y={o.fuss - o.hoehe} m={m} nacht={nacht} />}
    </>
  );
}
