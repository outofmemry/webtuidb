'use client'
// Page-wide state: only a toast, for the copy buttons.
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'

const Ctx = createContext<(m: string) => void>(() => {})
export const useFlash = () => useContext(Ctx)

export function AppProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState('')
  const t = useRef<ReturnType<typeof setTimeout>>(undefined)
  const flash = useCallback((m: string) => { setToast(m); clearTimeout(t.current); t.current = setTimeout(() => setToast(''), 1600) }, [])
  return (
    <Ctx.Provider value={flash}>
      {children}
      <div role="status" aria-live="polite" className={`pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-blue px-4 py-2 text-[14px] font-medium text-page transition-all duration-200 ${toast ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}>{toast}</div>
    </Ctx.Provider>
  )
}
