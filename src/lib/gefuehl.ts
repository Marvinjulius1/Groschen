import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { useMemo } from 'react';
import { useReducedMotion } from 'react-native-reanimated';
import { useStand } from '@/state/stand';

const DATEIEN = {
  groschen: require('@assets/sounds/groschen.wav'),
  kante: require('@assets/sounds/kante.wav'),
  bau: require('@assets/sounds/bau.wav'),
  tipp: require('@assets/sounds/tipp.wav'),
};
type Klang = keyof typeof DATEIEN;
const spieler: Partial<Record<Klang, AudioPlayer>> = {};
let vorbereitet = false;

function spiele(k: Klang) {
  try {
    if (!vorbereitet) {
      vorbereitet = true;
      // Der Stummschalter gilt, und laufende Musik wird nicht unterbrochen.
      setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
    }
    const p = (spieler[k] ??= createAudioPlayer(DATEIEN[k]));
    p.volume = k === 'tipp' ? 0.25 : 0.7;
    Promise.resolve(p.seekTo(0)).catch(() => {});
    p.play();
  } catch { /* Ton ist Zugabe, nie Voraussetzung. */ }
}
const vibriere = (f: () => Promise<unknown>) => { try { f().catch(() => {}); } catch { /* Gerät ohne Haptik */ } };

/** Ton und Haptik passend zu den Einstellungen. */
export function useGefuehl() {
  const { ton, haptik } = useStand().stand.einstellungen;
  return useMemo(() => ({
    tipp: () => { if (haptik) vibriere(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)); },
    groschen: () => { if (ton) spiele('groschen'); if (haptik) vibriere(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)); },
    kante: () => { if (ton) spiele('kante'); if (haptik) vibriere(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft)); },
    bau: () => { if (ton) spiele('bau'); if (haptik) vibriere(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)); },
  }), [ton, haptik]);
}
/** true, wenn System oder Einstellung weniger Bewegung wünschen. */
export function useRuhig() {
  const system = useReducedMotion();
  return useStand().stand.einstellungen.ruhig || system;
}
