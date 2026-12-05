// Tab menu: a small context menu of labelled actions. A long menu folds related entries into flyout submenus
// (Copy & paste, View, Export & import, Organize), so a right-click does not fill the screen. The labels and their
// order stay the ones in internal/menus, which the terminal UI shares; only the web groups them.
import { useEffect, useRef, useState } from 'react'
import { Layer, MENU, atPoint } from './Layer'
import { Icon } from './Icon'

type Item = [string, () => void, string?]
type Entry = { item: Item } | { group: string; items: Item[] } | 'sep'

const LONG = 10 // menus with more entries than this fold into groups
// a label that starts like one of these joins that group; a group of one stays a plain entry
const RULES: [string, RegExp][] = [
  ['copy', /^(Copy|Paste)\b/],
  ['export', /^(Export|Import)\b/],
  ['view', /^(Hide this column|Show all columns|Sort by|Row limit|Count rows)/],
  ['organize', /^(Pin \/ unpin|Mark \/ unmark|Add to group|Diagram|Set colou?r)/],
]
const TITLES: Record<string, (l: Item[]) => string> = {
  copy: (l) => (l.some(([t]) => t.startsWith('Paste')) ? 'Copy & paste' : 'Copy'),
  export: () => 'Export & import',
  view: () => 'View',
  organize: () => 'Organize',
}

export function fold(items: Item[]): Entry[] {
  if (items.length <= LONG) return items.map((it) => (it[0] === '-' ? 'sep' : { item: it }))
  const byKey = new Map<string, Item[]>()
  for (const it of items) { const r = RULES.find(([, re]) => re.test(it[0])); if (r) byKey.set(r[0], [...(byKey.get(r[0]) ?? []), it]) }
  const out: Entry[] = [], placed = new Set<string>()
  for (const it of items) {
    if (it[0] === '-') { if (out.length && out[out.length - 1] !== 'sep') out.push('sep'); continue }
    const r = RULES.find(([, re]) => re.test(it[0])), list = r && byKey.get(r[0])
    if (!r || !list || list.length < 2) { out.push({ item: it }); continue }
    if (placed.has(r[0])) continue
    placed.add(r[0]); out.push({ group: TITLES[r[0]](list), items: list })
  }
  while (out[out.length - 1] === 'sep') out.pop()
  return out
}

const danger = (text: string) => (/^(Delete|Drop|Truncate|Close all)/.test(text) ? 'btn-danger' : '')

// items: [label, run, why]; a third entry greys the item and shows it as the tooltip. "-" is a separator.
export function TabMenu({ x, y, items, onClose, label = 'Menu' }: { x: number; y: number; items: Item[]; onClose: () => void; label?: string }) {
  const entries = fold(items)
  const [sub, setSub] = useState<{ i: number; left: number; top: number } | null>(null)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => { // the focus goes back to where it was when the menu closes
    const was = document.activeElement as HTMLElement | null
    return () => { if (was && document.contains(was)) was.focus() }
  }, [])
  const hover = useRef<number | undefined>(undefined) // a short delay, so a pointer crossing a group on its way elsewhere opens nothing
  useEffect(() => () => clearTimeout(hover.current), [])
  const run = (fn: () => void) => { onClose(); fn() }
  const openSub = (i: number, el: HTMLElement, focus = false) => {
    const r = el.getBoundingClientRect(), n = (entries[i] as { items: Item[] }).items.length, w = 250
    const left = r.right + 2 + w > window.innerWidth ? Math.max(4, r.left - w - 2) : r.right + 2
    setSub({ i, left, top: Math.max(4, Math.min(r.top - 6, window.innerHeight - (30 * n + 16) - 8)) })
    if (focus) setTimeout(() => document.querySelector<HTMLElement>('[data-submenu] [role=menuitem]:not(:disabled)')?.focus())
  }
  const nav = (e: React.KeyboardEvent<HTMLDivElement>, scope: HTMLElement) => {
    const l = [...scope.querySelectorAll<HTMLButtonElement>('[role=menuitem]:not(:disabled)')], i = l.indexOf(document.activeElement as HTMLButtonElement)
    if (e.key === 'ArrowDown') l[(i + 1) % l.length]?.focus()
    else if (e.key === 'ArrowUp') l[(i - 1 + l.length) % l.length]?.focus()
    else if (e.key === 'Home') l[0]?.focus()
    else if (e.key === 'End') l[l.length - 1]?.focus()
    else return false
    e.preventDefault(); e.stopPropagation(); return true
  }
  const row = (it: Item, key: string | number, autoFocus = false) => (
    <button key={key} role="menuitem" autoFocus={autoFocus} disabled={!!it[2]} title={it[2]} className={`menu-item ${danger(it[0])}`} onMouseEnter={() => setSub(null)} onClick={() => run(it[1])}>{it[0]}</button>
  )
  const subEntry = sub ? (entries[sub.i] as { group: string; items: Item[] }) : null
  return (
    <Layer onClose={onClose}>
      <div ref={root} className={`${MENU} min-w-[200px]`} style={atPoint(x, y, { height: 30 * entries.length + 16 })} role="menu" aria-label={label}
        onKeyDown={(e) => {
          if (nav(e, e.currentTarget)) return
          const g = (document.activeElement as HTMLElement | null)?.dataset.group
          if (g !== undefined && (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); openSub(Number(g), document.activeElement as HTMLElement, true) }
          else if (e.key === 'Escape' || e.key === 'Tab') { onClose(); e.preventDefault(); e.stopPropagation() }
        }}>
        {entries.map((en, i) => en === 'sep' ? <hr key={i} className="border-t border-rule my-1" />
          : 'group' in en ? (
            <button key={'g' + en.group} role="menuitem" data-group={i} aria-haspopup="menu" aria-expanded={sub?.i === i} autoFocus={i === 0}
              className={`menu-item ${sub?.i === i ? 'bg-raised' : ''}`} onMouseEnter={(e) => { const el = e.currentTarget; clearTimeout(hover.current); hover.current = window.setTimeout(() => openSub(i, el), 150) }} onMouseLeave={() => clearTimeout(hover.current)} onClick={(e) => openSub(i, e.currentTarget, true)}>
              <span className="flex-1">{en.group}</span><Icon n="caret" size={12} className="-rotate-90 text-ink-2" />
            </button>
          ) : row(en.item, en.item[0], i === 0))}
      </div>
      {sub && subEntry && (
        <div data-submenu className={`${MENU} min-w-[220px] !z-[72]`} style={{ left: sub.left, top: sub.top, maxHeight: 'calc(100vh - 8px)' }} role="menu" aria-label={subEntry.group}
          onKeyDown={(e) => {
            if (nav(e, e.currentTarget)) return
            if (e.key === 'ArrowLeft' || e.key === 'Escape') { // back to the entry that opened it; the menu itself stays
              e.preventDefault(); e.stopPropagation(); setSub(null)
              root.current?.querySelector<HTMLElement>(`[data-group="${sub.i}"]`)?.focus()
            } else if (e.key === 'Tab') { onClose(); e.preventDefault(); e.stopPropagation() }
          }}>
          {subEntry.items.map((it) => row(it, it[0]))}
        </div>
      )}
    </Layer>
  )
}
