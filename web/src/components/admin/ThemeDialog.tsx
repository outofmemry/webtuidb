// The theme browser of the settings (theme.name), the way Ghostty's theme list works: the themes on the left, and on
// the right a small database editor drawn in the theme under the cursor. Picking one only fills the settings form;
// nothing changes on the page until Settings is saved. The terminal UI has the same browser (internal/ui/theme_dialog.go).
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api, type Meta } from '../../utils/api'
import { Dialog } from '../shell/Dialogs'
import { onAccent, themeStyle } from '../../utils/theme'

export function ThemeDialog({ names, value, onPick, onClose }: { names: string[]; value: string; onPick: (name: string) => void; onClose: () => void }) {
  const [q, setQ] = useState(''), [cur, setCur] = useState(value)
  const shown = useMemo(() => { const f = q.trim().toLowerCase(); return f ? names.filter((n) => n.toLowerCase().includes(f)) : names }, [names, q])
  const list = useRef<HTMLUListElement>(null)
  useEffect(() => { list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }) }, [cur])
  const pick = (n: string) => { onPick(n); onClose() }
  const key = (e: React.KeyboardEvent) => {
    const i = shown.indexOf(cur), step = { ArrowDown: 1, ArrowUp: -1, PageDown: 10, PageUp: -10 }[e.key]
    if (step && shown.length) { e.preventDefault(); setCur(shown[Math.max(0, Math.min(shown.length - 1, (i < 0 ? -1 : i) + step))]) }
    else if (e.key === 'Enter' && shown.includes(cur)) { e.preventDefault(); pick(cur) }
  }
  return (
    <Dialog title="Themes" onClose={onClose} wide>
      <div className="grid grid-cols-[minmax(0,15rem)_minmax(0,1fr)] gap-4 h-[min(440px,calc(100vh-220px))] max-[760px]:grid-cols-1 max-[760px]:grid-rows-[minmax(0,1fr)_auto] max-[760px]:h-[calc(100vh-150px)]">
        <div className="flex flex-col min-h-0 gap-1.5">
          <input type="search" className="w-full" placeholder={`Filter ${names.length.toLocaleString()} themes`} aria-label="Filter themes" value={q} autoFocus
            role="combobox" aria-expanded aria-controls="theme-list" aria-activedescendant={shown.includes(cur) ? 'theme-' + cur : undefined}
            onChange={(e) => { setQ(e.target.value); const f = e.target.value.trim().toLowerCase(); const hit = names.find((n) => n.toLowerCase().includes(f)); if (f && hit) setCur(hit) }} onKeyDown={key} />
          <ul ref={list} id="theme-list" role="listbox" aria-label="Themes" className="flex-1 min-h-0 overflow-y-auto m-0 p-0 list-none font-mono text-[12.5px]">
            {shown.map((n) => (
              <li key={n} id={'theme-' + n} role="option" aria-selected={n === cur} className={`flex gap-2 px-2 py-[3px] rounded-[2px] cursor-pointer ${n === cur ? 'bg-raised text-ink' : 'text-ink-2 hover:text-ink'}`}
                onMouseEnter={() => setCur(n)} onClick={() => pick(n)}>
                <span className="flex-1 min-w-0 truncate">{n}</span>{n === value && <span className="text-ink-3">current</span>}
              </li>
            ))}
            {!shown.length && <li className="px-2 py-1 text-ink-3">No theme matches.</li>}
          </ul>
          <p className="m-0 text-ink-3 text-[11.5px]">↑↓ preview · Enter use · Esc back</p>
        </div>
        <ThemePreview name={cur} />
      </div>
    </Dialog>
  )
}

