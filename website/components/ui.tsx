'use client'
// Shared pieces: the logo, engine logos, pill buttons, two-tone leads, copyable commands, window
// frames, and Clip, a muted looping video that plays only while it is on screen.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { CheckGlyph, CopyGlyph, PauseGlyph, PlayGlyph } from './icons'
import { useFlash } from './app'

export function EngineLogo({ slug, color = 'currentColor', className = 'size-5', style }: { slug: string; color?: string; className?: string; style?: CSSProperties }) {
  const m = `url(/logos/${slug}.svg) center / contain no-repeat`
  return <span aria-hidden="true" className={`inline-block shrink-0 ${className}`} style={{ background: color, mask: m, WebkitMask: m, ...style }} />
}

export function Pill({ href, children, dark, onDark, className = '' }: { href: string; children: ReactNode; dark?: boolean; onDark?: boolean; className?: string }) {
  const look = dark ? 'bg-blue text-page hover:bg-[#93b4fa]' : onDark ? 'bg-white/8 text-moon hover:bg-white/14' : 'bg-white/8 text-ink hover:bg-white/14'
  return <a href={href} className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[16px] font-medium no-underline transition-colors ${look} ${className}`}>{children}</a>
}

// A heading sentence in ink, carried on by its explanation in grey.
export function Lead({ title, children, dark, className = '', as: H = 'h2' }: { title: ReactNode; children?: ReactNode; dark?: boolean; className?: string; as?: 'h2' | 'h3' }) {
  return (
    <H className={`m-0 text-[clamp(20px,1.75vw,25px)] font-medium leading-[1.32] tracking-[-.012em] ${dark ? 'text-moon-2' : 'text-ink-2'} ${className}`}>
      <span className={dark ? 'text-moon' : 'text-ink'}>{title}</span>{children ? <> {children}</> : null}
    </H>
  )
}

export function Feature({ icon, title, children, dark }: { icon: ReactNode; title: string; children: ReactNode; dark?: boolean }) {
  return (
    <div>
      <div className={`mb-4 ${dark ? 'text-moon' : 'text-ink'}`}>{icon}</div>
      <h3 className={`m-0 text-[15px] font-medium ${dark ? 'text-moon' : 'text-ink'}`}>{title}</h3>
      <p className={`m-0 mt-1.5 text-[15px] leading-[1.5] ${dark ? 'text-moon-2' : 'text-ink-2'}`}>{children}</p>
    </div>
  )
}

export function CopyLine({ text, dark, className = '' }: { text: string; dark?: boolean; className?: string }) {
  const flash = useFlash()
  const [done, setDone] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); flash('Copied'); setDone(true); setTimeout(() => setDone(false), 1400) } catch { flash('Copy failed: select the text instead') }
  }
  return (
    <div className={`flex max-w-full items-center gap-1 rounded-full py-1 pl-5 pr-1 font-mono text-[14px] ${dark ? 'bg-black/30 text-moon' : 'bg-white/7 text-ink'} ${className}`}>
      <code className="min-w-0 overflow-x-auto whitespace-nowrap py-1.5 [scrollbar-width:none]"><span className={dark ? 'text-moon-2' : 'text-ink-2'}>$ </span>{text}</code>
      <button type="button" onClick={copy} aria-label={`Copy ${text}`} className={`grid size-9 shrink-0 cursor-pointer place-items-center rounded-full transition-colors hover:bg-white/10`}>
        {done ? <CheckGlyph className="size-4 text-green" /> : <CopyGlyph />}
      </button>
    </div>
  )
}

// A browser window: traffic lights, an address, and whatever is inside.
export function Window({ url = '127.0.0.1:7788', children, className = '' }: { url?: string; children: ReactNode; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-[12px] shadow-[0_30px_80px_-20px_rgba(0,0,0,.8),0_0_0_1px_rgba(255,255,255,.08)] bg-night-2 ${className}`}>
      <div className={`flex h-9 items-center gap-2 px-3.5 border-b border-white/6`}>
        <i className="size-3 rounded-full bg-[#ff5f57]" /><i className="size-3 rounded-full bg-[#febc2e]" /><i className="size-3 rounded-full bg-[#28c840]" />
        <span className={`ml-4 rounded-md px-3 py-0.5 font-mono text-[11.5px] bg-white/6 text-moon-2`}>{url}</span>
      </div>
      {children}
    </div>
  )
}

// Plays while at least a quarter of it is visible; the button pauses it for good. Reduced motion: poster only, until asked.
export function Clip({ src, poster, label, className = '', videoClass = '', eager, button = 'bottom-4 right-4' }: { src: string; poster: string; label: string; className?: string; videoClass?: string; eager?: boolean; button?: string }) {
  const v = useRef<HTMLVideoElement>(null)
  const chose = useRef<boolean | null>(null)
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    const el = v.current!
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && chose.current !== false && (!still || chose.current)) el.play().catch(() => {})
      else if (!e.isIntersecting) el.pause()
    }, { threshold: 0.25 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const toggle = () => { const el = v.current!; chose.current = el.paused; if (el.paused) el.play().catch(() => {}); else el.pause() }
  return (
    <div className={`relative ${className}`}>
      <video
        ref={v} src={src} poster={poster} muted loop playsInline preload={eager ? 'auto' : 'metadata'} aria-label={label}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        className={`block size-full object-cover ${videoClass}`}
      />
      <button
        type="button" onClick={toggle} aria-label={playing ? `Pause: ${label}` : `Play: ${label}`}
        className={`absolute z-10 grid size-8 cursor-pointer place-items-center rounded-full bg-black/45 text-white backdrop-blur transition-opacity hover:bg-black/65 ${button}`}
      >
        {playing ? <PauseGlyph /> : <PlayGlyph className="size-3.5 translate-x-px" />}
      </button>
    </div>
  )
}
