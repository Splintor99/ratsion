import { useState } from 'react'
import { DAYS } from '../data/exercises'
import { haptic } from '../lib/telegram'
import { useGym } from '../lib/useGym'
import { fmtKg, plural } from '../lib/calc'
import { ExerciseSheet } from './ExerciseSheet'
import { GymHistorySheet } from './GymHistorySheet'
import { ArrowUpIcon, ClockIcon } from './icons'
import { useToast } from './Toast'

const DAY_KEY = 'gym_day'

function loadDay(): number {
  try {
    const v = Number(localStorage.getItem(DAY_KEY))
    return v >= 0 && v < DAYS.length ? v : 0
  } catch {
    return 0
  }
}

export function GymScreen() {
  const { weights, up, changedAt, logs, update, revert } = useGym()
  const [historyOpen, setHistoryOpen] = useState(false)
  const [historyMounted, setHistoryMounted] = useState(false)
  const [dayIndex, setDayIndex] = useState(loadDay)
  const [selected, setSelected] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [sheetKey, setSheetKey] = useState(0)
  const [flash, setFlash] = useState<{ id: string; n: number } | null>(null)
  const { show: showToast, node: toastNode } = useToast()

  const day = DAYS[dayIndex]
  const exercise = day.exercises.find((e) => e.id === selected) ?? null
  const readyCount = day.exercises.filter((e) => up[e.id]).length

  const pickDay = (i: number) => {
    if (i === dayIndex) return
    haptic.select()
    setDayIndex(i)
    try {
      localStorage.setItem(DAY_KEY, String(i))
    } catch {
      /* не критично */
    }
  }

  const openSheet = (id: string) => {
    haptic.tap()
    setSelected(id)
    setSheetKey((k) => k + 1)
    requestAnimationFrame(() => setOpen(true))
  }

  return (
    <div className="screen">
      <header className="top">
        <div className="top-row">
          <div>
            <div className="top-date">Тренування</div>
            <h1>Зал</h1>
          </div>
          <button
            className="icon-btn"
            aria-label="Прогрес"
            onClick={() => {
              haptic.tap()
              setHistoryMounted(true)
              requestAnimationFrame(() => setHistoryOpen(true))
            }}
          >
            <ClockIcon />
          </button>
        </div>

        <div className="days" style={{ ['--i' as string]: dayIndex, ['--n' as string]: DAYS.length }}>
          <span className="days-thumb" />
          {DAYS.map((d, i) => (
            <button key={d.id} className={i === dayIndex ? 'is-active' : ''} onClick={() => pickDay(i)}>
              {d.title}
            </button>
          ))}
        </div>

        <div className="gym-meta">
          {day.exercises.length} {plural(day.exercises.length, ['вправа', 'вправи', 'вправ'])}
          {readyCount > 0 && (
            <>
              <span className="gym-meta-sep" />
              <span className="gym-meta-up">
                <ArrowUpIcon size={12} />
                {readyCount} {readyCount % 10 === 1 && readyCount % 100 !== 11 ? 'готова' : 'готові'} до більшої ваги
              </span>
            </>
          )}
        </div>
      </header>

      <main className="ex-list" key={day.id}>
        {day.exercises.map((e, i) => {
          const w = weights[e.id] ?? e.weight
          const isUp = !!up[e.id]
          const progress = w - e.start
          return (
            <button
              key={e.id}
              className={`ex${isUp ? ' is-up' : ''}`}
              style={{ ['--d' as string]: `${i * 35}ms` }}
              onClick={() => openSheet(e.id)}
            >
              {flash?.id === e.id && <span key={flash.n} className="ex-flash" aria-hidden="true" />}
              <span className="ex-num">{String(i + 1).padStart(2, '0')}</span>
              <span className="ex-main">
                <span className="ex-name">{e.name}</span>
                <span className="ex-sub">
                  {w === 0 ? 'власна вага' : e.start ? `старт ${fmtKg(e.start)} кг${progress > 0 ? ` · +${fmtKg(progress)} кг` : ''}` : ''}
                </span>
              </span>
              <span className="ex-weight">
                {isUp && (
                  <span className="ex-up" aria-label="можна більше">
                    <ArrowUpIcon size={12} />
                  </span>
                )}
                {w === 0 ? (
                  <span className="ex-value">—</span>
                ) : (
                  <>
                    <span className="ex-value">{fmtKg(w)}</span>
                    <span className="ex-unit">кг</span>
                  </>
                )}
              </span>
            </button>
          )
        })}
      </main>

      {exercise && (
        <ExerciseSheet
          key={sheetKey}
          open={open}
          exercise={exercise}
          dayTitle={day.title}
          weight={weights[exercise.id] ?? exercise.weight}
          up={!!up[exercise.id]}
          changedAt={changedAt[exercise.id]}
          log={logs[exercise.id] ?? []}
          onClose={() => setOpen(false)}
          onSave={(w, flag) => {
            const prevW = weights[exercise.id] ?? exercise.weight
            const prevUp = !!up[exercise.id]
            const prevChangedAt = changedAt[exercise.id]
            const prevLogLength = (logs[exercise.id] ?? []).length
            update(exercise.id, w, flag)
            haptic.success()
            setOpen(false)
            setFlash({ id: exercise.id, n: Date.now() })
            const diff = w - prevW
            const text =
              Math.abs(diff) > 1e-9
                ? `${exercise.name}: ${fmtKg(w)} кг (${diff > 0 ? '+' : '−'}${fmtKg(Math.abs(diff))})`
                : flag
                  ? `${exercise.name}: позначено ↑`
                  : `${exercise.name}: позначку знято`
            showToast(text, () => revert(exercise.id, prevW, prevUp, prevChangedAt, prevLogLength))
          }}
        />
      )}

      {historyMounted && (
        <GymHistorySheet open={historyOpen} weights={weights} logs={logs} onClose={() => setHistoryOpen(false)} />
      )}

      {toastNode}
    </div>
  )
}
