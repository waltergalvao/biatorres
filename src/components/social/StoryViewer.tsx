'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { STORY_SIZE } from '@/data/stories'
import { DownloadPost } from './DownloadPosts'

export type IgStory = { slug: string; node: ReactNode }

/** A highlight opened like on Instagram. It does not advance on its own, so there is time to review. */
export function StoryViewer({
  label,
  stories,
  handle,
  avatar,
  viewportHeight,
  onClose,
}: {
  label: string
  stories: IgStory[]
  handle: string
  avatar: string
  viewportHeight: number
  onClose: () => void
}) {
  const [index, setIndex] = useState(0)
  const last = stories.length - 1

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(i + 1, last))
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(i - 1, 0))
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [last, onClose])

  // Room for the counter and the download button under the story.
  const height = Math.max(400, viewportHeight - 110)
  const scale = height / STORY_SIZE.height
  const width = Math.round(STORY_SIZE.width * scale)
  const arrow = 'flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-black disabled:invisible'

  return (
    <div role="dialog" aria-modal aria-label={`Destaque ${label}`} className="fixed inset-x-0 bottom-0 z-50 flex flex-col items-center justify-center gap-3 bg-[#1a1a1a]" style={{ top: 'var(--sim-bar, 0px)' }} onClick={onClose}>
      <button type="button" aria-label="Fechar" className="absolute right-4 top-4 text-white" onClick={onClose}>
        <X size={30} strokeWidth={2} />
      </button>
      <div className="flex items-center gap-5" onClick={(e) => e.stopPropagation()}>
        <button type="button" aria-label="Story anterior" disabled={index === 0} className={arrow} onClick={() => setIndex(index - 1)}>
          <ChevronLeft size={20} />
        </button>
        <div className="relative overflow-hidden rounded-lg" style={{ width, height }}>
          <div className="absolute left-0 top-0" style={{ ...STORY_SIZE, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
            {stories[index].node}
          </div>
          <div className="absolute inset-x-3 top-3">
            <div className="flex gap-1">
              {stories.map((s, i) => (
                <span key={s.slug} className={`h-[2px] flex-1 rounded-full ${i <= index ? 'bg-white' : 'bg-white/35'}`} />
              ))}
            </div>
            <p className="mt-3 flex items-center gap-2 text-[14px] font-semibold text-white">
              <span className="relative h-8 w-8 overflow-hidden rounded-full">
                <Image src={avatar} alt="" fill unoptimized sizes="32px" className="object-cover" />
              </span>
              {handle}
            </p>
          </div>
        </div>
        <button type="button" aria-label="Próximo story" disabled={index === last} className={arrow} onClick={() => setIndex(index + 1)}>
          <ChevronRight size={20} />
        </button>
      </div>
      <div className="flex items-center gap-4 text-[14px] text-white" onClick={(e) => e.stopPropagation()}>
        <span>
          {index + 1} de {stories.length}
        </span>
        <DownloadPost key={stories[index].slug} slug={stories[index].slug} className="!border-white/40 !text-white" />
      </div>
    </div>
  )
}
