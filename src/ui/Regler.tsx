import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { useGefuehl } from '@/lib/gefuehl';
import { useThema } from '@/ui/Thema';
import { F, T } from './theme';

/** Schieberegler. Reagiert auf Ziehen, Tippen und auf die Vorlesehilfe. */
export function Regler({ name, wert, von, bis, schritt, zeige, onWert }: { name: string; wert: number; von: number; bis: number; schritt: number; zeige: (n: number) => string; onWert: (n: number) => void }) {
  useThema();
  const [breite, setBreite] = useState(1), start = useRef(0), g = useGefuehl();
  const setze = (n: number) => { const x = Math.min(bis, Math.max(von, von + Math.round((n - von) / schritt) * schritt)); const s = Number(x.toFixed(2)); if (s !== wert) { onWert(s); g.tipp(); } };
  const anteil = (wert - von) / (bis - von);
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}><Text style={T.neben}>{name}</Text><Text style={T.fett}>{zeige(wert)}</Text></View>
      <View accessible accessibilityRole="adjustable" accessibilityLabel={name} accessibilityValue={{ text: zeige(wert) }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => setze(wert + (e.nativeEvent.actionName === 'increment' ? schritt : -schritt))}
        onLayout={(e) => setBreite(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
        onResponderGrant={(e) => { start.current = e.nativeEvent.pageX - e.nativeEvent.locationX; setze(von + ((e.nativeEvent.pageX - start.current - 17) / (breite - 34)) * (bis - von)); }}
        onResponderMove={(e) => setze(von + ((e.nativeEvent.pageX - start.current - 17) / (breite - 34)) * (bis - von))}
        style={{ height: 48, justifyContent: 'center' }}>
        <View pointerEvents="none" style={{ height: 12, borderRadius: 6, backgroundColor: F.linie }}><View style={{ height: 12, borderRadius: 6, backgroundColor: F.gruen, width: 17 + anteil * (breite - 34) }} /></View>
        <View pointerEvents="none" style={{ position: 'absolute', left: anteil * (breite - 34), width: 34, height: 34, borderRadius: 17, backgroundColor: F.weiss, borderWidth: 3, borderColor: F.tinte }} />
      </View>
    </View>
  );
}
