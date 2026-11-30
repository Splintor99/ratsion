import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { bindBackButton } from '../lib/telegram'

interface Props {
  open: boolean
  onClose: () => void
  label: string
  head: ReactNode // шапка шторки: за неї можна тягнути вниз, щоб закрити
  children: ReactNode
  tall?: boolean
  style?: CSSProperties
}

/** Спільна шторка знизу: затемнення, плавний виїзд і закриття жестом вниз. */
export function Sheet({ open, onClose, label, head, children, tall, style }: Props) {
  const [dragY, setDragY] = useState(0)
  const dragStart = useRef<number | null>(null)
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  }, [onClose])

  // У Telegram системна кнопка «Назад» закриває шторку, а не весь застосунок.
  useEffect(() => {
    if (!open) return
    return bindBackButton(() => closeRef.current())
  }, [open])

  const onPointerDown = (e: React.PointerEvent) => {
    // Не перехоплюємо натиски на кнопки й поля в шапці.
    if ((e.target as HTMLElement).closest('button, input')) return
    dragStart.current = e.clientY
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
  }
  const onPointerMove = (e: React.PointerEvent) => {
    if (dragStart.current !== null) setDragY(Math.max(0, e.clientY - dragStart.current))
  }
  const onPointerUp = () => {
    if (dragStart.current === null) return
    dragStart.current = null
    if (dragY > 90) onClose()
    setDragY(0)
  }

  return (
    <>
      <div className={`backdrop${open ? ' is-open' : ''}`} onClick={onClose} />
      <div
        className={`sheet${tall ? ' sheet--tall' : ''}${open ? ' is-open' : ''}${dragY ? ' is-dragging' : ''}`}
        style={{ ...style, ...(dragY ? { transform: `translateY(${dragY}px)` } : null) }}
        role="dialog"
        aria-modal="true"
        aria-label={label}
      >
        <div className="sheet-grab" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
          <div className="sheet-handle" />
          {head}
        </div>
        {children}
      </div>
    </>
  )
}
