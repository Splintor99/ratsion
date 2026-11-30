import { useEffect, useRef } from 'react'

/**
 * Кнопка, яку можна затиснути: один крок одразу, далі — повтор,
 * що поступово пришвидшується. Клавіатура (Enter/пробіл) дає один крок.
 */
export function useHoldRepeat(action: () => void) {
  const actionRef = useRef(action)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    actionRef.current = action
  }, [action])

  useEffect(() => () => clearTimeout(timer.current), [])

  const stop = () => clearTimeout(timer.current)

  const start = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.currentTarget.disabled) return
    e.preventDefault()
    actionRef.current()
    let delay = 200
    const tick = () => {
      actionRef.current()
      delay = Math.max(90, delay * 0.92)
      timer.current = setTimeout(tick, delay)
    }
    timer.current = setTimeout(tick, 450)
  }

  return {
    onPointerDown: start,
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    // detail === 0 — натиск із клавіатури, а не пальцем
    onClick: (e: React.MouseEvent) => {
      if (e.detail === 0) actionRef.current()
    },
  }
}
