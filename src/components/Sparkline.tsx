import { useEffect, useId, useRef, useState } from 'react'

interface Props {
  values: number[]
  height: number
  dots?: boolean
}

/**
 * Тонкий золотий графік. Точки розставлені рівномірно (по порядку змін, а не по датах),
 * щоб навіть 2–3 зміни виглядали охайно. Малюємо в реальних пікселях — лінія не розтягується.
 */
export function Sparkline({ values, height, dots = true }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const gid = useId().replace(/:/g, '')

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setWidth(el.clientWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const pad = dots ? 6 : 2
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const pts = values.map((v, i) => {
    const x = values.length === 1 ? width / 2 : pad + (i * (width - pad * 2)) / (values.length - 1)
    const y = max === min ? height / 2 : pad + (1 - (v - min) / span) * (height - pad * 2)
    return [x, y] as const
  })
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const area = pts.length > 1 ? `${line} L${pts[pts.length - 1][0].toFixed(1)},${height} L${pts[0][0].toFixed(1)},${height} Z` : ''

  return (
    <div ref={ref} className="spark" style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} aria-hidden="true">
          <defs>
            <linearGradient id={`f${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#e0bf84" stopOpacity="0.22" />
              <stop offset="1" stopColor="#e0bf84" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`s${gid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#c89c5e" />
              <stop offset="1" stopColor="#efdcb1" />
            </linearGradient>
          </defs>
          {area && <path d={area} fill={`url(#f${gid})`} />}
          <path className="spark-line" d={line} fill="none" stroke={`url(#s${gid})`} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          {dots &&
            pts.map(([x, y], i) => {
              const last = i === pts.length - 1
              return <circle key={i} cx={x} cy={y} r={last ? 3.6 : 2.4} fill={last ? '#efdcb1' : '#14161a'} stroke="#e0bf84" strokeWidth="1.4" />
            })}
        </svg>
      )}
    </div>
  )
}
