/** Rechenwege der Rechner. Reine Funktionen, geprüft in tests/. Zinsen gelten pro Jahr in Prozent. */
import { WERTE } from '@/content';

export const sparMonate = (ziel: number, da: number, rate: number) => (ziel <= da ? 0 : Math.ceil((ziel - da) / rate));
/** Monatliches Sparen, Einzahlung am Monatsende, Zinsen aufs Jahr gerechnet. */
export function sparplan(rate: number, zins: number, jahre: number) {
  const q = Math.pow(1 + zins / 100, 1 / 12) - 1, n = jahre * 12;
  const ende = q === 0 ? rate * n : (rate * (Math.pow(1 + q, n) - 1)) / q;
  return { eingezahlt: rate * n, ende, zinsen: ende - rate * n };
}
/** Feste Monatsrate bei gegebenem effektivem Jahreszins. */
export function kredit(betrag: number, zins: number, monate: number) {
  const q = Math.pow(1 + zins / 100, 1 / 12) - 1;
  const rate = q === 0 ? betrag / monate : (betrag * q) / (1 - Math.pow(1 + q, -monate));
  return { rate, gesamt: rate * monate, zinsen: rate * monate - betrag };
}
/** Sozialabgaben für Azubis und normale Jobs, ohne Lohnsteuer. Sachsen und Midijobs weichen ab. */
export function sozialabgaben(brutto: number, kinderlosAb23: boolean) {
  const satz = (id: string) => WERTE.find((w) => w.id === id)?.arbeitnehmer ?? 0;
  const c = (p: number) => Math.round(brutto * p) / 100;
  const teile: [string, number][] = [['Krankenversicherung', c(satz('kv') + satz('kvz'))], ['Pflegeversicherung', c(satz('pv') + (kinderlosAb23 ? satz('pvk') : 0))], ['Rentenversicherung', c(satz('rv'))], ['Arbeitslosenversicherung', c(satz('av'))]];
  const summe = teile.reduce((s, [, b]) => s + b, 0);
  return { teile, summe, rest: brutto - summe };
}
