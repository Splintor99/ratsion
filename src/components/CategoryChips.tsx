import type { Category } from '../data/products'
import { categoryUsed, isClosed, type Eaten } from '../lib/calc'
import { catVars } from '../lib/color'
import { haptic } from '../lib/telegram'
import { CheckIcon } from './icons'

const R = 19.5
const C = 2 * Math.PI * R

/** Рядок кружечків А–Ж: прогрес кожної категорії, натиск — перехід до неї. */
export function CategoryChips({ categories, eaten, active }: { categories: Category[]; eaten: Eaten; active: string | null }) {
  const jump = (id: string) => {
    haptic.select()
    document.getElementById(`cat-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="chips">
      {categories.map((c) => {
        const used = Math.min(categoryUsed(c, eaten), 1)
        const closed = isClosed(used)
        return (
          <button key={c.id} className={`chip${closed ? ' is-closed' : ''}${active === c.id ? ' is-active' : ''}`} style={catVars(c.color)} onClick={() => jump(c.id)} aria-label={`Категорія ${c.letter}`}>
            <svg width="44" height="44" viewBox="0 0 44 44">
              <circle cx="22" cy="22" r={R} className="chip-track" />
              <circle
                cx="22"
                cy="22"
                r={R}
                className="chip-progress"
                strokeDasharray={C}
                strokeDashoffset={C * (1 - (closed ? 1 : used))}
              />
            </svg>
            <span className="chip-letter">
              {closed ? <CheckIcon /> : c.letter}
            </span>
          </button>
        )
      })}
    </div>
  )
}
