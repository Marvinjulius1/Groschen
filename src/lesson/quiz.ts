import { LEKTIONEN } from '@/content';
import type { AuswahlFrage } from '@/content/typen';

export interface QuizFrage { /** lektion/frage */ id: string; lektion: string; /** Dieselbe Kennung für beide Formen einer Frage. */ stamm: string; frage: AuswahlFrage }
/** Alle Fragen mit Auswahl. Profi-Fragen fehlen, weil die andere Person vielleicht noch nicht so weit ist. */
export const QUIZ: QuizFrage[] = LEKTIONEN.flatMap((l) => [...l.fragen, ...l.wiederholung].flatMap((f) => [f, f.nochmal].flatMap((x) => (x.art === 'auswahl' ? [{ id: `${l.id}/${x.id}`, lektion: l.id, stamm: `${l.id}/${f.id}`, frage: x }] : []))));
export const quizFrage = (id: string) => QUIZ.find((q) => q.id === id);
const richtig = (id: string, wahl: number) => !!quizFrage(id)?.frage.antworten[wahl]?.richtig;
/** So viele Fragen wusste mindestens eine Person. Es gibt nur diese gemeinsame Zahl, keinen Vergleich. */
export const zusammen = (fragen: string[], a: number[], b: number[]) => fragen.filter((f, i) => richtig(f, a[i]) || richtig(f, b[i])).length;
