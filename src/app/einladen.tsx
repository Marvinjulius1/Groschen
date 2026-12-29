import { router } from 'expo-router';
import { Share, Text, View } from 'react-native';
import { useKonto } from '@/konto/Konto';
import { einladungslink } from '@/konto/link';
import { Suche } from '@/konto/Suche';
import { Zustand } from '@/konto/Teile';
import { Knopf } from '@/ui/Bausteine';
import { Qr } from '@/ui/Qr';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { F, T } from '@/ui/theme';

/** Jemanden finden oder sich finden lassen: genauer Name, QR-Code oder Link. */
export default function Einladen() {
  useThema();
  const { ich } = useKonto();
  if (!ich) return <Seite titel="Nachbarn hinzufügen"><Zustand mimik="froh" titel="Hol deine Freunde dazu." text="Mit einem Konto besuchst du ihre Städte und sie deine." knopf="Konto anlegen" onPress={() => router.push('/konto')} /></Seite>;
  const link = einladungslink(ich.username);
  return (
    <Seite titel="Nachbarn hinzufügen">
      <Suche />
      <View style={{ marginTop: 30, backgroundColor: F.feld, borderRadius: 20, padding: 22, gap: 14, alignItems: 'center' }}>
        <Text style={T.neben}>Oder lass dich finden</Text>
        <Qr text={link} groesse={190} label={`QR-Code zu deiner Stadt, ${ich.username}`} />
        <Text style={T.titel}>@{ich.username}</Text>
        <View style={{ alignSelf: 'stretch' }}><Knopf text="Link teilen" onPress={() => { Share.share({ message: `Besuch meine Stadt in Groschen: ${link}` }).catch(() => {}); }} /></View>
      </View>
    </Seite>
  );
}
