// Тонка обгортка над Telegram WebApp API.
// Поза Telegram (звичайний браузер) усе працює, просто без хаптики й хмари.

interface CloudStorage {
  setItem(key: string, value: string, cb?: (err: unknown, ok?: boolean) => void): void
  getItem(key: string, cb: (err: unknown, value?: string) => void): void
  removeItem(key: string, cb?: (err: unknown, ok?: boolean) => void): void
}

interface TelegramWebApp {
  initData: string
  version: string
  colorScheme: 'light' | 'dark'
  ready(): void
  expand(): void
  isVersionAtLeast(v: string): boolean
  disableVerticalSwipes?(): void
  setHeaderColor?(color: string): void
  setBackgroundColor?(color: string): void
  setBottomBarColor?(color: string): void
  BackButton?: {
    show(): void
    hide(): void
    onClick(cb: () => void): void
    offClick(cb: () => void): void
  }
  CloudStorage?: CloudStorage
  HapticFeedback?: {
    impactOccurred(style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft'): void
    notificationOccurred(type: 'error' | 'success' | 'warning'): void
    selectionChanged(): void
  }
}

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp }
  }
}

/** WebApp, тільки якщо застосунок реально відкрито в Telegram. */
export function tg(): TelegramWebApp | null {
  const app = window.Telegram?.WebApp
  return app && app.initData ? app : null
}

export function initTelegram() {
  const app = tg()
  if (!app) return
  app.ready()
  app.expand()
  if (app.isVersionAtLeast('7.7')) app.disableVerticalSwipes?.()
  if (app.isVersionAtLeast('6.1')) {
    app.setHeaderColor?.('#0b0c10')
    app.setBackgroundColor?.('#0b0c10')
  }
  if (app.isVersionAtLeast('7.10')) app.setBottomBarColor?.('#0b0c10')
}

export const haptic = {
  tap: () => tg()?.HapticFeedback?.impactOccurred('light'),
  select: () => tg()?.HapticFeedback?.selectionChanged(),
  success: () => tg()?.HapticFeedback?.notificationOccurred('success'),
  warning: () => tg()?.HapticFeedback?.notificationOccurred('warning'),
}

export function cloud(): CloudStorage | null {
  const app = tg()
  return app && app.isVersionAtLeast('6.9') && app.CloudStorage ? app.CloudStorage : null
}

/** Показати системну кнопку «Назад» Telegram, поки відкрита шторка. Повертає функцію прибирання. */
export function bindBackButton(cb: () => void): () => void {
  const app = tg()
  const bb = app && app.isVersionAtLeast('6.1') ? app.BackButton : undefined
  if (!bb) return () => {}
  bb.onClick(cb)
  bb.show()
  return () => {
    bb.offClick(cb)
    bb.hide()
  }
}
