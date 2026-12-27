import * as Linking from 'expo-linking';
import { EINLADUNG_BASIS } from '@/config/konto';

export const einladungslink = (name: string) => (EINLADUNG_BASIS ? `${EINLADUNG_BASIS}/besuch/${name}` : Linking.createURL(`/besuch/${name}`));
