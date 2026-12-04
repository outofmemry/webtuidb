import { AppProvider } from '@/components/app'
import { Gradients } from '@/components/icons'
import { Agents, Changes, Engines, Features, Footer, Hero, Install, Intro, Nav, Pair, Terminal } from '@/components/Sections'

export default function Page() {
  return (
    <AppProvider>
      <a href="#main" className="absolute -left-[9999px] top-2 z-50 rounded-full bg-ink px-4 py-2 text-white focus:left-2">Skip to content</a>
      <Gradients />
      <Nav />
      <main id="main" className="flex flex-col gap-1.5 p-1.5">
        <Hero />
        <Intro />
        <Changes />
        <Agents />
        <Pair />
        <Engines />
        <Features />
        <Terminal />
        <Install />
      </main>
      <Footer />
    </AppProvider>
  )
}
