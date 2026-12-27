import { Geist_400Regular, Geist_500Medium, Geist_600SemiBold, Geist_700Bold, useFonts } from '@expo-google-fonts/geist';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StandProvider, useStand } from '@/state/stand';
import { useRuhig } from '@/lib/gefuehl';
import { F } from '@/ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Seiten() {
  const { bereit } = useStand(), ruhig = useRuhig();
  const [schrift, schriftFehler] = useFonts({ Geist_400Regular, Geist_500Medium, Geist_600SemiBold, Geist_700Bold });
  const los = bereit && (schrift || !!schriftFehler);
  useEffect(() => { if (los) SplashScreen.hideAsync().catch(() => {}); }, [los]);
  if (!los) return null;
  const blatt = { presentation: 'modal' as const };
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: F.weiss }, animation: ruhig ? 'fade' : 'default' }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="willkommen" options={{ animation: 'fade' }} />
      <Stack.Screen name="stadt" options={{ animation: 'fade' }} />
      <Stack.Screen name="lektion/[id]" options={{ gestureEnabled: false }} />
      {['mehr', 'mythos', 'erfolge', 'missionen', 'rechner', 'lexikon', 'frag', 'pro', 'deko', 'einstellungen', 'quellen'].map((n) => <Stack.Screen key={n} name={n} options={blatt} />)}
    </Stack>
  );
}
export default function Wurzel() {
  return <SafeAreaProvider><StandProvider><StatusBar style="dark" /><Seiten /></StandProvider></SafeAreaProvider>;
}
