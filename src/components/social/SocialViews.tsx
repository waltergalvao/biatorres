'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { Instagram, Music2, TriangleAlert } from 'lucide-react'

/**
 * The /social review page in two views, the Instagram profile and the TikTok one, under a warning
 * bar that says it is a simulation. The view comes from ?view=tiktok, else from the last choice in
 * this browser, else Instagram.
 *
 * The bar stays in the page flow (it pushes the profile down) and sticks to the top. Its height is
 * in --sim-bar, so the sticky menus and the opened posts keep clear of it.
 */

export type SocialView = 'instagram' | 'tiktok'

const STORAGE = 'social-vista'
const BAR = 48

const views: { key: SocialView; name: string; Icon: typeof Instagram }[] = [
  { key: 'instagram', name: 'Instagram', Icon: Instagram },
  { key: 'tiktok', name: 'TikTok', Icon: Music2 },
]

export function SocialViews({ instagram, tiktok }: { instagram: ReactNode; tiktok: ReactNode }) {
  const [view, setView] = useState<SocialView>('instagram')

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('view')
    const saved = localStorage.getItem(STORAGE)
    const next = fromUrl === 'tiktok' || fromUrl === 'instagram' ? fromUrl : saved === 'tiktok' ? 'tiktok' : 'instagram'
    setView(next)
    localStorage.setItem(STORAGE, next)
  }, [])

  const choose = (next: SocialView) => {
    if (next === view) return
    setView(next)
    localStorage.setItem(STORAGE, next)
    const url = new URL(window.location.href)
    if (next === 'tiktok') url.searchParams.set('view', 'tiktok')
    else url.searchParams.delete('view')
    // ?post= opens a post of one view only.
    url.searchParams.delete('post')
    window.history.replaceState(null, '', url)
    window.scrollTo(0, 0)
  }

  const name = view === 'tiktok' ? 'TikTok' : 'Instagram'

  return (
    <>
      <style>{`:root{--sim-bar:${BAR}px}`}</style>
      <div
        data-sim-banner
        role="status"
        className="sticky top-0 z-[100] flex items-center gap-4 border-b-2 border-black bg-[#FFD400] px-4 text-black"
        style={{ height: BAR, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif' }}
      >
        <TriangleAlert size={22} strokeWidth={2.4} aria-hidden className="shrink-0" />
        <p className="min-w-0 flex-1 truncate text-[15px]">
          <b className="font-bold uppercase tracking-[0.04em]">Versão de teste</b> — isto é uma simulação, não é o seu {name} real.
        </p>
        <div role="group" aria-label="Escolher a vista" className="flex shrink-0 rounded-full bg-black p-1 text-[13px] font-semibold">
          {views.map(({ key, name, Icon }) => (
            <button
              key={key}
              type="button"
              aria-pressed={view === key}
              onClick={() => choose(key)}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition-colors ${view === key ? 'bg-white text-black' : 'text-white/80 hover:text-white'}`}
            >
              <Icon size={15} strokeWidth={2.2} aria-hidden />
              {name}
            </button>
          ))}
        </div>
      </div>
      {view === 'tiktok' ? tiktok : instagram}
    </>
  )
}
