import { memo, useId, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { beleuchtet, WELT, type Flaeche } from './zeichnen';

/** Nur die Zeichnung, in einem Ausschnitt [x, y, Breite, Höhe] der Welt. */
export const Zeichnung = memo(function Zeichnung({ flaechen, nacht = false, boden, box, breite = '100%', hoehe = '100%' }: { flaechen: Flaeche[]; nacht?: boolean; boden?: boolean; box: readonly [number, number, number, number]; breite?: number | string; hoehe?: number | string }) {
  const id = `schein${useId().replace(/\W/g, '')}`, fl = useMemo(() => beleuchtet(flaechen, nacht, boden), [flaechen, nacht, boden]);
  return (
    <Svg width={breite} height={hoehe} viewBox={box.join(' ')} aria-hidden>
      {nacht && <Defs><RadialGradient id={id} cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#FFDE8A" stopOpacity="0.62" /><Stop offset="0.45" stopColor="#FFCF6B" stopOpacity="0.24" /><Stop offset="1" stopColor="#FFCF6B" stopOpacity="0" /></RadialGradient></Defs>}
      {fl.map((f, i) => <Path key={i} d={f.d} fill={f.f === 'schein' ? `url(#${id})` : (f.f ?? 'none')} stroke={f.s} strokeWidth={f.sw} opacity={f.o} strokeLinejoin="round" strokeLinecap="round" />)}
    </Svg>
  );
});
/** Eine Ebene der Stadt. von/bis: senkrechter Ausschnitt, damit jede Ebene nur so viel Speicher braucht wie nötig. */
export const Bild = memo(function Bild({ flaechen, nacht, boden, m, von = 0, bis = WELT.h }: { flaechen: Flaeche[]; nacht: boolean; boden?: boolean; m: number; von?: number; bis?: number }) {
  if (!flaechen.length) return null;
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { top: von * m, bottom: undefined, height: (bis - von) * m }]}><Zeichnung flaechen={flaechen} nacht={nacht} boden={boden} box={[0, von, WELT.b, bis - von]} /></View>;
});
