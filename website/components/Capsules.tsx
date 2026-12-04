// The engines as glass capsules on the dark: a rainbow rim that slowly turns, a body in the engine's colour with an
// LED dot grid, the engine's logo lit in dots, a gloss that crosses the glass now and then, the engine's name, and a
// darker copy underneath for thickness. All CSS (globals.css, .cap-*); each capsule bobs gently and lifts on hover.
import type { CSSProperties } from 'react'
import { ENGINES } from '@/lib/site'

// Where each capsule lies in its box: left %, top %, turn. Three staggered rows that stay inside the panel.
const LAY: [number, number, number][] = [[3, 7, -8], [36, 4, 5], [66, 10, -4], [16, 37, 6], [50, 34, -7], [2, 66, -3], [34, 64, 7], [66, 60, -6]]

export function Capsules() {
  return (
    <div className="relative mx-auto h-[clamp(400px,44vw,640px)] w-full max-w-[720px] [--w:clamp(118px,12.5vw,196px)] max-lg:mb-10" aria-hidden="true">
      {ENGINES.map((e, n) => {
        const [x, y, r] = LAY[n]
        const logo = `url(/logos/${e.slug}.svg) center / contain no-repeat`
        return (
          <div key={e.slug} className="absolute animate-float" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${-n * 1.3}s`, animationDuration: `${7 + (n % 3)}s` }}>
            <div className="cap" style={{ '--c': e.body, '--i': n, rotate: `${r}deg` } as CSSProperties}>
              <span className="cap-floor" />
              <span className="cap-base" />
              <span className="cap-rim">
                <span className="cap-face">
                  <span className="cap-glow"><span className="cap-led" style={{ mask: logo, WebkitMask: logo }} /></span>
                  <span className="cap-label">{e.name}</span>
                  <span className="cap-num">{String(n + 1).padStart(2, '0')}</span>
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
