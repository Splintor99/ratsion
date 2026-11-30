import { useCallback, useEffect, useRef, useState } from 'react'
import { haptic } from '../lib/telegram'

interface ToastData {
  id: number
  text: string
  undo?: () => void
}

/** Коротке сповіщення знизу з кнопкою «Скасувати». */
export function useToast() {
  const [toast, setToast] = useState<ToastData | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const show = useCallback((text: string, undo?: () => void) => {
    clearTimeout(timer.current)
    const id = Date.now()
    setToast({ id, text, undo })
    timer.current = setTimeout(() => setToast((t) => (t?.id === id ? null : t)), 4000)
  }, [])

  const node = (
    <div className={`toast${toast ? ' is-shown' : ''}`} role="status">
      <span>{toast?.text}</span>
      {toast?.undo && (
        <button
          onClick={() => {
            toast.undo?.()
            haptic.tap()
            setToast(null)
          }}
        >
          Скасувати
        </button>
      )}
    </div>
  )

  return { show, node }
}
