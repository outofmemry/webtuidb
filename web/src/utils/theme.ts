import type { Meta } from './api'

// config [theme.colors] keys and the CSS variables they set; the syntax keys reach the SQL editor through cmtheme.ts.
const VARS: Record<string, string[]> = { accent: ['--accent'], error: ['--del'], ok: ['--new'], warn: ['--edit'], dim: ['--ink-2'], border: ['--rule-2'], selection: ['--raised'], keyword: ['--syn-keyword'], string: ['--syn-string'], number: ['--syn-number'], comment: ['--syn-comment'],
  // the surfaces TablePlus themes; each falls back to the palette when unset (styles.css reads var(--x, fallback))
  // a Ghostty theme also sets the text and the page surfaces (the server adds canvas, panel, rule and faint for it)
  fg: ['--ink'], canvas: ['--canvas'], panel: ['--panel'], rule: ['--rule'], faint: ['--ink-3'], syn_fn: ['--syn-fn'], syn_type: ['--syn-type'],
  editor_bg: ['--editor-bg'], window_bg: ['--window-bg'], sidebar_bg: ['--sidebar-bg'], tabs_bg: ['--tabs-bg'], tab_active_bg: ['--tab-active-bg'], notification_bg: ['--notification-bg'], grid_line: ['--grid-line'], cell_selection: ['--cell-selection'] }

// PRESETS are the colours offered for a connection, a tag or a sidebar item (config.ColorPresets), stored as these
// codes. A stored preset follows the theme: themed() draws it with the theme's colour of that name (--c-<name>).
export const PRESETS: [string, string][] = [['red', '#f7768e'], ['orange', '#ff9e64'], ['amber', '#e0af68'], ['green', '#9ece6a'], ['teal', '#73daca'],
  ['cyan', '#7dcfff'], ['blue', '#7aa2f7'], ['purple', '#bb9af7'], ['pink', '#f5a3c7'], ['grey', '#a9b1d6']]
const ALIAS: Record<string, string> = { '#4fc4a0': 'teal', '#ff9a5c': 'orange', gray: 'grey', yellow: 'amber', magenta: 'purple', violet: 'purple' }
export function presetName(c?: string): string | undefined {
  const v = c?.trim().toLowerCase(); if (!v) return undefined
  return ALIAS[v] ?? PRESETS.find(([n, hex]) => v === n || v === hex)?.[0]
}
/** themed is c as CSS: a preset becomes the theme's colour of that name (falling back to the preset's code). */
export function themed(c?: string): string | undefined {
  const n = presetName(c)
  return n ? `var(--c-${n}, ${PRESETS.find((p) => p[0] === n)![1]})` : c || undefined
}
/** themedHex is themed() as the code the page draws now, for working out a readable text colour on it. */
export function themedHex(c?: string): string | undefined {
  const n = presetName(c)
  return (n && getComputedStyle(document.documentElement).getPropertyValue(`--c-${n}`).trim()) || c || undefined
}

/** onAccent is a text colour readable on the colour hex (#rrggbb): near-black on a light one, near-white on a dark one. */
export function onAccent(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return undefined
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.45 ? '#1e1f23' : '#f6f5f1'
}

// applyTheme sets data-theme from theme.name (the server resolves named palettes to dark | light | auto; auto follows
// prefers-color-scheme), the colour overrides, and the [web] font size and line height on the root.
export function applyTheme(t: Meta['theme'] | undefined, web?: Meta['web']) {
  const root = document.documentElement
  if (t?.Name === 'light' || t?.Name === 'dark') root.dataset.theme = t.Name
  else delete root.dataset.theme
  for (const [k, vars] of Object.entries(VARS)) {
    const v = t?.Colors?.[k]
    for (const name of vars) v ? root.style.setProperty(name, v) : root.style.removeProperty(name)
  }
  for (const [n] of PRESETS) { const v = t?.Colors?.['color.' + n]; v ? root.style.setProperty('--c-' + n, v) : root.style.removeProperty('--c-' + n) }
  // grid_line and cell_selection are applied by an attribute, so the stylesheet only overrides the grid when the theme sets them
  // a selected cell is painted cell_selection, often the bright accent: its text takes the colour readable on it
  const selFg = t?.Colors?.sel_cell_fg || onAccent(t?.Colors?.cell_selection ?? '')
  selFg ? root.style.setProperty('--cell-selection-fg', selFg) : root.style.removeProperty('--cell-selection-fg')
  for (const [k, attr] of [['grid_line', 'data-grid-line'], ['cell_selection', 'data-cell-selection']] as const) t?.Colors?.[k] ? root.setAttribute(attr, '') : root.removeAttribute(attr)
  root.classList.toggle('scrollbars-auto', !!web?.autoHideScrollbars)
  web?.fontSize ? root.style.setProperty('--fs', web.fontSize + 'px') : root.style.removeProperty('--fs')
  web?.lineHeight ? root.style.setProperty('--lh', web.lineHeight) : root.style.removeProperty('--lh')
}

const OWN = new Set(['--editor-bg', '--window-bg', '--sidebar-bg', '--tabs-bg', '--tab-active-bg', '--notification-bg', '--grid-line', '--cell-selection'])
/** themeStyle is a theme's colours as CSS variables, for drawing a part of the page in another theme (the theme
 *  browser's preview); put it on an element with data-theme set to the theme's dark | light. */
export function themeStyle(t: Meta['theme'] | undefined): Record<string, string> {
  const out: Record<string, string> = {}
  // a colour the theme leaves unset is the stylesheet's for that data-theme; the surfaces the stylesheet has no value
  // for are reset (initial), so they do not inherit the page's own theme
  for (const [k, vars] of Object.entries(VARS)) { const v = t?.Colors?.[k]; for (const n of vars) if (v || OWN.has(n)) out[n] = v || 'initial' }
  for (const [n] of PRESETS) out['--c-' + n] = t?.Colors?.['color.' + n] || 'initial'
  return out
}

// Desktop notification when a backup / import finishes; the permission is asked at the start (a user gesture).
export const notifyCfg = { on: false }
export function askNotify() { if (notifyCfg.on && typeof Notification !== 'undefined' && Notification.permission === 'default') Notification.requestPermission().catch(() => {}) }
export function desktopNotify(title: string, body = '') {
  if (notifyCfg.on && typeof Notification !== 'undefined' && Notification.permission === 'granted') { try { new Notification(title, { body }) } catch { /* not allowed here */ } }
}
