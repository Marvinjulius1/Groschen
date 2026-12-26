import { Redirect } from 'expo-router';
import { useStand } from '@/state/stand';

export default function Start() {
  return <Redirect href={useStand().stand.begruesst ? '/stadt' : '/willkommen'} />;
}
