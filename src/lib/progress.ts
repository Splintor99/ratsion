import type { Exercise } from '../data/exercises'
import type { LogEntry } from './useGym'

export interface ProgressPoint {
  value: number
  at?: number // коли встановили цю вагу (для старту дата невідома)
}

/** Точки графіка ваги: старт → кожна зміна з журналу (або просто «зараз», якщо змін ще не було). */
export function progressPoints(exercise: Exercise, current: number, log: LogEntry[]): ProgressPoint[] {
  const points: ProgressPoint[] = [{ value: exercise.start }]
  if (log.length === 0) {
    if (current !== exercise.start) points.push({ value: current })
    return points
  }
  // Між стартом і першим записом журналу вага могла змінюватись без дат — показуємо цю точку теж.
  if (Math.abs(log[0][1] - exercise.start) > 1e-9) points.push({ value: log[0][1] })
  for (const [at, , to] of log) points.push({ value: to, at })
  return points
}
