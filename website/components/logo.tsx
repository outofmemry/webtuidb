'use client'
// The project's logo, drawn from the same geometry and colours as web/public/favicon.svg (the app's favicon), so
// it can move. live: the two frames draw themselves in and the cursor then blinks, as a terminal's would.
// layers: two plates under the tile, like disks in a database, the way the hero shows an app icon.
import { useId } from 'react'

const FRAMES = [
  'M338 106H150Q106 106 106 150V362Q106 406 150 406H362Q406 406 406 362V186',
  'M166 316V198Q166 166 198 166H314Q346 166 346 198V314Q346 346 314 346H226',
]

export function Brand({ size = 64, live = false, layers = false, className = '' }: { size?: number; live?: boolean; layers?: boolean; className?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <span className={`relative inline-block shrink-0 ${className}`} style={{ width: size, height: size + (layers ? size * 0.2 : 0) }} aria-hidden="true">
      {layers && [2, 1].map((n) => (
        <span
          key={n}
          className="absolute inset-x-0 top-0 rounded-[21.9%]"
          style={{
            height: size,
            transform: `translateY(${n * size * 0.1}px) scale(${1 - n * 0.07})`,
            background: n === 2 ? 'linear-gradient(160deg,#41588f,#26335f)' : 'linear-gradient(160deg,#6681c4,#3b5190)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,.22), 0 14px 28px -10px rgba(0,0,0,.7)',
          }}
        />
      ))}
      <svg viewBox="0 0 512 512" width={size} height={size} className={`absolute left-0 top-0 ${live ? 'logo-live' : ''} ${size >= 40 ? 'drop-shadow-[0_18px_30px_rgba(88,117,178,.45)]' : ''}`}>
        <defs>
          <linearGradient id={`${id}b`} x1={0} y1={0} x2={1} y2={1}><stop offset={0} stopColor="#97b6f9" /><stop offset={1} stopColor="#5875b2" /></linearGradient>
          <linearGradient id={`${id}e`} x1={0} y1={0} x2={0} y2={1}><stop offset={0} stopColor="#fff" /><stop offset={1} stopColor="#fff" stopOpacity={0.72} /></linearGradient>
        </defs>
        <rect width={512} height={512} rx={112} fill={`url(#${id}b)`} />
        <g fill="none" stroke={`url(#${id}e)`} strokeWidth={46} strokeLinecap="round" strokeLinejoin="round">
          {FRAMES.map((d) => <path key={d} d={d} pathLength={1} className="logo-frame" />)}
        </g>
        <rect x={232} y={222} width={48} height={68} rx={8} fill={`url(#${id}e)`} className="logo-cursor" />
      </svg>
    </span>
  )
}
