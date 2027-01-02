import type { Erinnerung } from '@/state/erinnerung';

/** Im Browser gibt es keine geplanten Mitteilungen. */
export const ERINNERN_GEHT = false;
export const erlaubt = async () => false;
export const frageErlaubnis = async () => false;
export const oeffneEinstellungen = () => {};
export const richteEin = async (_: Erinnerung[]) => {};
