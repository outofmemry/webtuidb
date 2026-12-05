// The engines as glass capsules on the dark: a rainbow rim that slowly turns, a body in the engine's colour with an
// LED dot grid, the engine's logo lit in dots, a gloss that crosses the glass now and then, the engine's name, and a
// darker copy underneath for thickness. All CSS (globals.css, .cap-*); each capsule bobs gently and lifts on hover.
// They lie in a band from the top left to the bottom right of the card, past its edges and over each other, leaving
// the bottom left open for the copy.
import type { CSSProperties } from 'react'
import { ENGINES } from '@/lib/site'

// left %, top %, turn: rows of 6, 6, 4, 3, 2, each row starting further right so the band runs diagonally.
const LAY: [number, number, number][] = [
  [-5, -6, -16], [12, 2, 11], [29, -9, -7], [46, -2, 15], [63, -9, -12], [80, 0, 9],
  [2, 16, 13], [19, 20, -11], [36, 17, 7], [53, 23, -15], [70, 15, 12], [87, 22, -9],
  [45, 42, -13], [62, 47, 10], [79, 39, -7], [96, 45, 15],
  [54, 65, 11], [71, 70, -14], [88, 63, 8],
  [63, 87, -10], [82, 91, 13],
]

export function Capsules() {
  return (
    <div className="pointer-events-none relative z-0 h-[96vw] overflow-hidden [--w:24vw] sm:h-[74vw] sm:[--w:18.5vw] lg:absolute lg:inset-0 lg:h-auto lg:[--w:clamp(118px,13.2vw,204px)]" aria-hidden="true">
      {ENGINES.map((e, n) => {
        const [x, y, r] = LAY[n]
        const logo = `url(/logos/${e.slug}.svg) center / contain no-repeat`
        return (
          <div key={e.name} className="pointer-events-auto absolute animate-float" style={{ left: `${x}%`, top: `${y}%`, zIndex: Math.round(y) + 20, animationDelay: `${-n * 1.3}s`, animationDuration: `${7 + (n % 3)}s` }}>
            <div className="cap" style={{ '--c': e.body, '--i': n, rotate: `${r}deg` } as CSSProperties}>
              <span className="cap-floor" />
              <span className="cap-base" />
              <span className="cap-rim">
                <span className="cap-face">
                  <span className="cap-glow">{e.slug ? <span className="cap-led" style={{ mask: logo, WebkitMask: logo }} /> : <span className="cap-led-text">{e.mark}</span>}</span>
                  <span className="cap-label">{e.name}</span>
                  <span className="cap-num max-lg:hidden">{String(n + 1).padStart(2, '0')}</span>
                  <i className="cap-shine cap-shine-l" /><i className="cap-shine cap-shine-r" />
                </span>
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
