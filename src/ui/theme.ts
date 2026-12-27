import { Platform, type TextStyle } from 'react-native';
import type { Farbname } from '@/content/typen';

export const F = {
  tinte: '#111318', grau: '#4B525C', linie: '#DFE2E6', feld: '#F1F2F4', weiss: '#FFFFFF',
  gruen: '#00B25B', blau: '#0A55F5', gelb: '#FFC800', koralle: '#FF5C49',
  gruenHell: '#D6F5E1', koralleHell: '#FFE4DF', gelbHell: '#FFF3C9', blauHell: '#E3ECFF',
  wiese: '#A9E3B8',
} as const;
export const FARBE: Record<Farbname, string> = { gruen: F.gruen, blau: F.blau, gelb: F.gelb, koralle: F.koralle, rosa: '#FF9EC4' };

type Staerke = 400 | 500 | 600 | 700;
const GEIST = { 400: 'Geist_400Regular', 500: 'Geist_500Medium', 600: 'Geist_600SemiBold', 700: 'Geist_700Bold' } as const;
/** iPhone: Systemschrift. Android und Web: Geist, je Stärke eine eigene Schriftdatei. */
export const schrift = (s: Staerke): TextStyle => (Platform.OS === 'ios' ? { fontWeight: String(s) as '400' } : { fontFamily: GEIST[s] });

export const T = {
  gross: { ...schrift(700), fontSize: 36, lineHeight: 39, letterSpacing: -1.2, color: F.tinte },
  titel: { ...schrift(700), fontSize: 26, lineHeight: 30, letterSpacing: -0.7, color: F.tinte },
  text: { ...schrift(400), fontSize: 19, lineHeight: 28, color: F.tinte },
  fett: { ...schrift(600), fontSize: 18, lineHeight: 23, color: F.tinte },
  neben: { ...schrift(500), fontSize: 17, lineHeight: 23, color: F.grau },
  klein: { ...schrift(500), fontSize: 15, lineHeight: 20, color: F.grau },
} satisfies Record<string, TextStyle>;
/** Größte Inhaltsbreite, damit die App auf Tablets nicht auseinanderläuft. */
export const BREITE = 520;
/** Schriftgröße, mit der der Text sicher in eine Zeile passt. Geist und SF brauchen fett etwa 0,6 em pro Zeichen. */
export const passend = (text: string, breite: number, max: number, min = 14) => Math.max(min, Math.min(max, Math.floor(breite / (text.length * 0.6))));
