import { useEffect, useState } from 'react'
import type { Category, Product } from '../data/products'
import { fmtAmount } from '../lib/calc'
import { haptic } from '../lib/telegram'
import { originalPortion } from '../lib/usePortions'
import { Sheet } from './Sheet'

interface Props {
  open: boolean
  categories: Category[]
  overrides: Record<string, number>
  onSet: (id: string, value: number | null) => void
  onResetAll: () => void
  onClose: () => void
}

/** Поле для однієї порції: зберігає значення, коли прибираєш фокус або тиснеш «Готово». */
function PortionInput({ product, onCommit }: { product: Product; onCommit: (v: number) => void }) {
  // Компонент перемонтовується (key), коли порція змінюється, тож початковий текст завжди актуальний.
  const [text, setText] = useState(fmtAmount(product.portion, product.unit))

  const commit = () => {
    const n = parseFloat(text.replace(',', '.'))
    if (Number.isFinite(n) && n > 0) {
      if (Math.abs(n - product.portion) > 1e-9) onCommit(n)
      else setText(fmtAmount(product.portion, product.unit))
    } else {
      setText(fmtAmount(product.portion, product.unit))
    }
  }

  return (
    <label className="pinput">
      <input
        inputMode={product.unit === 'шт' ? 'decimal' : 'numeric'}
        value={text}
        onFocus={(e) => e.target.select()}
        onChange={(e) => setText(e.target.value.replace(/[^\d,.]/g, ''))}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        aria-label={`Порція: ${product.name}`}
      />
      <span>{product.unit}</span>
    </label>
  )
}

export function PortionsSheet({ open, categories, overrides, onSet, onResetAll, onClose }: Props) {
  const [armed, setArmed] = useState(false)
  const changed = Object.keys(overrides).length

  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 3000)
    return () => clearTimeout(t)
  }, [armed])

  return (
    <Sheet
      open={open}
      onClose={onClose}
      label="Порції"
      tall
      head={
        <div className="portions-head">
          <div>
            <div className="sheet-title">Порції</div>
            <div className="sheet-note">Повна порція — це 100% категорії. Ккал і білок перерахуються самі.</div>
          </div>
          <button className="text-btn" onClick={onClose}>
            Готово
          </button>
        </div>
      }
    >
        {categories.map((c) => (
          <div key={c.id} className="pgroup">
            <div className="pgroup-title">
              <span className="dot" style={{ ['--c' as string]: c.color }} />
              Категорія {c.letter}
            </div>
            <div className="pgroup-list">
              {c.products.map((p) => {
                const isCustom = overrides[p.id] !== undefined
                const orig = originalPortion(p.id) ?? p.portion
                return (
                  <div key={p.id} className={`prow${isCustom ? ' is-custom' : ''}`}>
                    <div className="prow-main">
                      <span className="prow-name">{p.name}</span>
                      {isCustom && (
                        <button
                          className="prow-orig"
                          onClick={() => {
                            haptic.tap()
                            onSet(p.id, null)
                          }}
                        >
                          програма: {fmtAmount(orig, p.unit)} {p.unit} · повернути
                        </button>
                      )}
                    </div>
                    
                    <PortionInput
                      key={`${p.id}-${p.portion}`}
                      product={p}
                      onCommit={(v) => {
                        haptic.success()
                        onSet(p.id, Math.abs(v - orig) < 1e-9 ? null : v)
                      }}
                    />
                  </div>
                )
              })}
            </div>
          </div>
        ))}

        {changed > 0 && (
          <button
            className={`reset${armed ? ' is-armed' : ''}`}
            onClick={() => {
              if (!armed) {
                haptic.warning()
                setArmed(true)
                return
              }
              onResetAll()
              setArmed(false)
              haptic.success()
            }}
          >
            {armed ? 'Натисни ще раз для підтвердження' : `Повернути всі порції програми (${changed})`}
          </button>
        )}
    </Sheet>
  )
}
