import { Tabs } from 'expo-router/js-tabs';
import { Leiste } from '@/ui/Leiste';
import { useThema } from '@/ui/Thema';
import { F } from '@/ui/theme';

/** Die vier Bereiche der App. Alles andere öffnet sich als Blatt darüber. */
export default function Bereiche() {
  useThema();
  return (
    <Tabs tabBar={(p) => <Leiste {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: F.weiss } }}>
      <Tabs.Screen name="stadt" /><Tabs.Screen name="shop" /><Tabs.Screen name="fragen" /><Tabs.Screen name="profil" />
    </Tabs>
  );
}
