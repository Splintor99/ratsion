import { useEffect, useState } from 'react'
import { CATEGORIES } from '../data/products'
import { fmtAmount, fmtNum, plural } from '../lib/calc'
import { catVars } from '../lib/color'
import { loadDays, type DayRecord } from '../lib/history'
import { todayKey } from '../lib/useDiet'
import { haptic } from '../lib/telegram'
import { ChevronIcon } from './icons'
import { Sheet } from './Sheet'

interface Props {
  open: boolean
  today: DayRecord // поточний день — завжди свіжий, навіть якщо ще не долетів у сховище
  onClose: () => void
}

const weekdayFmt = new Intl.DateTimeFormat('uk-UA', { weekday: 'short', day: 'numeric', month: 'long' })

function shiftDate(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00`)
  d.setDate(d.getDate() + days)
  return todayKey(d)
}

function dayLabel(date: string, today: string): string {
  if (date === today) return 'Сьогодні'
  if (date === shiftDate(today, -1)) return 'Вчора'
  const s = weekdayFmt.format(new Date(`${date}T12:00:00`))
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** Історія раціону: середні за 7 днів, серія повних днів і список днів із продуктами. */
export function DietHistorySheet({ open, today, onClose }: Props) {
  const [stored, setStored] = useState<DayRecord[] | null>(null)
  const [expanded, setExpanded] = useState<string | null>(today.date)

  useEffect(() => {
    if (!open) return
    let alive = true
    loadDays().then((d) => alive && setStored(d))
    return () => {
      alive = false
    }
  }, [open])

  const total = CATEGORIES.length
  const days = [today, ...(stored ?? []).filter((d) => d.date !== today.date)].filter((d) => d.items.length > 0)

  // Середнє за 7 попередніх днів (сьогоднішній ще не завершено — не рахуємо).
  const weekAgo = shiftDate(today.date, -7)
  const week = days.filter((d) => d.date < today.date && d.date >= weekAgo)
  const avgKcal = week.length ? week.reduce((s, d) => s + d.kcal, 0) / week.length : null
  const avgProtein = week.length ? week.reduce((s, d) => s + d.protein, 0) / week.length : null

  // Серія: скільки днів поспіль закрито всі категорії (сьогодні враховуємо, лише якщо вже закрито).
  const byDate = new Map(days.map((d) => [d.date, d]))
  let streak = 0
  let cursor = byDate.get(today.date)?.closed.length === total ? today.date : shiftDate(today.date, -1)
  while (byDate.get(cursor)?.closed.length === total) {
    streak++
    cursor = shiftDate(cursor, -1)
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      label="Історія раціону"
      tall
      head={
        <div className="portions-head">
          <div>
            <div className="sheet-kicker">Раціон</div>
            <div className="sheet-title">Історія</div>
          </div>
          <button className="text-btn" onClick={onClose}>
            Готово
          </button>
        </div>
      }
    >
      <div className="avg">
        <div className="avg-title">Середнє за 7 днів{week.length > 0 && week.length < 7 ? ` · ${week.length} з 7` : ''}</div>
        <div className="avg-grid">
          <div>
            <span className="avg-value">{avgKcal === null ? '—' : Math.round(avgKcal)}</span>
            <span className="avg-label">ккал на день</span>
          </div>
          <div>
            <span className="avg-value">{avgProtein === null ? '—' : fmtNum(avgProtein, 0)}</span>
            <span className="avg-label">г білка на день</span>
          </div>
          <div>
            <span className="avg-value">{streak}</span>
            <span className="avg-label">
              {plural(streak, ['день', 'дні', 'днів'])} поспіль 8/8
            </span>
          </div>
        </div>
        {week.length === 0 && <div className="avg-note">Середні з’являться після першого завершеного дня.</div>}
      </div>

      {days.length === 0 ? (
        <div className="hint-box">Тут з’являтимуться твої дні: що і скільки ти з’їв, ккал і білок. Почни відмічати продукти — і перший день запишеться сам.</div>
      ) : (
        <div className="hdays">
          {days.map((d) => {
            const isOpen = expanded === d.date
            const groups = CATEGORIES.map((c) => ({ c, items: d.items.filter((i) => i.cat === c.id) })).filter((g) => g.items.length > 0)
            return (
              <div key={d.date} className={`hday${isOpen ? ' is-open' : ''}`}>
                <button
                  className="hday-head"
                  onClick={() => {
                    haptic.select()
                    setExpanded(isOpen ? null : d.date)
                  }}
                  aria-expanded={isOpen}
                >
                  <span className="hday-top">
                    <span className="hday-date">{dayLabel(d.date, today.date)}</span>
                    <span className="hday-totals">
                      {d.kcal} ккал · {fmtNum(d.protein, 0)} г
                    </span>
                    <span className="hday-chev">
                      <ChevronIcon />
                    </span>
                  </span>
                  <span className="hday-dots" aria-label={`Закрито ${d.closed.length} з ${total}`}>
                    {CATEGORIES.map((c) => (
                      <span key={c.id} className={`hdot${d.closed.includes(c.id) ? ' is-full' : ''}`} style={catVars(c.color)} title={c.letter} />
                    ))}
                    <span className="hday-count">
                      {d.closed.length}/{total}
                    </span>
                  </span>
                </button>
                <div className={`fold${isOpen ? ' is-open' : ''}`}>
                  <div className="fold-inner">
                    <div className="hday-body">
                      {groups.map(({ c, items }) => (
                        <div key={c.id} className="hcat" style={catVars(c.color)}>
                          {items.map((i) => (
                            <div key={i.id} className="hitem">
                              <span className="badge badge--sm">{i.letter}</span>
                              <span className="hitem-name">{i.name}</span>
                              <span className="hitem-amount">
                                {fmtAmount(i.amount, i.unit as 'г' | 'шт')} {i.unit}
                              </span>
                              <span className="hitem-kcal">{i.kcal} ккал</span>
                            </div>
                          ))}
                        </div>
                      ))}
                      <div className="hday-sum">
                        <span>Разом за день</span>
                        <b>
                          {d.kcal} ккал · {fmtNum(d.protein)} г білка
                        </b>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </Sheet>
  )
}
