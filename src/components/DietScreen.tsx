import { useEffect, useMemo, useRef, useState } from 'react'
import type { Category } from '../data/products'
import { available, categoryUsed, daySummary, fmtAmount, fmtNum, isClosed } from '../lib/calc'
import { catVars } from '../lib/color'
import { haptic } from '../lib/telegram'
import { saveDay, snapshot } from '../lib/history'
import { originalPortion } from '../lib/usePortions'
import { useDiet } from '../lib/useDiet'
import { usePortions } from '../lib/usePortions'
import { AnimatedNumber } from './AnimatedNumber'
import { CategoryChips } from './CategoryChips'
import { DietHistorySheet } from './DietHistorySheet'
import { ClockIcon, TuneIcon } from './icons'
import { PortionsSheet } from './PortionsSheet'
import { ProductRow } from './ProductRow'
import { ProductSheet } from './ProductSheet'
import { useToast } from './Toast'

function findProduct(categories: Category[], id: string | null) {
  for (const c of categories) {
    const p = c.products.find((x) => x.id === id)
    if (p) return { category: c, product: p }
  }
  return null
}

const dateFmt = new Intl.DateTimeFormat('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' })

export function DietScreen() {
  const { date, eaten, add, setAmount, resetDay } = useDiet()
  const { categories, overrides, setPortion, resetAll } = usePortions()
  const [portionsOpen, setPortionsOpen] = useState(false)
  const [portionsMounted, setPortionsMounted] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [historyMounted, setHistoryMounted] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [sheetKey, setSheetKey] = useState(0)
  const { show: showToast, node: toastNode } = useToast()
  const [confirmReset, setConfirmReset] = useState(false)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [flash, setFlash] = useState<{ id: string; n: number } | null>(null)
  const [activeCat, setActiveCat] = useState<string | null>(null)

  const summary = useMemo(() => daySummary(categories, eaten), [categories, eaten])

  const found = findProduct(categories, selected)
  const todayRecord = useMemo(() => snapshot(date, categories, eaten), [date, categories, eaten])

  // Кожна зміна одразу записується в історію — тож о 00:00 вчорашній день уже збережено.
  useEffect(() => saveDay(todayRecord), [todayRecord])

  const openSheet = (id: string) => {
    haptic.tap()
    setSelected(id)
    setSheetKey((k) => k + 1)
    requestAnimationFrame(() => setOpen(true))
  }

  const closeSheet = () => setOpen(false)

  const openHistory = () => {
    haptic.tap()
    setHistoryMounted(true)
    requestAnimationFrame(() => setHistoryOpen(true))
  }

  const openPortions = () => {
    haptic.tap()
    setPortionsMounted(true)
    requestAnimationFrame(() => setPortionsOpen(true))
  }

  // Підсвітка категорії, яку зараз видно: остання секція, чий верх уже під смугою кружечків.
  useEffect(() => {
    let raf = 0
    const update = () => {
      raf = 0
      const sections = document.querySelectorAll<HTMLElement>('.cat')
      let current: string | null = sections[0]?.id.replace('cat-', '') ?? null
      for (const el of sections) {
        if (el.getBoundingClientRect().top <= 160) current = el.id.replace('cat-', '')
        else break
      }
      setActiveCat(current)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [])

  // День виконано: усі категорії закриті. Легка вібрація лише в момент переходу.
  const complete = summary.closed === summary.total
  const wasComplete = useRef(complete)
  useEffect(() => {
    if (complete && !wasComplete.current) haptic.success()
    wasComplete.current = complete
  }, [complete])

  // Кнопка «Скинути день» потребує другого натиску протягом 3 секунд.
  useEffect(() => {
    if (!confirmReset) return
    const t = setTimeout(() => setConfirmReset(false), 3000)
    return () => clearTimeout(t)
  }, [confirmReset])

  return (
    <div className="screen">
      <header className="top">
        <div className="top-row">
          <div>
            <div className="top-date">{dateFmt.format(new Date(`${date}T12:00:00`))}</div>
            <h1>Раціон</h1>
          </div>
          <div className="top-actions">
            <button className="icon-btn" onClick={openHistory} aria-label="Історія">
              <ClockIcon />
            </button>
            <button className="icon-btn" onClick={openPortions} aria-label="Порції">
              <TuneIcon />
              {Object.keys(overrides).length > 0 && <span className="icon-btn-dot" />}
            </button>
          </div>
        </div>
        <div className={`summary${complete ? ' is-complete' : ''}`}>
          <div className="summary-item">
            <span className="summary-value">
              <AnimatedNumber value={summary.kcal} />
            </span>
            <span className="summary-label">ккал</span>
          </div>
          <div className="summary-item">
            <span className="summary-value">
              <AnimatedNumber value={summary.protein} format={(v) => fmtNum(v, 0)} />
            </span>
            <span className="summary-label">г білка</span>
          </div>
          <div className="summary-item">
            <span className="summary-value">
              {summary.closed}
              <span className="summary-of">/{summary.total}</span>
            </span>
            <span className="summary-label">категорій</span>
          </div>
        </div>
        <div className={`done${complete ? ' is-shown' : ''}`} aria-hidden={!complete}>
          <div className="done-inner">
            <span className="done-line" />
            <span className="done-text">День виконано</span>
            <span className="done-line" />
          </div>
        </div>
      </header>

      <div className="sticky">
        <CategoryChips categories={categories} eaten={eaten} active={activeCat} />
      </div>

      <main className="list">
        {categories.map((c) => {
          const used = categoryUsed(c, eaten)
          const closed = isClosed(used)
          const hiddenCount = c.products.filter((p) => !(eaten[p.id] > 0)).length
          // Закриту категорію згортаємо: лишаються тільки з'їдені продукти.
          const folded = closed && !expanded[c.id]
          return (
            <section key={c.id} id={`cat-${c.id}`} className="cat" style={catVars(c.color)}>
              <div className="cat-head">
                <span className="cat-title">
                  <span className="dot" />
                  Категорія {c.letter}
                </span>
                <span className={`cat-pct${closed ? ' is-done' : ''}`}>
                  {closed ? 'Готово' : used > 0 ? `${Math.round(used * 100)}% · лишилось ${100 - Math.round(used * 100)}%` : '0%'}
                </span>
              </div>
              <div className="cat-bar">
                <div style={{ width: `${Math.min(100, used * 100)}%` }} />
              </div>
              <div className="rows">
                {c.products.map((p) => {
                  const has = (eaten[p.id] ?? 0) > 0
                  return (
                    <div key={p.id} className={`fold${folded && !has ? '' : ' is-open'}`}>
                      <div className="fold-inner">
                        <div className="fold-pad">
                          <ProductRow
                            category={c}
                            product={p}
                            eaten={eaten[p.id] ?? 0}
                            avail={available(p, used)}
                            flash={flash?.id === p.id ? flash.n : 0}
                            onOpen={() => openSheet(p.id)}
                          />
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
              {closed && hiddenCount > 0 && (
                <button
                  className="fold-toggle"
                  onClick={() => {
                    haptic.select()
                    setExpanded((e) => ({ ...e, [c.id]: !e[c.id] }))
                  }}
                >
                  {folded ? `Показати всі продукти (${hiddenCount})` : 'Згорнути'}
                </button>
              )}
            </section>
          )
        })}

        <button
          className={`reset${confirmReset ? ' is-armed' : ''}`}
          onClick={() => {
            if (!confirmReset) {
              haptic.warning()
              setConfirmReset(true)
              return
            }
            resetDay()
            setConfirmReset(false)
            haptic.success()
          }}
        >
          {confirmReset ? 'Натисни ще раз, щоб скинути' : 'Скинути день'}
        </button>
        <p className="footnote">Раціон автоматично обнуляється о 00:00.</p>
      </main>

      {found && (
        <ProductSheet
          key={sheetKey}
          open={open}
          category={found.category}
          product={found.product}
          eaten={eaten[found.product.id] ?? 0}
          used={categoryUsed(found.category, eaten)}
          avail={available(found.product, categoryUsed(found.category, eaten))}
          onClose={closeSheet}
          onAdd={(amount) => {
            const p = found.product
            const before = eaten[p.id] ?? 0
            add(p.id, amount)
            setFlash({ id: p.id, n: Date.now() })
            haptic.success()
            closeSheet()
            showToast(`${p.name}: +${fmtAmount(amount, p.unit)} ${p.unit}`, () => setAmount(p.id, before))
          }}
          onSet={(amount) => {
            const p = found.product
            const before = eaten[p.id] ?? 0
            setAmount(p.id, amount)
            if (amount > 0) setFlash({ id: p.id, n: Date.now() })
            haptic.success()
            closeSheet()
            showToast(
              amount > 0 ? `${p.name}: тепер ${fmtAmount(amount, p.unit)} ${p.unit}` : `${p.name}: прибрано`,
              () => setAmount(p.id, before),
            )
          }}
          isCustom={overrides[found.product.id] !== undefined}
          onPortion={(v) => setPortion(found.product.id, v === originalPortion(found.product.id) ? null : v)}
          onRemove={() => {
            const p = found.product
            const before = eaten[p.id] ?? 0
            setAmount(p.id, 0)
            haptic.warning()
            closeSheet()
            showToast(`${p.name}: прибрано`, () => setAmount(p.id, before))
          }}
        />
      )}

      {portionsMounted && (
        <PortionsSheet
          open={portionsOpen}
          categories={categories}
          overrides={overrides}
          onSet={setPortion}
          onResetAll={resetAll}
          onClose={() => setPortionsOpen(false)}
        />
      )}

      {historyMounted && <DietHistorySheet open={historyOpen} today={todayRecord} onClose={() => setHistoryOpen(false)} />}

      {toastNode}
    </div>
  )
}
