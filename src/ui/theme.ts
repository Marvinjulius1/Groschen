import { Platform, type TextStyle, type ViewStyle } from 'react-native';
import type { Farbname } from '@/content/typen';

/** Helles und dunkles Aussehen. Die kräftigen Markenfarben bleiben gleich, Flächen und Schrift tauschen. */
const HELL = {
  tinte: '#111318', grau: '#4B525C', linie: '#DFE2E6', feld: '#F1F2F4', weiss: '#FFFFFF', matt: '#C9CED4', rand: '#8A919B',
  gruen: '#00B25B', blau: '#0A55F5', gelb: '#FFC800', koralle: '#FF5C49',
  gruenHell: '#D6F5E1', koralleHell: '#FFE4DF', gelbHell: '#FFF3C9', blauHell: '#E3ECFF', rosaHell: '#FFE3EE',
  /** Lesbare Schrift in Markenfarbe auf normalem Grund. */
  blauText: '#0A55F5', gruenText: '#007A3E', rotText: '#B02513',
  /** Immer gleich: dunkle und weiße Schrift auf kräftigen Farben. */
  schwarz: '#111318', rein: '#FFFFFF',
};
const DUNKEL: typeof HELL = {
  ...HELL, tinte: '#F4F5F7', grau: '#B3BAC5', linie: '#363C46', feld: '#262A32', weiss: '#15181D', matt: '#4D5560', rand: '#7C8591',
  gruenHell: '#143B28', koralleHell: '#4B231E', gelbHell: '#43370F', blauHell: '#1A2F5E', rosaHell: '#4A2233',
  blauText: '#8FB5FF', gruenText: '#5FDDA0', rotText: '#FF9D90',
};
let dunkel = false;
/** Nur der ThemaProvider ruft das auf (src/ui/Thema.tsx). */
export const setzeDunkel = (d: boolean) => { dunkel = d; };

/** Baut etwas einmal je Aussehen und liefert immer das gerade gültige. */
function je<S extends object>(bau: (f: typeof HELL) => S): S {
  const fertig = [bau(HELL), bau(DUNKEL)], o = {} as S;
  for (const k of Object.keys(fertig[0]) as (keyof S)[]) Object.defineProperty(o, k, { enumerable: true, get: () => fertig[dunkel ? 1 : 0][k] });
  return o;
}
/** Die aktuellen Farben. Wer sie in einer Komponente benutzt, ruft dort useThema() auf, damit sie beim Umschalten neu zeichnet. */
export const F = je((f) => f);
/** Wie StyleSheet.create, aber die Farben folgen dem Aussehen. */
export const stil = <S extends Record<string, ViewStyle | TextStyle>>(bau: (f: typeof HELL) => S): S => je(bau);
export const FARBE: Record<Farbname, string> = { gruen: HELL.gruen, blau: HELL.blau, gelb: HELL.gelb, koralle: HELL.koralle, rosa: '#FF9EC4' };

type Staerke = 400 | 500 | 600 | 700;
const GEIST = { 400: 'Geist_400Regular', 500: 'Geist_500Medium', 600: 'Geist_600SemiBold', 700: 'Geist_700Bold' } as const;
/** iPhone: Systemschrift. Android und Web: Geist, je Stärke eine eigene Schriftdatei. */
export const schrift = (s: Staerke): TextStyle => (Platform.OS === 'ios' ? { fontWeight: String(s) as '400' } : { fontFamily: GEIST[s] });

export const T = je((f) => ({
  gross: { ...schrift(700), fontSize: 30, lineHeight: 36, letterSpacing: -0.6, color: f.tinte },
  titel: { ...schrift(700), fontSize: 21, lineHeight: 27, letterSpacing: -0.3, color: f.tinte },
  text: { ...schrift(400), fontSize: 18, lineHeight: 27, color: f.tinte },
  fett: { ...schrift(600), fontSize: 17, lineHeight: 23, color: f.tinte },
  neben: { ...schrift(500), fontSize: 16, lineHeight: 22, color: f.grau },
  klein: { ...schrift(500), fontSize: 14, lineHeight: 19, color: f.grau },
} satisfies Record<string, TextStyle>));
/** Größte Inhaltsbreite, damit die App auf Tablets nicht auseinanderläuft. */
export const BREITE = 520;
/** Schriftgröße, mit der der Text sicher in eine Zeile passt. Geist und SF brauchen fett etwa 0,6 em pro Zeichen. */
export const passend = (text: string, breite: number, max: number, min = 14) => Math.max(min, Math.min(max, Math.floor(breite / (text.length * 0.6))));
