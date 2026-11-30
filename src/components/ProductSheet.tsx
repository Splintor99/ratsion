import { useState } from 'react'
import type { Category, Product } from '../data/products'
import { fmtAmount, fmtNum, kcalFor, proteinFor } from '../lib/calc'
import { catVars } from '../lib/color'
import { haptic } from '../lib/telegram'
import { Sheet } from './Sheet'

interface Props {
  open: boolean
  category: Category
  product: Product
  eaten: number
  used: number // яку частку категорії вже використано
  avail: number // скільки цього продукту ще можна додати
  onAdd: (amount: number) => void
  onSet: (amount: number) => void
  onRemove: () => void
  onClose: () => void
  isCustom: boolean // порцію змінено відносно програми
  onPortion: (value: number) => void
}

type Mode = 'add' | 'edit'

const QUICK = [0.25, 0.5, 0.75, 1]
const SLIDER_MAX = 1000

/** Шторка знизу: додати продукт або виправити вже з'їдену кількість. */
export function ProductSheet({ open, category, product, eaten, used, avail, onAdd, onSet, onRemove, onClose, isCustom, onPortion }: Props) {
  // Стан створюється заново при кожному відкритті (компонент монтується з новим key).
  // Якщо додати вже нічого не можна — одразу режим «Змінити».
  const initialMode: Mode = avail <= 0 && eaten > 0 ? 'edit' : 'add'
  const initialAmount = initialMode === 'edit' ? eaten : 0
  const [mode, setMode] = useState<Mode>(initialMode)
  const [amount, setAmount] = useState(initialAmount)
  const [text, setText] = useState(() => fmtAmount(initialAmount, product.unit))
  const [editPortion, setEditPortion] = useState(false)
  const [portionText, setPortionText] = useState('')

  const step = product.unit === 'шт' ? 0.5 : 1
  const has = eaten > 0
  // У режимі «Змінити» межа — все, що вже з'їдено, плюс те, що ще лишилось.
  const limit = mode === 'edit' ? eaten + avail : avail

  const switchMode = (m: Mode) => {
    if (m === mode) return
    haptic.select()
    const start = m === 'edit' ? eaten : 0
    setMode(m)
    setAmount(start)
    setText(fmtAmount(start, product.unit))
  }

  const apply = (value: number) => {
    const v = Math.max(0, Math.min(value, limit))
    setAmount(v)
    setText(fmtAmount(v, product.unit))
  }

  const onSlider = (raw: number) => {
    const v = (limit * raw) / SLIDER_MAX
    // Повзунок іде кроком одиниці, а в крайній правій точці дає рівно весь залишок.
    apply(raw >= SLIDER_MAX ? limit : Math.round(v / step) * step)
  }

  const onType = (value: string) => {
    const cleaned = value.replace(',', '.').replace(/[^\d.]/g, '')
    setText(value.replace(/[^\d,.]/g, ''))
    const n = parseFloat(cleaned)
    setAmount(Number.isFinite(n) ? Math.max(0, Math.min(n, limit)) : 0)
  }

  const quick = (q: number) => {
    haptic.select()
    apply(q === 1 ? limit : Math.round((limit * q) / step) * step)
  }

  const confirm = () => {
    // Якщо до межі лишилось менше пів кроку — беремо рівно межу (категорія закриється на 100%).
    const final = limit - amount < step / 2 ? limit : amount
    if (mode === 'add') {
      if (final > 0) onAdd(final)
    } else {
      onSet(final)
    }
  }

  const startPortionEdit = () => {
    haptic.tap()
    setPortionText(fmtAmount(product.portion, product.unit))
    setEditPortion(true)
  }

  const commitPortion = () => {
    setEditPortion(false)
    const n = parseFloat(portionText.replace(',', '.'))
    if (!Number.isFinite(n) || n <= 0 || Math.abs(n - product.portion) < 1e-9) return
    onPortion(n)
    haptic.success()
    // Межі змінились — починаємо вибір кількості заново.
    const start = mode === 'edit' ? eaten : 0
    setAmount(start)
    setText(fmtAmount(start, product.unit))
  }

  const typedTooMuch = parseFloat(text.replace(',', '.')) > limit + 1e-9

  const base = mode === 'edit' ? used - eaten / product.portion : used
  const usedAfter = Math.max(0, base + amount / product.portion)
  const pct = (x: number) => `${Math.max(0, Math.min(100, Math.round(x * 100)))}%`
  const sliderValue = limit > 0 ? Math.round((amount / limit) * SLIDER_MAX) : 0
  const delta = mode === 'edit' ? amount - eaten : amount
  const canAct = limit > 0
  const unchanged = mode === 'edit' && Math.abs(amount - eaten) < 1e-9
  const sign = delta >= 0 ? '+' : '−'

  return (
    <Sheet
      open={open}
      onClose={onClose}
      label={product.name}
      style={catVars(category.color)}
      head={
        <div className="sheet-head">
          <span className="badge badge--lg">{category.letter}</span>
          <div>
            <div className="sheet-title">{product.name}</div>
            {product.note && <div className="sheet-note">{product.note}</div>}
          </div>
        </div>
      }
    >
        <div className="stats">
          {editPortion ? (
            <label className="stat stat--edit">
              <span className="stat-label">Порція</span>
              <span className="stat-value">
                <input
                  autoFocus
                  inputMode={product.unit === 'шт' ? 'decimal' : 'numeric'}
                  value={portionText}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setPortionText(e.target.value.replace(/[^\d,.]/g, ''))}
                  onBlur={commitPortion}
                  onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
                  aria-label="Повна порція"
                />
                {product.unit}
              </span>
            </label>
          ) : (
            <button className="stat stat--btn" onClick={startPortionEdit} aria-label="Змінити повну порцію">
              <span className="stat-label">
                Порція
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />
                </svg>
              </span>
              <span className="stat-value">
                {fmtAmount(product.portion, product.unit)} {product.unit}
                {isCustom && <span className="custom-dot" />}
              </span>
            </button>
          )}
          <div className="stat">
            <span className="stat-label">{has ? 'З’їдено' : 'Доступно'}</span>
            <span className={`stat-value${has ? ' is-green' : ''}`}>
              {fmtAmount(has ? eaten : avail, product.unit)} {product.unit}
            </span>
          </div>
          <div className="stat">
            <span className="stat-label">Категорія {category.letter}</span>
            <span className="stat-value">{pct(used)}</span>
          </div>
        </div>

        {has && (
          <div className="segmented" data-mode={mode}>
            <span className="segmented-thumb" />
            <button className={mode === 'add' ? 'is-active' : ''} disabled={avail <= 0} onClick={() => switchMode('add')}>
              Додати ще
            </button>
            <button className={mode === 'edit' ? 'is-active' : ''} onClick={() => switchMode('edit')}>
              Змінити з’їдене
            </button>
          </div>
        )}

        {canAct ? (
          <div className="sheet-body" key={mode}>
            <div className="amount">
              <input
                className="amount-input"
                inputMode={product.unit === 'шт' ? 'decimal' : 'numeric'}
                value={text}
                onFocus={(e) => e.target.select()}
                onChange={(e) => onType(e.target.value)}
                onBlur={() => setText(fmtAmount(amount, product.unit))}
                aria-label="Кількість"
              />
              <span className="amount-unit">{product.unit}</span>
            </div>
            <div className={`amount-hint${typedTooMuch ? ' is-warn' : ''}`}>
              {typedTooMuch
                ? `Максимум ${fmtAmount(limit, product.unit)} ${product.unit}`
                : `${sign}${Math.round(Math.abs(kcalFor(product, delta)))} ккал · ${sign}${fmtNum(Math.abs(proteinFor(product, delta)))} г білка`}
            </div>

            <input
              type="range"
              className="slider"
              min={0}
              max={SLIDER_MAX}
              value={sliderValue}
              onChange={(e) => onSlider(Number(e.target.value))}
              style={{ ['--fill' as string]: `${(sliderValue / SLIDER_MAX) * 100}%` }}
              aria-label="Повзунок кількості"
            />

            <div className="quick">
              {QUICK.map((q) => (
                <button key={q} className="quick-btn" onClick={() => quick(q)}>
                  {q === 1 ? (mode === 'edit' ? 'Макс.' : 'Усе') : `${q * 100}%`}
                </button>
              ))}
            </div>

            <div className="catbar">
              <div className="catbar-track">
                {/* Яскрава частина — що лишиться точно, бліда — що додається або прибирається */}
                <div className="catbar-after" style={{ width: pct(Math.max(used, usedAfter)) }} />
                <div className="catbar-now" style={{ width: pct(Math.min(used, usedAfter)) }} />
              </div>
              <span className="catbar-label">
                {pct(used)} → <b>{pct(usedAfter)}</b>
              </span>
            </div>

            <div className="actions">
              {mode === 'edit' && (
                <button className="secondary danger" onClick={onRemove}>
                  Прибрати
                </button>
              )}
              <button className="primary" disabled={mode === 'add' ? amount <= 0 : unchanged} onClick={confirm}>
                {mode === 'add'
                  ? `Додати${amount > 0 ? ` ${fmtAmount(amount, product.unit)} ${product.unit}` : ''}`
                  : amount <= 0
                    ? 'Прибрати все'
                    : `Зберегти ${fmtAmount(amount, product.unit)} ${product.unit}`}
              </button>
            </div>
          </div>
        ) : (
          <div className="closed-msg">
            Категорію {category.letter} вже закрито на 100%.
            <br />
            Обери продукт з іншої категорії або зміни з’їдене в цій.
          </div>
        )}
    </Sheet>
  )
}
