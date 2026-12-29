/** Bausteine für alles rund um Konten und Freunde. */
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Text, TextInput, View, type TextInputProps } from 'react-native';
import { useThema } from '@/ui/Thema';
import { FARBE, F, schrift, T, stil } from '@/ui/theme';
import { Avatar } from '@/ui/Avatar';
import { Knopf, Tipp, Zeichen, type Zeichenname } from '@/ui/Bausteine';
import { Figur, type Gesicht } from '@/ui/Figur';
import type { KontoFehler } from './dienst';
import { ANFANG, type AvatarBau, type Karte } from './typen';

export const besuche = (name: string) => router.push({ pathname: '/besuch/[name]', params: { name } });

export function Feld({ titel, hinweis, fehler, zeichen, geheim, onSichtbar, ...rest }: TextInputProps & { titel: string; hinweis?: string; fehler?: string; zeichen?: Zeichenname; /** Passwort: verdeckt, mit Auge zum Zeigen. */ geheim?: boolean; onSichtbar?: (an: boolean) => void }) {
  useThema();
  const [an, setAn] = useState(false), [zeigt, setZeigt] = useState(false);
  return (
    <View style={{ gap: 7 }}>
      <Text style={T.fett}>{titel}</Text>
      <View style={{ justifyContent: 'center' }}>
        <TextInput accessibilityLabel={titel} placeholderTextColor={F.grau} secureTextEntry={geheim && !zeigt} {...rest} onFocus={(e) => { setAn(true); rest.onFocus?.(e); }} onBlur={(e) => { setAn(false); rest.onBlur?.(e); }}
          style={[st.feld, !!zeichen && { paddingLeft: 52 }, geheim && { paddingRight: 58 }, an && { borderColor: F.blauText, backgroundColor: F.weiss }, !!fehler && { borderColor: F.rotText }, rest.style]} />
        {zeichen && <View pointerEvents="none" style={{ position: 'absolute', left: 18 }}><Zeichen name={zeichen} groesse={22} farbe={an ? F.blauText : F.grau} /></View>}
        {geheim && <View style={{ position: 'absolute', right: 6 }}><Tipp label={zeigt ? 'Passwort verbergen' : 'Passwort zeigen'} onPress={() => { setZeigt(!zeigt); onSichtbar?.(!zeigt); }} style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center' }}><Zeichen name={zeigt ? 'auge' : 'augezu'} farbe={F.grau} /></Tipp></View>}
      </View>
      {(fehler || hinweis) && <Text accessibilityLiveRegion="polite" style={[T.klein, !!fehler && { color: F.rotText }]}>{fehler ?? hinweis}</Text>}
    </View>
  );
}
export const Fehler = ({ f }: { f?: KontoFehler }) => { useThema(); return f ? <View accessibilityLiveRegion="polite" accessibilityRole="alert" style={st.fehler}><Text style={T.text}>{f.text}</Text></View> : null; };

/** Eine Figur, ein Satz, höchstens ein Knopf. Für leere, ladende und gestörte Seiten. */
export function Zustand({ mimik, titel, text, knopf, onPress }: { mimik: Gesicht; titel: string; text?: string; knopf?: string; onPress?: () => void }) {
  useThema();
  return (
    <View style={{ alignItems: 'center', gap: 10, paddingVertical: 26 }}>
      <Figur groesse={104} mimik={mimik === 'zwinkert' ? 'frech' : mimik} />
      <Text style={[T.titel, { textAlign: 'center' }]}>{titel}</Text>
      {text && <Text style={[T.neben, { textAlign: 'center' }]}>{text}</Text>}
      {knopf && onPress && <Knopf text={knopf} onPress={onPress} style={{ marginTop: 8, paddingHorizontal: 30 }} />}
    </View>
  );
}
export function Laden({ fehler, neu, was }: { fehler?: KontoFehler; neu: () => void; was: string }) {
  if (!fehler) return <Zustand mimik="denkt" titel="Moment …" text={was} />;
  if (fehler.art === 'nicht_angemeldet' || fehler.art === 'kein_profil') return <Zustand mimik="denkt" titel={fehler.text} knopf="Anmelden" onPress={() => router.push('/konto')} />;
  return <Zustand mimik="denkt" titel={fehler.art === 'offline' ? 'Du bist gerade offline.' : 'Hier klemmt etwas.'} text={fehler.art === 'offline' ? 'Lernen geht trotzdem. Freunde siehst du, sobald du wieder Netz hast.' : fehler.text} knopf="Noch mal versuchen" onPress={neu} />;
}
export function Person({ p, rechts, unter, onPress }: { p: Karte; rechts?: ReactNode; unter?: string; onPress?: () => void }) {
  useThema();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 }}>
      <Tipp onPress={onPress ?? (() => besuche(p.username))} label={`${p.anzeige ?? p.username} besuchen`} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 58 }}>
        <Avatar a={p.avatar} groesse={56} />
        <View style={{ flex: 1 }}><Text numberOfLines={1} style={T.fett}>{p.anzeige ?? p.username}</Text><Text numberOfLines={1} style={T.klein}>{unter ?? `@${p.username}`}</Text></View>
      </Tipp>
      {rechts}
    </View>
  );
}
export const Klein = ({ text, onPress, voll, label, an }: { text: string; onPress: () => void; voll?: boolean; label?: string; an?: boolean }) => { useThema(); return (
  <Tipp onPress={onPress} label={label} state={an === undefined ? undefined : { selected: an }} style={[st.klein, voll && { backgroundColor: F.tinte }, an && { backgroundColor: F.tinte }]}><Text style={[T.fett, { fontSize: 15 }, (voll || an) && { color: F.weiss }]}>{text}</Text></Tipp>
); };
/** Auswahl mit Erklärung, eine von mehreren. */
export function Wahl({ titel, text, an, onPress, disabled }: { titel: string; text?: string; an: boolean; onPress: () => void; disabled?: boolean }) {
  useThema();
  return (
    <Tipp role="radio" state={{ checked: an }} label={text ? `${titel}. ${text}` : titel} disabled={disabled} onPress={onPress} style={[st.wahl, an && { borderColor: F.tinte }]}>
      <View style={{ flex: 1, gap: 2 }}><Text style={[T.fett, disabled && { color: F.grau }]}>{titel}</Text>{text && <Text style={T.neben}>{text}</Text>}</View>
      <View style={[st.punkt, an && { backgroundColor: F.tinte, borderColor: F.tinte }]}>{an && <Zeichen name="haken" groesse={18} farbe={F.weiss} />}</View>
    </Tipp>
  );
}
export function Haken({ an, onPress, children, label }: { an: boolean; onPress: () => void; children: ReactNode; label: string }) {
  useThema();
  return (
    <Tipp role="checkbox" state={{ checked: an }} label={label} onPress={onPress} style={{ flexDirection: 'row', gap: 13, alignItems: 'center', minHeight: 48 }}>
      <View style={[st.punkt, { borderRadius: 9 }, an && { backgroundColor: F.tinte, borderColor: F.tinte }]}>{an && <Zeichen name="haken" groesse={18} farbe={F.weiss} />}</View>
      <View style={{ flex: 1 }}>{children}</View>
    </Tipp>
  );
}

