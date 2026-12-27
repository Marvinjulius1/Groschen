import { shareAsync } from 'expo-sharing';
import type { ComponentRef, RefObject } from 'react';
import { PixelRatio, type View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

/** Macht aus der Karte ein Bild und öffnet das Teilen-Menü des Handys. breite, hoehe: Größe in echten Bildpunkten. */
export async function bildTeilen(karte: RefObject<ComponentRef<typeof View> | null>, breite: number, hoehe: number): Promise<boolean> {
  const p = PixelRatio.get();
  const datei = await captureRef(karte, { format: 'png', quality: 1, result: 'tmpfile', width: breite / p, height: hoehe / p });
  await shareAsync(datei.startsWith('file:') ? datei : `file://${datei}`, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: 'Stadt teilen' });
  return true;
}
