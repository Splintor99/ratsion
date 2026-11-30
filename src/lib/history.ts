import type { Category } from '../data/products'
import { categoryUsed, isClosed, kcalFor, proteinFor, type Eaten } from './calc'
import { loadLocal, readCloud, remove, save, saveLocalOnly } from './storage'

// Історія раціону: окремий ключ на кожен день (CloudStorage дає 4096 символів на значення)
// і список дат-індекс. Зберігаємо «знімок» дня з назвами, грамами, ккал і білком,
// щоб історія не змінювалась, якщо пізніше поміняти порції.

const INDEX_KEY = 'diet_days'
const KEEP_DAYS = 90
const dayKey = (date: string) => `day_${date}`

export interface DayItem {
  id: string
  name: string
  cat: string // id категорії
  letter: string
  amount: number
  unit: string
  kcal: number
  protein: number
}

export interface DayRecord {
  date: string
  items: DayItem[]
  kcal: number
  protein: number
  closed: string[] // id закритих категорій
  updatedAt: number
}

interface DayIndex {
  dates: string[] // від нових до старих
  updatedAt: number
}

const r1 = (x: number) => Math.round(x * 10) / 10

/** Знімок дня з поточного стану. */
export function snapshot(date: string, categories: Category[], eaten: Eaten): DayRecord {
  const items: DayItem[] = []
  const closed: string[] = []
  let kcal = 0
  let protein = 0
  for (const c of categories) {
    for (const p of c.products) {
      const amount = eaten[p.id] ?? 0
      if (amount <= 0) continue
      const k = kcalFor(p, amount)
      const pr = proteinFor(p, amount)
      kcal += k
      protein += pr
      items.push({ id: p.id, name: p.name, cat: c.id, letter: c.letter, amount: r1(amount), unit: p.unit, kcal: Math.round(k), protein: r1(pr) })
    }
    if (isClosed(categoryUsed(c, eaten))) closed.push(c.id)
  }
  return { date, items, kcal: Math.round(kcal), protein: r1(protein), closed, updatedAt: Date.now() }
}

function readIndex(): DayIndex {
  return loadLocal<DayIndex>(INDEX_KEY) ?? { dates: [], updatedAt: 0 }
}

// Перед першим записом індексу зливаємо його з хмарною копією,
// щоб на новому пристрої не затерти дні, збережені з іншого.
let synced: Promise<void> | null = null
function ensureSynced(): Promise<void> {
  if (!synced) {
    synced = readCloud<DayIndex>(INDEX_KEY).then((remote) => {
      if (!remote) return
      const local = readIndex()
      const dates = [...new Set([...local.dates, ...remote.dates])].sort((a, b) => b.localeCompare(a)).slice(0, KEEP_DAYS)
      saveLocalOnly(INDEX_KEY, { dates, updatedAt: Date.now() })
    })
  }
  return synced
}

/** Зберегти день (або прибрати, якщо в ньому нічого не з'їдено). */
export function saveDay(record: DayRecord) {
  if (record.items.length > 0) save(dayKey(record.date), record)

  ensureSynced().then(() => {
    const index = readIndex()
    const has = index.dates.includes(record.date)
    if (record.items.length === 0) {
      if (!has) return
      remove(dayKey(record.date))
      save(INDEX_KEY, { dates: index.dates.filter((d) => d !== record.date), updatedAt: Date.now() })
      return
    }
    if (has) return
    const dates = [record.date, ...index.dates].sort((a, b) => b.localeCompare(a))
    for (const old of dates.slice(KEEP_DAYS)) remove(dayKey(old))
    save(INDEX_KEY, { dates: dates.slice(0, KEEP_DAYS), updatedAt: Date.now() })
  })
}

/** Усі збережені дні: спершу локальні, потім догружаємо з хмари те, чого бракує. */
export async function loadDays(): Promise<DayRecord[]> {
  await ensureSynced()
  const { dates } = readIndex()

  const records = await Promise.all(
    dates.map(async (d) => {
      const own = loadLocal<DayRecord>(dayKey(d))
      if (own) return own
      const fromCloud = await readCloud<DayRecord>(dayKey(d))
      if (fromCloud) saveLocalOnly(dayKey(d), fromCloud)
      return fromCloud
    }),
  )
  return records.filter((r): r is DayRecord => !!r)
}
