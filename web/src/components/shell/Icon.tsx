// Icon: the small stroke icons of the chrome, drawn as SVG so they stay crisp and the same weight at any size
// (the text glyphs they replace changed size and weight with the font). They take the colour of the text around them.
const PATHS = {
  x: 'M4 4l8 8M12 4l-8 8',
  caret: 'M4 6.5l4 4 4-4',
  more: 'M3.5 8h.01M8 8h.01M12.5 8h.01',
  plus: 'M8 3.5v9M3.5 8h9',
  refresh: 'M13 8a5 5 0 1 1-1.6-3.7M13 2.5v3h-3',
  star: 'M8 2.2l1.8 3.8 4.1.5-3 2.9.8 4.1L8 11.5 4.3 13.5l.8-4.1-3-2.9 4.1-.5z',
} as const

export type IconName = keyof typeof PATHS

export function Icon({ n, size = 14, className }: { n: IconName; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={n === 'more' ? 2.2 : 1.5} strokeLinecap="round" strokeLinejoin="round" className={`block flex-none pointer-events-none ${className ?? ''}`} aria-hidden>
      <path d={PATHS[n]} />
    </svg>
  )
}
