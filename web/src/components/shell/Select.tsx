import { useImperativeHandle, useState, type CSSProperties, type Ref } from 'react'
import { Layer, MENU, at as place } from './Layer'
import { Icon } from './Icon'

// Select is the app's own drop-down: a caret button that opens the same popover menu the connection
// switcher uses, so nothing in the UI falls back to the browser's native widget. The menu is fixed to
// the viewport (and flips upward near the bottom), so a scrolling dialog never clips it. A long list (the themes) gets
// a filter box on top, as the terminal's picker has.
export type Opt = { value: string; label: string }
export type SelectHandle = { open: () => void }

const LIST = `${MENU} w-max min-w-[160px] max-w-[min(480px,calc(100vw-24px))] m-0`
const ITEM = 'menu-item'
const LONG = 20 // more options than this get the filter box

type Props = {
  value: string
  options: (string | Opt)[]
  onChange: (v: string) => void
  className?: string
  id?: string
  'aria-label'?: string
  title?: string
  disabled?: boolean
  ref?: Ref<SelectHandle>
}

export function Select({ value, options, onChange, className = '', id, title, disabled, ref, ...a }: Props) {
  const [at, setAt] = useState<CSSProperties | null>(null) // null = closed
  const [btn, setBtn] = useState<HTMLButtonElement | null>(null)
  const [q, setQ] = useState('')
  const long = options.length > LONG
  const open = () => {
    const r = btn?.getBoundingClientRect(); if (!r) return
    setQ('')
    setAt(place(r, { width: 160, height: Math.min(320, 26 * options.length + 12) + (long ? 34 : 0) }))
  }
  useImperativeHandle(ref, () => ({ open }))
  const opts = options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o))
  const cur = opts.find((o) => o.value === value)
  const t = q.trim().toLowerCase()
  const shown = t ? opts.filter((o) => o.label.toLowerCase().includes(t)) : opts
  const pick = (v: string) => { setAt(null); btn?.focus(); if (v !== value) onChange(v) } // focus back on the trigger, as Escape does
  const close = () => setAt(null)
  // arrows move between items, Escape closes; focus starts on the current item
  const onKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const items = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('[role^=menuitem]')]
    const i = items.indexOf(document.activeElement as HTMLButtonElement)
    if (e.target instanceof HTMLInputElement) { // the filter box keeps its keys, except these
      if (e.key === 'Enter' && shown[0]) pick(shown[0].value)
      else if (e.key === 'ArrowDown') items[0]?.focus()
      else if (e.key === 'Escape' || e.key === 'Tab') { close(); btn?.focus() }
      else return
    }
    else if (e.key === 'ArrowDown') items[(i + 1) % items.length]?.focus()
    else if (e.key === 'ArrowUp') items[(i - 1 + items.length) % items.length]?.focus()
    else if (e.key === 'Home') items[0]?.focus()
    else if (e.key === 'End') items[items.length - 1]?.focus()
    else if (e.key === 'Escape' || e.key === 'Tab') { close(); btn?.focus() }
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { // type the first letter to jump
      const k = e.key.toLowerCase(), from = i + 1
      const hit = [...items.slice(from), ...items.slice(0, from)].find((b) => (b.textContent ?? '').trim().toLowerCase().startsWith(k))
      if (!hit) return
      hit.focus()
    }
    else return
    e.preventDefault(); e.stopPropagation()
  }
  return (
    <>
      <button ref={setBtn} id={id} type="button" className={`inline-flex items-center gap-1.5 px-2 ${className}`} onClick={() => (at ? close() : open())} aria-haspopup="menu" aria-expanded={!!at} disabled={disabled} aria-label={a['aria-label']} title={title}>
        <span className="flex-1 min-w-0 truncate text-left">{cur?.label ?? value}</span><Icon n="caret" size={12} className="opacity-70" />
      </button>
      {at && (
        <Layer onClose={close}>
          <div className={LIST} style={at} role="menu" aria-label={a['aria-label']} onKeyDown={onKey}>
            {long && <div className="sticky -top-1.5 z-[1] -mx-1.5 -mt-1.5 mb-1 bg-panel p-1.5 pb-1"><input type="search" className="w-full" placeholder="Filter" aria-label="Filter" value={q} onChange={(e) => setQ(e.target.value)} autoFocus /></div>}
            {long && !shown.length && <div className="px-2 py-1 text-ink-3">Nothing matches “{q.trim()}”</div>}
            {!long && !opts.length && <div className="px-2 py-1 text-ink-3">No options</div>}
            {shown.map((o, i) => (
              <button key={o.value} type="button" role="menuitemradio" aria-checked={o.value === value} autoFocus={!long && (o.value === value || (!cur && i === 0))} ref={long && !t && o.value === value ? (el) => el?.scrollIntoView({ block: 'center' }) : undefined} className={`${ITEM} ${o.value === value ? 'btn-on' : ''}`} onClick={() => pick(o.value)}>
                <span className={`w-3 flex-none text-[10px] ${o.value === value ? 'text-accent' : 'opacity-0'}`} aria-hidden>●</span><span className="flex-1 min-w-0 truncate">{o.label}</span>
              </button>
            ))}
          </div>
        </Layer>
      )}
    </>
  )
}
