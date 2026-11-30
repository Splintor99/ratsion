import type { CSSProperties } from 'react'

/** HEX → rgba з потрібною прозорістю. */
export function tint(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

/** CSS-змінні з відтінками кольору категорії: --c, --c-08 … --c-30. */
export function catVars(color: string): CSSProperties {
  return {
    ['--c' as string]: color,
    ['--c-08' as string]: tint(color, 0.08),
    ['--c-14' as string]: tint(color, 0.14),
    ['--c-22' as string]: tint(color, 0.22),
    ['--c-30' as string]: tint(color, 0.3),
  }
}
