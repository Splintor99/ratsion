import { DAYS } from '../data/exercises'
import { fmtKg } from '../lib/calc'
import { progressPoints } from '../lib/progress'
import type { Logs } from '../lib/useGym'
import { Sheet } from './Sheet'
import { Sparkline } from './Sparkline'

interface Props {
  open: boolean
  weights: Record<string, number>
  logs: Logs
  onClose: () => void
}

const dateFmt = new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'short' })
const RECENT = 15

/** Загальна картина прогресу: міні-графік кожної вправи і стрічка останніх змін. */
export function GymHistorySheet({ open, weights, logs, onClose }: Props) {
  const names = new Map(DAYS.flatMap((d) => d.exercises.map((e) => [e.id, e.name] as const)))
  const recent = Object.entries(logs)
    .flatMap(([id, entries]) => entries.map(([at, from, to]) => ({ id, at, from, to })))
    .filter((e) => names.has(e.id))
    .sort((a, b) => b.at - a.at)
    .slice(0, RECENT)

  return (
    <Sheet
      open={open}
      onClose={onClose}
      label="Прогрес"
      tall
      head={
        <div className="portions-head">
          <div>
            <div className="sheet-kicker">Зал</div>
            <div className="sheet-title">Прогрес</div>
          </div>
          <button className="text-btn" onClick={onClose}>
            Готово
          </button>
        </div>
      }
    >
      {DAYS.map((d) => (
        <div key={d.id} className="pgroup">
          <div className="pgroup-title">{d.title}</div>
          <div className="pgroup-list">
            {d.exercises.map((e) => {
              const w = weights[e.id] ?? e.weight
              const points = progressPoints(e, w, logs[e.id] ?? [])
              const gain = w - e.start
              return (
                <div key={e.id} className="hrow">
                  <span className="hrow-main">
                    <span className="prow-name">{e.name}</span>
                    <span className="hrow-sub">{w === 0 && e.start === 0 ? 'власна вага' : `${fmtKg(e.start)} → ${fmtKg(w)} кг`}</span>
                  </span>
                  <span className="hrow-spark">{points.length > 1 && <Sparkline values={points.map((p) => p.value)} height={28} dots={false} />}</span>
                  <span className={`hrow-gain${gain > 0 ? ' is-up' : ''}`}>{gain > 0 ? `+${fmtKg(gain)}` : gain < 0 ? `−${fmtKg(-gain)}` : '—'}</span>
                </div>
              )
            })}
          </div>
        </div>
      ))}

      <div className="pgroup">
        <div className="pgroup-title">Останні зміни</div>
        {recent.length === 0 ? (
          <div className="hint-box">Тут з’являтимуться зміни ваги з датами — щойно ти збережеш нову вагу в будь-якій вправі.</div>
        ) : (
          <div className="timeline">
            {recent.map((r) => (
              <div key={`${r.id}-${r.at}`} className="tl-row">
                <span className="tl-date">{dateFmt.format(new Date(r.at))}</span>
                <span className="tl-name">{names.get(r.id)}</span>
                <span className="tl-change">
                  {fmtKg(r.from)} → <b>{fmtKg(r.to)}</b>
                  <span className={r.to > r.from ? 'is-up' : ''}>
                    {' '}
                    {r.to > r.from ? '+' : '−'}
                    {fmtKg(Math.abs(r.to - r.from))}
                  </span>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </Sheet>
  )
}
