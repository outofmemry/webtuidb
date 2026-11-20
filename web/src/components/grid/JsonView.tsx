// JsonView: documents pretty-printed and coloured (keys, strings, numbers, true/false/null), one block per document.
// Each document is one escaped HTML string, so a page of hundreds of documents is a few hundred nodes, not tens of thousands.
import { useMemo } from 'react'

const TOKEN = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g

// Same colours as the Tree view: keys dim, strings green, numbers / true / false / null amber.
// indent: pretty-print with that many spaces; null keeps the text as it is (grid cells).
export function colour(doc: string, indent: number | null = 2): string {
  let text = doc
  if (indent !== null) { try { text = JSON.stringify(JSON.parse(doc), null, indent) } catch { /* not JSON: shown as it is */ } }
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(TOKEN, (m, str, colon) =>
    str ? (colon ? `<span class="text-ink-2">${str}</span>${colon}` : `<span class="text-new">${str}</span>`)
      : `<span class="text-edit">${m}</span>`)
}

// isJsonDoc: an object or array that parses (a plain string or number is not coloured). Long values are left plain.
export function isJsonDoc(v: string | null | undefined): v is string {
  if (!v || v.length > 20000) return false
  const t = v.trimStart()
  if (t[0] !== '{' && t[0] !== '[') return false
  try { JSON.parse(v); return true } catch { return false }
}

export function JsonView({ docs }: { docs: string[] }) {
  const html = useMemo(() => docs.map(colour), [docs])
  return (
    <div className="flex-1 min-h-0 overflow-auto px-4 py-3 text-[12px] font-mono" data-ctx="json">
      {html.map((h, i) => <pre key={i} className="m-0 max-w-[110ch] whitespace-pre-wrap [overflow-wrap:anywhere] pb-3 mb-3 border-b border-rule last:border-0 last:mb-0 last:pb-0" dangerouslySetInnerHTML={{ __html: h }} />)}
    </div>
  )
}
