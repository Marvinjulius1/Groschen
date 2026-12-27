import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import type { AuswahlFrage, EinzelFrage, LueckeFrage, RechnungFrage, SortierenFrage, ZuordnenFrage } from '@/content/typen';
import { Knopf, Tipp, Zeichen } from '@/ui/Bausteine';
import { useThema } from '@/ui/Thema';
import { F, schrift, T, stil } from '@/ui/theme';
import { alsEuro, alsZahl, gemischt, silben } from './ablauf';

export interface Antwort { richtig: boolean; meine: string; warum: string; loesung?: string }
interface P<Q> { frage: Q; schluessel: string; gesperrt: boolean; onAntwort: (a: Antwort) => void }

/** Wählt die passende Darstellung für jeden Fragetyp. */
export function FrageAnsicht(p: P<EinzelFrage>) {
  const q = p.frage;
  switch (q.art) {
    case 'auswahl': return <Auswahl {...p} frage={q} />;
    case 'zuordnen': return <Zuordnen {...p} frage={q} />;
    case 'sortieren': return <Sortieren {...p} frage={q} />;
    case 'luecke': return <Luecke {...p} frage={q} />;
    case 'rechnung': return <Rechnung {...p} frage={q} />;
  }
}
function Feld({ text, onPress, an, farbe, disabled, vorn, label }: { text: string; onPress: () => void; an?: boolean; farbe?: string; disabled?: boolean; vorn?: string; label?: string }) {
  useThema();
  return (
    <Tipp onPress={onPress} disabled={disabled} label={label ?? text} state={{ selected: an }} style={[st.feld, { backgroundColor: farbe ?? (an ? F.blauHell : F.feld), borderColor: an ? F.blauText : 'transparent' }]}>
      {vorn !== undefined && <View style={[st.nummer, an && { backgroundColor: F.blau }]}><Text style={[schrift(700), { fontSize: 15, color: an ? F.rein : F.grau }]}>{vorn}</Text></View>}
      <Text style={[T.fett, { flexShrink: 1 }]}>{text}</Text>
    </Tipp>
  );
}
function Auswahl({ frage, schluessel, gesperrt, onAntwort }: P<AuswahlFrage>) {
  const liste = useMemo(() => gemischt(frage.antworten, schluessel), [frage, schluessel]);
  const [wahl, setWahl] = useState<string>();
  return (
    <View style={{ gap: 12 }}>
      {liste.map((a) => <Feld key={a.text} text={a.text} disabled={gesperrt} an={wahl === a.text} onPress={() => { setWahl(a.text); onAntwort({ richtig: !!a.richtig, meine: `Deine Antwort: ${a.text}`, warum: a.warum }); }} />)}
    </View>
  );
}
function Luecke({ frage, schluessel, gesperrt, onAntwort }: P<LueckeFrage>) {
  useThema();
  const liste = useMemo(() => gemischt(frage.woerter, schluessel), [frage, schluessel]);
  const [wahl, setWahl] = useState<string>();
  const [vor, nach] = frage.satz.split('___');
  return (
    <View style={{ gap: 28 }}>
      <Text style={[T.titel, { fontSize: 24, lineHeight: 40 }]} accessibilityLabel={`${vor} ${wahl ?? 'Lücke'} ${nach}`}>
        {vor}<Text style={{ backgroundColor: wahl ? F.gelb : F.blauHell, color: wahl ? F.schwarz : F.blauText }}>{wahl ? ` ${wahl} ` : ' \u2003?\u2003 '}</Text>{nach}
      </Text>
      <View style={{ gap: 12 }}>
        {liste.map((w) => <Feld key={w} text={w} disabled={gesperrt} an={wahl === w} onPress={() => { setWahl(w); onAntwort({ richtig: w === frage.richtig, meine: `Deine Antwort: ${w}`, warum: frage.warum, loesung: `Richtig ist: ${frage.richtig}.` }); }} />)}
      </View>
    </View>
  );
}
const PAARFARBEN = [F.gelb, '#7FA6FF', '#7FDDAA', '#FFAA9F'];
function Zuordnen({ frage, schluessel, gesperrt, onAntwort }: P<ZuordnenFrage>) {
  useThema();
  const rechts = useMemo(() => gemischt(frage.paare.map((p) => p[1]), schluessel), [frage, schluessel]);
  const [offen, setOffen] = useState<number | null>(0);
  const [zu, setZu] = useState<Record<number, string>>({});
  const voll = Object.keys(zu).length === frage.paare.length;
  const farbeR = (t: string) => { const i = Object.keys(zu).find((k) => zu[+k] === t); return i === undefined ? undefined : PAARFARBEN[+i % 4]; };
  const verbinde = (t: string) => {
    if (offen === null) return;
    const neu = { ...Object.fromEntries(Object.entries(zu).filter(([, v]) => v !== t)), [offen]: t } as Record<number, string>;
    setZu(neu);
    const frei = frage.paare.findIndex((_, i) => !(i in neu));
    setOffen(frei < 0 ? null : frei);
  };
  return (
    <View style={{ gap: 20 }}>
      <Text style={T.neben}>Tippe links, dann rechts.</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1, gap: 10 }}>
          {frage.paare.map(([l], i) => <Paar key={l} text={l} an={offen === i} farbe={i in zu ? PAARFARBEN[i % 4] : undefined} disabled={gesperrt} onPress={() => setOffen(i)} label={`${l}${i in zu ? `, verbunden mit ${zu[i]}` : ''}`} />)}
        </View>
        <View style={{ flex: 1.15, gap: 10 }}>
          {rechts.map((t) => <Paar key={t} text={t} farbe={farbeR(t)} disabled={gesperrt || offen === null} onPress={() => verbinde(t)} label={t} />)}
        </View>
      </View>
      <Knopf text="Prüfen" disabled={!voll || gesperrt} onPress={() => {
        const n = frage.paare.filter((p, i) => zu[i] === p[1]).length;
        onAntwort({ richtig: n === frage.paare.length, meine: `${n} von ${frage.paare.length} Paaren passen`, warum: frage.warum, loesung: frage.paare.map((p) => `${p[0]}: ${p[1]}`).join('\n') });
      }} />
    </View>
  );
}
function Paar({ text, farbe, an, onPress, disabled, label }: { text: string; farbe?: string; an?: boolean; onPress: () => void; disabled?: boolean; label: string }) {
  useThema();
  return (
    <Tipp onPress={onPress} disabled={disabled} label={label} state={{ selected: an }} style={[st.paar, { backgroundColor: farbe ?? F.feld, borderColor: an ? F.blauText : 'transparent' }]}>
      <Text maxFontSizeMultiplier={1.25} style={[schrift(600), { fontSize: 16, lineHeight: 22, color: farbe ? F.schwarz : F.tinte }]}>{silben(text)}</Text>
    </Tipp>
  );
}
function Sortieren({ frage, schluessel, gesperrt, onAntwort }: P<SortierenFrage>) {
  useThema();
  const liste = useMemo(() => gemischt(frage.reihenfolge, schluessel), [frage, schluessel]);
  const [folge, setFolge] = useState<string[]>([]);
  return (
    <View style={{ gap: 12 }}>
      <Text style={[T.neben, { marginBottom: 6 }]}>Tippe der Reihe nach. Noch einmal tippen nimmt es zurück.</Text>
      {liste.map((t) => {
        const i = folge.indexOf(t);
        return <Feld key={t} text={t} vorn={i < 0 ? '' : String(i + 1)} an={i >= 0} disabled={gesperrt} label={i < 0 ? t : `${t}, Platz ${i + 1}`} onPress={() => setFolge(i < 0 ? [...folge, t] : folge.filter((x) => x !== t))} />;
      })}
      <View style={{ height: 6 }} />
      <Knopf text="Prüfen" disabled={folge.length < liste.length || gesperrt} onPress={() => {
        const ok = folge.every((t, i) => t === frage.reihenfolge[i]);
        onAntwort({ richtig: ok, meine: '', warum: frage.warum, loesung: frage.reihenfolge.map((t, i) => `${i + 1}. ${t}`).join('\n') });
      }} />
    </View>
  );
}
function Rechnung({ frage, gesperrt, onAntwort }: P<RechnungFrage>) {
  useThema();
  const [t, setT] = useState('');
  const [tipp, setTipp] = useState(false);
  const druck = (z: string) => setT((alt) => {
    if (z === 'x') return alt.slice(0, -1);
    if (z === ',') return alt.includes(',') ? alt : (alt || '0') + ',';
    if (alt.includes(',') ? alt.split(',')[1].length >= 2 : alt.length >= 6) return alt;
    return alt === '0' ? z : alt + z;
  });
  const gruppiert = t.split(',').map((x, i) => (i ? x : x.replace(/\B(?=(\d{3})+(?!\d))/g, '.'))).join(',');
  return (
    <View style={{ gap: 14 }}>
      <View style={{ backgroundColor: F.feld, borderRadius: 24, paddingHorizontal: 18, paddingVertical: 10 }}>
        {frage.zeilen.map(([n, w]) => (
          <View key={n} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10, paddingVertical: 5 }}>
            <Text style={[T.neben, { flexShrink: 1 }]}>{n}</Text><Text style={[T.fett, { fontVariant: ['tabular-nums'] }]}>{w}</Text>
          </View>
        ))}
      </View>
      <View style={st.anzeige} accessible accessibilityLabel={`Deine Eingabe: ${t || 'leer'} ${frage.einheit}`}>
        <Text maxFontSizeMultiplier={1.2} style={[T.gross, { flex: 1, color: t ? F.tinte : F.grau }]}>{gruppiert || '0'}</Text><Text style={T.gross}>{frage.einheit}</Text>
      </View>
      {tipp ? <Text style={T.neben}>{frage.tipp}</Text> : <Tipp onPress={() => setTipp(true)} style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}><Text style={[T.fett, { fontSize: 17, color: F.blauText }]}>Tipp zeigen</Text></Tipp>}
      <View style={{ gap: 8 }}>
        {[['1', '2', '3', 'x'], ['4', '5', '6', ','], ['7', '8', '9', '0']].map((r) => (
          <View key={r[0]} style={{ flexDirection: 'row', gap: 8 }}>
            {r.map((z) => <View key={z} style={{ flex: 1 }}><Tipp disabled={gesperrt} onPress={() => druck(z)} label={z === 'x' ? 'Löschen' : z === ',' ? 'Komma' : z} style={st.taste}>{z === 'x' ? <Zeichen name="loeschen" /> : <Text maxFontSizeMultiplier={1.2} style={[schrift(600), { fontSize: 23, color: F.tinte }]}>{z}</Text>}</Tipp></View>)}
          </View>
        ))}
      </View>
      <Knopf text="Prüfen" disabled={!t || gesperrt} onPress={() => onAntwort({ richtig: Math.abs(alsZahl(t) - frage.ergebnis) < 0.005, meine: `Deine Antwort: ${frage.einheit === '€' ? alsEuro(alsZahl(t)) : gruppiert} ${frage.einheit}`, warum: frage.warum })} />
    </View>
  );
}
const st = stil((F) => ({
  feld: { minHeight: 68, borderRadius: 24, borderWidth: 2.5, paddingHorizontal: 20, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  nummer: { width: 32, height: 32, borderRadius: 16, backgroundColor: F.weiss, alignItems: 'center', justifyContent: 'center' },
  paar: { minHeight: 64, borderRadius: 20, borderWidth: 2.5, paddingHorizontal: 14, paddingVertical: 12, justifyContent: 'center' },
  anzeige: { flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 3, borderColor: F.tinte, paddingVertical: 6, paddingHorizontal: 4 },
  taste: { height: 50, borderRadius: 18, backgroundColor: F.feld, alignItems: 'center', justifyContent: 'center' },
}));
