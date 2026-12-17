import Image from 'next/image'
import { Check } from 'lucide-react'
import { STORY_SIZE, type Story } from '@/data/stories'
import { Monogram } from '../Monogram'
import { WhatsAppIcon } from '../WhatsAppIcon'

/**
 * One story of a highlight at its real size (1080×1920): a photo fading into the dark ground and
 * the text on the end it leaves free. Instagram draws its own bars over the top 250 px and the
 * bottom 270 px or so, so nothing is written there.
 */
export function StoryArtboard({ story, id }: { story: Story; id?: string }) {
  const { image } = story
  return (
    <div id={id} data-artboard className="relative overflow-hidden bg-ink font-sans text-linen" style={STORY_SIZE}>
      <div className="absolute inset-x-0" style={{ top: image.top, height: image.height }}>
        <Image src={image.src} alt={image.alt} fill unoptimized sizes="1080px" className="object-cover" style={{ objectPosition: image.position }} />
        {image.top > 0 && <div aria-hidden className="absolute inset-x-0 -top-1 h-[280px] bg-gradient-to-b from-ink from-[4%] to-transparent" />}
        {image.top + image.height < STORY_SIZE.height && (
          <div aria-hidden className="absolute inset-x-0 -bottom-1 h-[620px] bg-gradient-to-t from-ink from-[6%] via-ink/75 to-transparent" />
        )}
      </div>
      {/* Keeps Instagram's bar and the account name readable over a light photo. */}
      <div aria-hidden className="absolute inset-x-0 top-0 h-[260px] bg-gradient-to-b from-ink/70 to-transparent" />

      <div className={`absolute inset-x-20 ${story.text === 'top' ? 'top-[270px]' : 'bottom-[280px]'}`}>
        <p className="flex items-center gap-4 text-[26px] font-semibold uppercase tracking-[0.18em] text-ochre">
          <Monogram weight={2.4} className="h-[44px] w-auto text-clay-soft" />
          {story.eyebrow}
        </p>
        <p className="mt-6 font-display text-[112px] leading-[0.98] tracking-[-0.025em]">
          {story.title[0]}
          <br />
          <em className="italic text-clay-soft">{story.title[1]}</em>
        </p>
        {story.body && (
          <p className="mt-8 flex items-center gap-5 text-[42px] leading-[1.35]">
            {story.whatsapp && <WhatsAppIcon className="h-12 w-12 shrink-0 text-clay-soft" />}
            <span>{story.body}</span>
          </p>
        )}
        {story.list && (
          <ul className="mt-8 space-y-4">
            {story.list.map((item) => (
              <li key={item} className="flex items-center gap-5 text-[42px] leading-[1.25]">
                <Check size={40} strokeWidth={2.2} aria-hidden className="shrink-0 text-clay-soft" />
                {item}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
