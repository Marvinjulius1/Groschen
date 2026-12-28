import { useLocalSearchParams } from 'expo-router';
import { FragSeite } from '@/ui/FragSeite';

/** Aus einer Lektion heraus: Fragen zu genau diesem Thema. */
export default function Frag() {
  return <FragSeite lektion={useLocalSearchParams<{ lektion?: string }>().lektion} />;
}