const GESICHT = { neutral: 'Ruhig', froh: 'Froh', frech: 'Frech', denkt: 'Denkt', zwinkert: 'Zwinkert' }, HUT = { ohne: 'Ohne', kappe: 'Kappe', muetze: 'Mütze', kopfhoerer: 'Kopfhörer', blume: 'Blume', brille: 'Brille', helm: 'Bauhelm' };
const FARBNAME = { gelb: 'Gelb', gruen: 'Grün', blau: 'Blau', koralle: 'Koralle', rosa: 'Rosa' };
const NAMEN: Record<'hut' | 'gesicht' | 'farbe' | 'grund', Record<string, string>> = { hut: HUT, gesicht: GESICHT, farbe: FARBNAME, grund: FARBNAME };
const FAECHER = { hut: 'Dazu', gesicht: 'Gesicht', farbe: 'Münze', grund: 'Rand' } as const;
export function Baukasten({ a, onChange, ohneBild }: { /** Wenn die Münze schon woanders auf der Seite steht. */ ohneBild?: boolean; a: AvatarBau; onChange: (a: AvatarBau) => void }) {
  useThema();
  const [fach, setFach] = useState<keyof typeof FAECHER>('hut');
  // Wer noch etwas aus der alten, größeren Auswahl trägt, behält es und sieht es hier weiter.
  const [vorher] = useState(a), alle: readonly string[] = ANFANG[fach], werte = alle.includes(vorher[fach]) ? alle : [...alle, vorher[fach]];
  const teile = werte.map((w) => ({ wert: { ...a, zubehoer: undefined, [fach]: w } as AvatarBau, name: NAMEN[fach][w], an: a[fach] === w })), g = teile.length > 3 ? 62 : 84;
  return (
    <View style={{ gap: 16 }}>
      {!ohneBild && <View style={{ alignItems: 'center' }}><Avatar a={a} groesse={168} /></View>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>{(Object.keys(FAECHER) as (keyof typeof FAECHER)[]).map((k) => <Klein key={k} text={FAECHER[k]} an={fach === k} onPress={() => setFach(k)} />)}</View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
        {teile.map((t) => (
          <Tipp key={t.name} role="radio" state={{ checked: t.an }} label={t.name} onPress={() => onChange({ ...t.wert, zubehoer: a.zubehoer })} style={[st.teil, t.an && { borderColor: F.tinte }]}>
            {fach === 'hut' || fach === 'gesicht' ? <Avatar a={t.wert} groesse={g} /> : <View style={{ width: g, height: g, borderRadius: g / 2, backgroundColor: FARBE[t.wert[fach]] }} />}
          </Tipp>
        ))}
      </View>
    </View>
  );
}
const st = stil((F) => ({
  feld: { minHeight: 52, borderRadius: 14, borderWidth: 1.5, borderColor: 'transparent', backgroundColor: F.feld, paddingHorizontal: 16, fontSize: 17, color: F.tinte, ...schrift(500) },
  fehler: { backgroundColor: F.koralleHell, borderRadius: 16, paddingHorizontal: 18, paddingVertical: 14 },
  klein: { minHeight: 44, borderRadius: 14, paddingHorizontal: 16, backgroundColor: F.feld, justifyContent: 'center' },
  wahl: { flexDirection: 'row', gap: 12, alignItems: 'center', borderWidth: 2, borderColor: F.linie, borderRadius: 16, paddingHorizontal: 18, paddingVertical: 16 },
  punkt: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: F.rand, alignItems: 'center', justifyContent: 'center' },
  teil: { padding: 5, borderRadius: 60, borderWidth: 3, borderColor: 'transparent' },
}));
