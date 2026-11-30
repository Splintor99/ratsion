import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Eaten } from './calc'
import { loadLocal, loadNewerFromCloud, save } from './storage'

const KEY = 'diet_v1'

interface DietState {
  date: string // день у форматі YYYY-MM-DD (місцевий час)
  eaten: Eaten
  updatedAt: number
}

export function todayKey(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function fresh(): DietState {
  return { date: todayKey(), eaten: {}, updatedAt: Date.now() }
}

/** Якщо збережений день — не сьогодні, починаємо новий (скидання о 00:00). */
function ensureToday(s: DietState | null): DietState {
  if (!s || s.date !== todayKey()) return fresh()
  return s
}

export function useDiet() {
  const [state, setState] = useState<DietState>(() => ensureToday(loadLocal<DietState>(KEY)))
  const stateRef = useRef(state)
  useLayoutEffect(() => {
    stateRef.current = state
  }, [state])

  const commit = useCallback((next: DietState) => {
    stateRef.current = next
    setState(next)
    save(KEY, next)
  }, [])

  // Підтягуємо новішу версію з хмари Telegram (наприклад, якщо їв, відмічаючи з іншого пристрою).
  useEffect(() => {
    loadNewerFromCloud<DietState>(KEY, stateRef.current).then((remote) => {
      if (remote) setState(ensureToday(remote))
    })
  }, [])

  // Перевірка зміни дня: кожні 30 с і щоразу, коли застосунок знову відкрили.
  useEffect(() => {
    const check = () => {
      if (stateRef.current.date !== todayKey()) commit(fresh())
    }
    const id = setInterval(check, 30_000)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', check)
    }
  }, [commit])

  const add = useCallback(
    (productId: string, amount: number) => {
      const s = stateRef.current
      const value = Math.round(((s.eaten[productId] ?? 0) + amount) * 100) / 100
      commit({ ...s, eaten: { ...s.eaten, [productId]: value }, updatedAt: Date.now() })
    },
    [commit],
  )

  const setAmount = useCallback(
    (productId: string, amount: number) => {
      const s = stateRef.current
      const eaten = { ...s.eaten }
      if (amount <= 0) delete eaten[productId]
      else eaten[productId] = Math.round(amount * 100) / 100
      commit({ ...s, eaten, updatedAt: Date.now() })
    },
    [commit],
  )

  const resetDay = useCallback(() => commit(fresh()), [commit])

  return { date: state.date, eaten: state.eaten, add, setAmount, resetDay }
}
