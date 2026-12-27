import { File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';
import type { ComponentRef, RefObject } from 'react';
import { PixelRatio, type View } from 'react-native';
import { captureRef, releaseCapture } from 'react-native-view-shot';

/** So heißt das Bild beim Teilen und Speichern. */
const NAME = 'Meine Stadt.png';

/** Macht aus der Karte ein Bild und gibt die Datei zurück. breite, hoehe: Größe in echten Bildpunkten. */
export async function bildMachen(karte: RefObject<ComponentRef<typeof View> | null>, breite: number, hoehe: number): Promise<string> {
  const p = PixelRatio.get(), datei = await captureRef(karte, { format: 'png', quality: 1, result: 'tmpfile', width: breite / p, height: hoehe / p });
  return datei.startsWith('file:') ? datei : `file://${datei}`;
}
/** Räumt ein Bild weg, das nicht mehr gebraucht wird. */
export const bildWeg = (datei: string) => releaseCapture(datei.replace('file://', ''));
/** Öffnet das Teilen-Menü des Handys. Kommt zurück, sobald es wieder zu ist. */
export async function bildTeilen(datei: string): Promise<boolean> {
  const bild = new File(Paths.cache, NAME);
  await new File(datei).copy(bild, { overwrite: true });
  await shareAsync(bild.uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: 'Meine Stadt' });
  return true;
}
