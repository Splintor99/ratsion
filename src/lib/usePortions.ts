import { useCallback, useEffect, useMemo, useState } from 'react'
import { CATEGORIES, type Category } from '../data/products'
import { loadLocal, loadNewerFromCloud, save } from './storage'

const KEY = 'portions_v1'

interface PortionsState {
  overrides: Record<string, number> // { productId: власна повна порція }
  updatedAt: number
}

/**
 * Власні порції поверх програми. Ккал і білок масштабуються разом із порцією,
 * тобто калорійність на грам лишається тією самою.
 */
export function usePortions() {
  const [state, setState] = useState<PortionsState>(() => loadLocal<PortionsState>(KEY) ?? { overrides: {}, updatedAt: 0 })

  useEffect(() => {
    let alive = true
    loadNewerFromCloud<PortionsState>(KEY, state).then((remote) => {
      if (alive && remote) setState(remote)
    })
    return () => {
      alive = false
    }
    // Хмару перевіряємо один раз при запуску.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const commit = useCallback((overrides: Record<string, number>) => {
    const next = { overrides, updatedAt: Date.now() }
    setState(next)
    save(KEY, next)
  }, [])

  /** value = null — повернути порцію з програми. */
  const setPortion = useCallback(
    (id: string, value: number | null) => {
      const overrides = { ...state.overrides }
      if (value === null) delete overrides[id]
      else overrides[id] = value
      commit(overrides)
    },
    [state.overrides, commit],
  )

  const resetAll = useCallback(() => commit({}), [commit])

  const categories: Category[] = useMemo(
    () =>
      CATEGORIES.map((c) => ({
        ...c,
        products: c.products.map((p) => {
          const custom = state.overrides[p.id]
          if (!custom || custom === p.portion) return p
          const k = custom / p.portion
          return { ...p, portion: custom, kcal: p.kcal * k, protein: p.protein * k }
        }),
      })),
    [state.overrides],
  )

  return { categories, overrides: state.overrides, setPortion, resetAll }
}

/** Порція з програми (без змін користувача). */
export function originalPortion(id: string): number | undefined {
  for (const c of CATEGORIES) {
    const p = c.products.find((x) => x.id === id)
    if (p) return p.portion
  }
}
