import { useId, useState } from "react"

export function Sparkline({
  points,
  max,
  label,
  format = (value: number) => String(Math.round(value)),
  className,
}: {
  points: number[]
  max?: number
  label: string
  format?: (value: number) => string
  className?: string
}) {
  const id = useId()
  const [hover, setHover] = useState<number | null>(null)

  const width = 160
  const height = 36
  const pad = 2

  if (points.length < 2) {
    return (
      <div
        className={`text-muted-foreground flex h-9 items-center text-xs ${className ?? ""}`}
        aria-label={`${label}: not enough history yet`}
      >
        collecting…
      </div>
    )
  }

  const ceiling = max ?? Math.max(...points, 1)
  const x = (index: number) => pad + (index * (width - pad * 2)) / (points.length - 1)
  const y = (value: number) => height - pad - (Math.min(value, ceiling) / ceiling) * (height - pad * 2)

  const line = points.map((value, index) => `${index === 0 ? "M" : "L"}${x(index)},${y(value)}`).join(" ")
  const area = `${line} L${x(points.length - 1)},${height} L${x(0)},${height} Z`
  const last = points.length - 1
  const at = hover ?? last

  return (
    <div className={`relative ${className ?? ""}`}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="text-chart-1 h-9 w-full"
        role="img"
        aria-label={`${label}, last ${points.length} samples, now ${format(points[last])}`}
        preserveAspectRatio="none"
        onPointerLeave={() => setHover(null)}
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect()
          const ratio = (event.clientX - box.left) / box.width
          setHover(Math.max(0, Math.min(last, Math.round(ratio * last))))
        }}
      >
        <defs>
          {/* The fill only says "this is the same series as the line", so it fades
              out rather than competing with it. */}
          <linearGradient id={`fade-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.18" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path d={area} fill={`url(#fade-${id})`} stroke="none" />
        <path
          d={line}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />

        {hover !== null && (
          <line
            x1={x(hover)}
            y1={pad}
            x2={x(hover)}
            y2={height - pad}
            stroke="currentColor"
            strokeWidth="1"
            strokeOpacity="0.35"
            vectorEffect="non-scaling-stroke"
          />
        )}

        <circle cx={x(at)} cy={y(points[at])} r="2.5" fill="currentColor" />
      </svg>

      {/* Text wears text tokens, never the series colour. */}
      <span className="text-muted-foreground pointer-events-none absolute end-0 top-0 text-[11px] tabular-nums">
        {format(points[at])}
      </span>
    </div>
  )
}
