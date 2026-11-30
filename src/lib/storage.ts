import { cloud } from './telegram'

// Зберігаємо дані у двох місцях:
//  - localStorage — миттєво, щоб екран відкривався без затримки;
//  - Telegram CloudStorage — щоб дані були спільні для телефону й комп'ютера.
// При завантаженні беремо новішу версію (за полем updatedAt).

interface Stamped {
  updatedAt: number
}

function readLocal<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function writeLocal(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* сховище недоступне — просто працюємо в пам'яті */
  }
}

export function readCloud<T>(key: string): Promise<T | null> {
  const cs = cloud()
  if (!cs) return Promise.resolve(null)
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), 3000)
    cs.getItem(key, (err, value) => {
      clearTimeout(timer)
      if (err || !value) return resolve(null)
      try {
        resolve(JSON.parse(value) as T)
      } catch {
        resolve(null)
      }
    })
  })
}

export function loadLocal<T>(key: string): T | null {
  return readLocal<T>(key)
}

/** Записати лише локально (наприклад, коли підтягнули дані з хмари). */
export function saveLocalOnly(key: string, value: unknown) {
  writeLocal(key, value)
}

export function remove(key: string) {
  try {
    localStorage.removeItem(key)
  } catch {
    /* не критично */
  }
  clearTimeout(pending.get(key))
  cloud()?.removeItem(key)
}

/** Повертає хмарну версію, якщо вона новіша за локальну. */
export async function loadNewerFromCloud<T extends Stamped>(key: string, local: T | null): Promise<T | null> {
  const remote = await readCloud<T>(key)
  if (remote && (!local || remote.updatedAt > local.updatedAt)) {
    writeLocal(key, remote)
    return remote
  }
  return null
}

const pending = new Map<string, ReturnType<typeof setTimeout>>()

export function save(key: string, value: unknown) {
  writeLocal(key, value)
  // У хмару пишемо з невеликою затримкою, щоб не смикати її на кожен рух повзунка.
  const cs = cloud()
  if (!cs) return
  clearTimeout(pending.get(key))
  pending.set(
    key,
    setTimeout(() => cs.setItem(key, JSON.stringify(value)), 400),
  )
}
