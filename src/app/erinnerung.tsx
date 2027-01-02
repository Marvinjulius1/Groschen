import { useEffect, useState } from 'react';
import { AppState, Text, View } from 'react-native';
import { erlaubt, ERINNERN_GEHT, frageErlaubnis, oeffneEinstellungen } from '@/lib/erinnern';
import { HOECHSTENS, verschoben, VORSCHLAEGE } from '@/state/erinnerung';
import { useStand } from '@/state/stand';
import { Knopf, Schalter, Tipp } from '@/ui/Bausteine';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { F, T } from '@/ui/theme';

/** Erinnerung an- und ausschalten und die Uhrzeit selbst wählen. */
export default function ErinnerungSeite() {
  useThema();
  const { stand, tu } = useStand(), { erinnerung: an } = stand.einstellungen;
  const [uhrzeit, setUhrzeit] = useState(an ?? '19:00'), [gesperrt, setGesperrt] = useState(false);
  // Die Erlaubnis kann sich in den Handyeinstellungen ändern, während die App im Hintergrund ist.
  useEffect(() => {
    const schau = () => { if (ERINNERN_GEHT && an) erlaubt().then((ja) => setGesperrt(!ja)).catch(() => {}); };
    schau(); const a = AppState.addEventListener('change', (s) => { if (s === 'active') schau(); });
    return () => a.remove();
  }, [an]);
  const setze = (u: string) => { setUhrzeit(u); if (an) tu({ t: 'erinnerung', uhrzeit: u }); };
  const schalte = async () => {
    if (an) { setGesperrt(false); tu({ t: 'erinnerung', uhrzeit: null }); return; }
    const ja = await frageErlaubnis().catch(() => false);
    setGesperrt(!ja); if (ja) tu({ t: 'erinnerung', uhrzeit });
  };
  return (
    <Seite titel="Erinnerung">
      {!ERINNERN_GEHT ? <Text style={T.text}>Erinnerungen gibt es nur in der App auf dem Handy, nicht im Browser.</Text> : <>
        <Schalter zeichen="glocke" titel="Erinnere mich" text="Eine kurze Mitteilung am Tag" an={!!an} onPress={schalte} />
        {gesperrt && <View accessibilityLiveRegion="polite" style={{ gap: 12, backgroundColor: F.feld, borderRadius: 16, padding: 18, marginTop: 10 }}>
          <Text style={T.text}>Dein Handy lässt für diese App gerade keine Mitteilungen zu. Das kannst du in den Einstellungen des Handys ändern.</Text>
          <Knopf text="Einstellungen öffnen" onPress={oeffneEinstellungen} />
        </View>}
        <View style={{ gap: 18, marginTop: 24, opacity: an ? 1 : 0.55 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
            <Schritt zeichen="−" label="15 Minuten früher" onPress={() => setze(verschoben(uhrzeit, -15))} />
            <Text accessibilityLiveRegion="polite" accessibilityLabel={`${uhrzeit} Uhr`} maxFontSizeMultiplier={1.2} style={[T.gross, { fontSize: 52, lineHeight: 62, fontVariant: ['tabular-nums'] }]}>{uhrzeit}</Text>
            <Schritt zeichen="+" label="15 Minuten später" onPress={() => setze(verschoben(uhrzeit, 15))} />
          </View>
          <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5, rowGap: 10 }}>
            {VORSCHLAEGE.map(([name, u]) => <View key={u} style={{ width: '50%', paddingHorizontal: 5 }}><Tipp role="radio" state={{ checked: u === uhrzeit, selected: u === uhrzeit }} label={`${name}, ${u} Uhr`} onPress={() => setze(u)} style={{ backgroundColor: F.feld, borderRadius: 16, borderWidth: 2, borderColor: u === uhrzeit ? F.blauText : F.feld, minHeight: 64, justifyContent: 'center', paddingHorizontal: 13 }}>
              <Text numberOfLines={1} style={T.fett}>{name}</Text><Text style={T.klein}>{u}</Text>
            </Tipp></View>)}
          </View>
        </View>
        <Text style={[T.neben, { marginTop: 24 }]}>Hast du heute schon gelernt, bleibt es still. Und wenn du länger nicht da bist, hört Groschen nach {HOECHSTENS} Erinnerungen von selbst auf.</Text>
      </>}
    </Seite>
  );
}
function Schritt({ zeichen, label, onPress }: { zeichen: string; label: string; onPress: () => void }) {
  useThema();
  return <Tipp label={label} onPress={onPress} style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: F.feld, alignItems: 'center', justifyContent: 'center' }}><Text maxFontSizeMultiplier={1.1} style={[T.gross, { fontSize: 28, lineHeight: 34 }]}>{zeichen}</Text></Tipp>;
}
