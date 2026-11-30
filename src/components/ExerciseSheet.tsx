import { useRef, useState } from 'react'
import type { Exercise } from '../data/exercises'
import { fmtKg } from '../lib/calc'
import { haptic } from '../lib/telegram'
import { useHoldRepeat } from '../lib/useHoldRepeat'
import type { LogEntry } from '../lib/useGym'
import { progressPoints } from '../lib/progress'
import { ArrowUpIcon, MinusIcon, PlusIcon } from './icons'
import { Sparkline } from './Sparkline'
import { Sheet } from './Sheet'

interface Props {
  open: boolean
  exercise: Exercise
  dayTitle: string
  weight: number // збережена робоча вага
  up: boolean // збережена позначка «можна більше»
  changedAt?: number
  log: LogEntry[]
  onSave: (weight: number, up: boolean) => void
  onClose: () => void
}

const dateFmt = new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long' })

/** Шторка вправи: змінити робочу вагу й позначку «наступного разу — більше». */
export function ExerciseSheet({ open, exercise, dayTitle, weight, up, changedAt, log, onSave, onClose }: Props) {
  const [value, setValue] = useState(weight)
  const [text, setText] = useState(fmtKg(weight))
  const [flag, setFlag] = useState(up)
  const [flagTouched, setFlagTouched] = useState(false)
  const valueRef = useRef(weight) // актуальна вага для повтору при затиснутій кнопці

  const apply = (v: number) => {
    const next = Math.max(0, Math.round(v * 100) / 100)
    valueRef.current = next
    setValue(next)
    setText(fmtKg(next))
    // Підняв вагу — позначка «можна більше» вже виконана, знімаємо (якщо сам не чіпав перемикач).
    if (!flagTouched) setFlag(next > weight + 1e-9 ? false : up)
  }

  const nudge = (dir: 1 | -1) => {
    haptic.select()
    // Крок рахуємо від найближчого «круглого» значення: 51,6 + 2,5 → 52,5, а не 54,1.
    const s = exercise.step
    const v = valueRef.current
    if (dir < 0 && v <= 0) return
    const snapped = dir > 0 ? Math.floor(v / s + 1e-9) * s + s : Math.ceil(v / s - 1e-9) * s - s
    apply(snapped)
  }

  const minus = useHoldRepeat(() => nudge(-1))
  const plus = useHoldRepeat(() => nudge(1))

  const onType = (raw: string) => {
    const clean = raw.replace(/[^\d,.]/g, '')
    setText(clean)
    const n = parseFloat(clean.replace(',', '.'))
    const next = Number.isFinite(n) ? n : 0
    valueRef.current = next
    setValue(next)
    if (!flagTouched) setFlag(next > weight + 1e-9 ? false : up)
  }

  const toggle = () => {
    haptic.tap()
    setFlagTouched(true)
    setFlag((f) => !f)
  }

  const progress = value - exercise.start
  const dirty = Math.abs(value - weight) > 1e-9 || flag !== up
  const bodyweight = value === 0
  const points = progressPoints(exercise, weight, log)
  const first = points[0]
  const last = points[points.length - 1]

  return (
    <Sheet
      open={open}
      onClose={onClose}
      label={exercise.name}
      head={
        <div className="sheet-head">
          <div>
            <div className="sheet-kicker">{dayTitle}</div>
            <div className="sheet-title">{exercise.name}</div>
          </div>
        </div>
      }
    >
      <div className="stats">
        <div className="stat">
          <span className="stat-label">Старт</span>
          <span className="stat-value">{exercise.start ? `${fmtKg(exercise.start)} кг` : '—'}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Було</span>
          <span className="stat-value">{weight ? `${fmtKg(weight)} кг` : '—'}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Прогрес</span>
          <span className={`stat-value${progress > 0 ? ' is-gold' : ''}`}>
            {exercise.start || value ? `${progress > 0 ? '+' : progress < 0 ? '−' : ''}${fmtKg(Math.abs(progress))} кг` : '—'}
          </span>
        </div>
      </div>

      {points.length > 1 && (
        <div className="chart">
          <Sparkline values={points.map((p) => p.value)} height={64} />
          <div className="chart-legend">
            <span>старт · {fmtKg(first.value)} кг</span>
            <span>
              {last.at ? dateFmt.format(new Date(last.at)) : 'зараз'} · <b>{fmtKg(last.value)} кг</b>
            </span>
          </div>
        </div>
      )}

      <div className="weight">
        <button className="weight-btn" {...minus} disabled={value <= 0} aria-label={`Мінус ${fmtKg(exercise.step)} кг`}>
          <MinusIcon />
        </button>
        <div className="weight-center">
          <div className="amount">
            <input
              className="amount-input"
              inputMode="decimal"
              value={text}
              onFocus={(e) => e.target.select()}
              onChange={(e) => onType(e.target.value)}
              onBlur={() => setText(fmtKg(value))}
              aria-label="Робоча вага"
            />
            <span className="amount-unit">кг</span>
          </div>
          <div className="amount-hint">
            {bodyweight ? 'власна вага' : `крок ${fmtKg(exercise.step)} кг`}
            {changedAt ? ` · змінено ${dateFmt.format(new Date(changedAt))}` : ''}
          </div>
        </div>
        <button className="weight-btn" {...plus} aria-label={`Плюс ${fmtKg(exercise.step)} кг`}>
          <PlusIcon />
        </button>
      </div>

      <button className={`flag${flag ? ' is-on' : ''}`} onClick={toggle} role="switch" aria-checked={flag}>
        <span className="flag-icon">
          <ArrowUpIcon size={16} />
        </span>
        <span className="flag-text">
          <span className="flag-title">Наступного разу — більше</span>
          <span className="flag-sub">{flag ? 'Можна пробувати більшу вагу' : 'Познач, коли вага стала легкою'}</span>
        </span>
        <span className="switch" aria-hidden="true">
          <span />
        </span>
      </button>

      <div className="actions">
        <button className="primary" disabled={!dirty} onClick={() => onSave(value, flag)}>
          {dirty ? 'Зберегти' : 'Без змін'}
        </button>
      </div>
    </Sheet>
  )
}
