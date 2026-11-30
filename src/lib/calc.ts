import type { Category, Product } from '../data/products'

// Скільки з'їдено кожного продукту за день: { productId: кількість }
export type Eaten = Record<string, number>

// Якщо категорію використано на 99,5% і більше — вважаємо її закритою.
// Так ми уникаємо бага оригіналу, коли через округлення лишалось «99%».
const CLOSE_THRESHOLD = 0.995

/** Частка категорії, яку вже використано (0…1+). */
export function categoryUsed(category: Category, eaten: Eaten): number {
  return category.products.reduce((sum, p) => sum + (eaten[p.id] ?? 0) / p.portion, 0)
}

export function isClosed(used: number): boolean {
  return used >= CLOSE_THRESHOLD
}

/** Скільки цього продукту ще можна з'їсти. */
export function available(product: Product, used: number): number {
  if (isClosed(used)) return 0
  return Math.max(0, (1 - used) * product.portion)
}

export function kcalFor(product: Product, amount: number): number {
  return (product.kcal * amount) / product.portion
}

export function proteinFor(product: Product, amount: number): number {
  return (product.protein * amount) / product.portion
}

/** Підсумок дня: ккал, білок, кількість закритих категорій. */
export function daySummary(categories: Category[], eaten: Eaten) {
  let kcal = 0
  let protein = 0
  let closed = 0
  for (const c of categories) {
    for (const p of c.products) {
      const x = eaten[p.id] ?? 0
      kcal += kcalFor(p, x)
      protein += proteinFor(p, x)
    }
    if (isClosed(categoryUsed(c, eaten))) closed++
  }
  return { kcal, protein, closed, total: categories.length }
}

/** Форматування кількості: грами цілими, штуки з точністю до 0,5. */
export function fmtAmount(value: number, unit: Product['unit']): string {
  if (unit === 'шт') {
    const v = Math.round(value * 2) / 2
    return String(v).replace('.', ',')
  }
  return String(Math.round(value))
}

export function fmtNum(value: number, digits = 1): string {
  const v = Number(value.toFixed(digits))
  return String(v).replace('.', ',')
}

/** Вага в кілограмах: до однієї цифри після коми (51,6). */
export function fmtKg(value: number): string {
  return fmtNum(Math.round(value * 10) / 10)
}

/** Українська множина: plural(5, ['вправа', 'вправи', 'вправ']) → «вправ». */
export function plural(n: number, forms: [string, string, string]): string {
  const m10 = n % 10
  const m100 = n % 100
  if (m10 === 1 && m100 !== 11) return forms[0]
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return forms[1]
  return forms[2]
}
