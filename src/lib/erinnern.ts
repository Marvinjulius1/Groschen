/* eslint-disable import/namespace -- Der Linter findet die Aufzählungen im Paket nicht, es gibt sie aber. */
import * as Notifications from 'expo-notifications';
import { Linking, Platform } from 'react-native';
import type { Erinnerung } from '@/state/erinnerung';

export const ERINNERN_GEHT = true;
const KANAL = 'erinnerung';
const darf = (p: Notifications.NotificationPermissionsStatus) => p.granted || p.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;

export const erlaubt = async () => darf(await Notifications.getPermissionsAsync());
/** Fragt das Handy um Erlaubnis. Das System zeigt seine Abfrage nur beim ersten Mal. */
export async function frageErlaubnis() {
  // Android zeigt die Abfrage erst, wenn es einen Kanal gibt.
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync(KANAL, { name: 'Erinnerungen', importance: Notifications.AndroidImportance.DEFAULT });
  return (await erlaubt()) || darf(await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } }));
}
export const oeffneEinstellungen = () => { Linking.openSettings().catch(() => {}); };

let kette: Promise<unknown> = Promise.resolve();
/** Ersetzt alle geplanten Erinnerungen. Immer der Reihe nach, damit nie zwei Pläne durcheinandergeraten. */
export function richteEin(plan: Erinnerung[]) {
  kette = kette.then(async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!plan.length || !(await erlaubt())) return;
    for (const e of plan) await Notifications.scheduleNotificationAsync({ content: { title: e.titel, body: e.text }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: e.am, channelId: KANAL } });
  }).catch(() => {});
  return kette;
}
