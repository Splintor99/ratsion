import type { Category, Product } from '../data/products'
import { fmtAmount, fmtNum, kcalFor, proteinFor } from '../lib/calc'
import { catVars } from '../lib/color'

interface Props {
  category: Category
  product: Product
  eaten: number
  avail: number
  flash: number // змінюється, коли продукт щойно додали — запускає підсвітку
  onOpen: () => void
}

/** Один продукт у списку: «з'їдено / можна всього» і ккал·білок. */
export function ProductRow({ category, product, eaten, avail, flash, onOpen }: Props) {
  const has = eaten > 0
  const total = eaten + avail
  const blocked = !has && avail <= 0
  // Для з'їденого показуємо, що вже з'їли; для решти — скільки дасть доступна порція.
  const shown = has ? eaten : avail

  return (
    <button className={`row${has ? ' row--eaten' : ''}${blocked ? ' row--blocked' : ''}`} style={catVars(category.color)} onClick={onOpen}>
      {flash > 0 && <span key={flash} className="row-flash" aria-hidden="true" />}
      <span className="badge">
        {category.letter}
      </span>
      <span className="row-main">
        <span className="row-name">
          {product.name}
          {product.note && <span className="row-note"> · {product.note}</span>}
        </span>
        <span className="row-sub">
          {Math.round(kcalFor(product, shown))} ккал · {fmtNum(proteinFor(product, shown))} г білка
        </span>
      </span>
      <span className="row-amount">
        <span className={has ? 'row-eaten' : undefined}>{fmtAmount(eaten, product.unit)}</span>
        <span className="row-total"> / {fmtAmount(total, product.unit)} {product.unit}</span>
      </span>
    </button>
  )
}
