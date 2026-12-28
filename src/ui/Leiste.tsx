import { router } from 'expo-router';
import type { Tabs } from 'expo-router/js-tabs';
import { useEffect, useState, type ComponentProps } from 'react';
import { Keyboard, Platform, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MARKE } from '@/config/marke';
import { useKonto } from '@/konto/Konto';
import { Tipp, Zeichen, type Zeichenname } from './Bausteine';
import { Figur } from './Figur';
import { useThema } from './Thema';
import { BREITE, F, schrift, stil } from './theme';

type Eigenschaften = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];
const BEREICHE: Record<string, { name: string; zeichen?: Zeichenname }> = {
  stadt: { name: 'Start', zeichen: 'haus' }, shop: { name: 'Shop', zeichen: 'tasche' }, fragen: { name: `Frag ${MARKE.figur}` }, profil: { name: 'Profil', zeichen: 'person' },
};
/** Die Leiste unten. Groschen selbst ist der Knopf zum Fragen. */
export function Leiste({ state, emitter, navigateToTab }: Eigenschaften) {
  useThema();
  const r = useSafeAreaInsets(), { muss, ich } = useKonto(), tippt = useTippt();
  if (tippt) return null;
  return (
    <View style={[st.leiste, { paddingBottom: Math.max(r.bottom - 6, 8) }]}>
      <View accessibilityRole="tablist" style={st.reihe}>
        {state.routes.map((x, i) => {
          const b = BEREICHE[x.name], an = state.index === i, farbe = an ? F.tinte : F.grau, anfragen = x.name === 'profil' ? ich?.anfragen ?? 0 : 0;
          if (!b) return null;
          const gehe = () => {
            const e = emitter.emit({ type: 'tabPress', target: x.key, canPreventDefault: true });
            if (an || e.defaultPrevented) return;
            if (muss && x.name !== 'stadt') router.push('/konto'); // Ohne Konto bleibt die Stadt offen, alles andere wartet.
            else navigateToTab(x.key);
          };
          return (
            <View key={x.key} style={{ flex: b.zeichen ? 1 : 1.45 }}><Tipp role="tab" state={{ selected: an }} label={anfragen ? `${b.name}, ${anfragen} neue Anfragen` : b.name} onPress={gehe} style={st.knopf}>
              <View style={[st.bild, an && { backgroundColor: F.feld }]}>
                {b.zeichen ? <Zeichen name={b.zeichen} groesse={25} farbe={farbe} /> : <Figur groesse={29} mimik={an ? 'froh' : 'frech'} schatten={false} outfit={null} />}
                {anfragen > 0 && <View style={st.punkt} />}
              </View>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.15} style={[schrift(an ? 700 : 600), { fontSize: 12.5, lineHeight: 16, color: farbe }]}>{b.name}</Text>
            </Tipp></View>
          );
        })}
      </View>
    </View>
  );
}
/** Auf Android schiebt die Tastatur sonst die Leiste vor sich her. */
function useTippt() {
  const [an, setAn] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const a = Keyboard.addListener('keyboardDidShow', () => setAn(true)), b = Keyboard.addListener('keyboardDidHide', () => setAn(false));
    return () => { a.remove(); b.remove(); };
  }, []);
  return an;
}
const st = stil((F) => ({
  leiste: { backgroundColor: F.weiss, borderTopWidth: 1, borderColor: F.linie, alignItems: 'center', paddingTop: 7 },
  reihe: { width: '100%', maxWidth: BREITE, flexDirection: 'row', paddingHorizontal: 8 },
  knopf: { minHeight: 50, alignItems: 'center', justifyContent: 'center', gap: 2 },
  bild: { width: 58, height: 33, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  punkt: { position: 'absolute', top: 2, right: 11, width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: F.weiss, backgroundColor: F.koralle },
}));
