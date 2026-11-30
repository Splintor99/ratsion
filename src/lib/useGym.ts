import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { DAYS } from '../data/exercises'
import { loadLocal, loadNewerFromCloud, readCloud, save, saveLocalOnly } from './storage'

const KEY = 'gym_v1'
// Журнал змін ваги — окремий ключ на кожну вправу (ліміт CloudStorage — 4096 символів на значення).
const logKey = (id: string) => `gymlog_${id}`
const LOG_LIMIT = 30

/** Одна зміна ваги: [коли, було, стало]. Компактно, щоб більше влазило. */
export type LogEntry = [at: number, from: number, to: number]
export type Logs = Record<string, LogEntry[]>

interface GymState {
  weights: Record<string, number>
  up: Record<string, boolean>
  changedAt: Record<string, number> // коли востаннє змінювали вагу
  updatedAt: number
}

const ALL_IDS = DAYS.flatMap((d) => d.exercises.map((e) => e.id))

function initial(): GymState {
  const weights: Record<string, number> = {}
  const up: Record<string, boolean> = {}
  for (const d of DAYS) {
    for (const e of d.exercises) {
      weights[e.id] = e.weight
      if (e.up) up[e.id] = true
    }
  }
  return { weights, up, changedAt: {}, updatedAt: 0 }
}

function loadLogs(): Logs {
  const logs: Logs = {}
  for (const id of ALL_IDS) logs[id] = loadLocal<LogEntry[]>(logKey(id)) ?? []
  return logs
}

export function useGym() {
  const [state, setState] = useState<GymState>(() => loadLocal<GymState>(KEY) ?? initial())
  const [logs, setLogs] = useState<Logs>(loadLogs)
  const stateRef = useRef(state)
  const logsRef = useRef(logs)
  useLayoutEffect(() => {
    stateRef.current = state
    logsRef.current = logs
  }, [state, logs])

  // Підтягуємо новіші дані з хмари Telegram (наприклад, з іншого пристрою).
  useEffect(() => {
    loadNewerFromCloud<GymState>(KEY, stateRef.current).then((remote) => {
      if (remote) setState(remote)
    })
    Promise.all(ALL_IDS.map(async (id) => [id, await readCloud<LogEntry[]>(logKey(id))] as const)).then((pairs) => {
      const next = { ...logsRef.current }
      let changed = false
      for (const [id, remote] of pairs) {
        if (remote && remote.length > (next[id]?.length ?? 0)) {
          next[id] = remote
          saveLocalOnly(logKey(id), remote)
          changed = true
        }
      }
      if (changed) setLogs(next)
    })
  }, [])

  const commit = useCallback((next: GymState) => {
    stateRef.current = next
    setState(next)
    save(KEY, next)
  }, [])

  const writeLog = useCallback((id: string, entries: LogEntry[]) => {
    const next = { ...logsRef.current, [id]: entries }
    logsRef.current = next
    setLogs(next)
    save(logKey(id), entries)
  }, [])

  /** Зберегти вагу й позначку; зміна ваги потрапляє в журнал. */
  const update = useCallback(
    (id: string, weight: number, up: boolean) => {
      const s = stateRef.current
      const prev = s.weights[id] ?? 0
      const changed = Math.abs(weight - prev) > 1e-9
      const now = Date.now()
      commit({
        weights: { ...s.weights, [id]: weight },
        up: { ...s.up, [id]: up },
        changedAt: changed ? { ...s.changedAt, [id]: now } : s.changedAt,
        updatedAt: now,
      })
      if (changed) writeLog(id, [...(logsRef.current[id] ?? []), [now, prev, weight] as LogEntry].slice(-LOG_LIMIT))
    },
    [commit, writeLog],
  )

  /** «Скасувати»: повертаємо попередній стан і прибираємо щойно доданий запис журналу. */
  const revert = useCallback(
    (id: string, weight: number, up: boolean, changedAt: number | undefined, logLength: number) => {
      const s = stateRef.current
      const ca = { ...s.changedAt }
      if (changedAt) ca[id] = changedAt
      else delete ca[id]
      commit({ weights: { ...s.weights, [id]: weight }, up: { ...s.up, [id]: up }, changedAt: ca, updatedAt: Date.now() })
      const log = logsRef.current[id] ?? []
      if (log.length > logLength) writeLog(id, log.slice(0, logLength))
    },
    [commit, writeLog],
  )

  return { weights: state.weights, up: state.up, changedAt: state.changedAt, logs, update, revert }
}