// ThemePreview draws a workspace in the theme named name: the top bar, the sidebar, tabs, a grid with a selected, an
// edited, an added and a deleted row and a NULL, a SQL statement in the editor's colours, and the status line.
function ThemePreview({ name }: { name: string }) {
  const t = useQuery({ queryKey: ['theme', name], queryFn: () => api<Meta['theme']>('GET', '/theme?name=' + encodeURIComponent(name)), staleTime: Infinity, placeholderData: keepPreviousData })
  const c = t.data?.Colors ?? {}
  const style = { ...themeStyle(t.data), ...(c.accent && { '--on-accent': onAccent(c.accent) }), '--sel-fg': c.sel_cell_fg || onAccent(c.cell_selection ?? '') || 'var(--ink)' } as CSSProperties
  const cell = 'px-2 py-[3px] truncate border-r border-b border-[color:var(--grid-line,var(--rule))]'
  const rows: [string, string, string | null, string][] = [
    ['1', 'Ann', 'ann@x.io', 'bg-[var(--cell-selection,color-mix(in_srgb,var(--accent)_12%,var(--canvas)))] text-[var(--sel-fg)]'],
    ['2', 'Bob', null, ''],
    ['3', 'Cleo', 'cleo@x.io', 'bg-[color-mix(in_srgb,var(--edit)_18%,transparent)]'],
    ['4', 'Dan', 'dan@x.io', 'bg-[color-mix(in_srgb,var(--new)_16%,transparent)]'],
    ['5', 'Eve', 'eve@x.io', 'bg-[color-mix(in_srgb,var(--del)_16%,transparent)] line-through text-del'],
  ]
  return (
    <figure className="m-0 flex flex-col min-h-0 min-w-0" aria-label={`Preview of ${name}`}>
      <div data-theme={t.data?.Name === 'light' ? 'light' : 'dark'} style={style} aria-hidden
        className="flex-1 min-h-0 flex flex-col overflow-hidden rounded-[3px] border border-rule-2 bg-[var(--window-bg,var(--canvas))] text-ink font-mono text-[12px] leading-[1.5] [color-scheme:inherit]">
        <div className="flex items-center gap-2 px-2.5 py-1.5 bg-[var(--tabs-bg,var(--panel))] border-b border-rule">
          <span className="px-2 rounded-[2px] bg-accent text-on-accent font-semibold">◆ shop</span>
          <span className="px-1.5 rounded-[2px] border border-[var(--c-green,#9ece6a)] text-[var(--c-green,#9ece6a)] text-[11px]">development</span>
          <span className="text-ink-3">localhost</span>
          <span className="ml-auto text-ink-2">History</span><span className="text-ink-2">Saved queries</span>
        </div>
        <div className="flex-1 min-h-0 grid grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)]">
          <div className="bg-[var(--sidebar-bg,var(--canvas))] border-r border-rule py-1.5 overflow-hidden">
            <div className="px-2.5 pb-1 text-ink-3">Tables</div>
            {['customers', 'orders', 'products', 'users'].map((n, i) => <div key={n} className={`px-2.5 truncate ${i === 0 ? 'bg-raised text-ink' : 'text-ink-2'}`}>▦ {n}</div>)}
            <div className="px-2.5 pt-2 pb-1 text-ink-3">Functions</div>
            <div className="px-2.5 text-ink-2">ƒ total()</div>
          </div>
          <div className="flex flex-col min-w-0 min-h-0">
            <div className="flex bg-[var(--tabs-bg,var(--panel))] border-b border-rule">
              <span className="px-3 py-1 border-b-2 border-accent bg-[var(--tab-active-bg,transparent)] text-ink">customers</span>
              <span className="px-3 py-1 text-ink-2">orders</span><span className="px-3 py-1 text-ink-2">SQL 1</span>
            </div>
            <div className="grid grid-cols-[2.5rem_minmax(0,1fr)_minmax(0,1.6fr)] bg-canvas">
              {['id', 'name', 'email'].map((h) => <div key={h} className={`${cell} bg-panel text-ink-2`}>{h}</div>)}
              {rows.map(([id, n, e, st]) => [id, n, e].map((v, i) => <div key={id + i} className={`${cell} ${st}`}>{v ?? <i className="text-ink-3">NULL</i>}</div>))}
            </div>
            <div className="flex-1 min-h-0 bg-[var(--editor-bg,var(--canvas))] border-t border-rule px-3 py-2 whitespace-pre overflow-hidden">
              <div><span className="text-[var(--syn-keyword)]">SELECT</span> name, email <span className="text-[var(--syn-keyword)]">FROM</span> customers</div>
              <div><span className="text-[var(--syn-keyword)]">WHERE</span> id {'>'} <span className="text-[var(--syn-number)]">42</span> <span className="text-[var(--syn-keyword)]">AND</span> <span className="text-[var(--syn-fn)]">lower</span>(name) = <span className="text-[var(--syn-string)]">'ann'</span></div>
              <div className="text-[var(--syn-comment)] italic">-- active customers</div>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3 px-2.5 py-1 bg-[var(--notification-bg,var(--panel))] border-t border-rule text-ink-2">
          <span className="px-1.5 rounded-[2px] bg-accent text-on-accent">DATA</span><span>5 rows</span>
          <span className="text-edit">1 edited</span><span className="text-new">✓ saved</span><span className="text-del">✗ error</span>
        </div>
      </div>
      <figcaption className="mt-1.5 text-ink-3 text-[11.5px] truncate">{t.isError ? `Could not load ${name}.` : name}</figcaption>
    </figure>
  )
}
