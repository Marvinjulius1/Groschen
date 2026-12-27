import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { Appearance, Platform, useColorScheme } from 'react-native';
import { useStand } from '@/state/stand';
import { setzeDunkel } from './theme';

const Kontext = createContext(false);
/** Zeichnet die Komponente beim Wechsel zwischen hell und dunkel neu. Gibt zurück, ob es gerade dunkel ist. */
export const useThema = () => useContext(Kontext);

/** Hell, dunkel oder wie das Handy. Hat nichts mit Tag und Nacht in der Stadt zu tun (src/city/zeit.ts). */
export function ThemaProvider({ children }: { children: ReactNode }) {
  const { aussehen } = useStand().stand.einstellungen, geraet = useColorScheme();
  const dunkel = aussehen === 'auto' ? geraet === 'dark' : aussehen === 'dunkel';
  // Auch Tastatur und Systemdialoge sollen zur App passen. Im Browser gibt es das nicht.
  useEffect(() => { if (Platform.OS !== 'web') Appearance.setColorScheme(aussehen === 'auto' ? 'unspecified' : aussehen === 'dunkel' ? 'dark' : 'light'); }, [aussehen]);
  setzeDunkel(dunkel);
  return <Kontext.Provider value={dunkel}>{children}</Kontext.Provider>;
}
