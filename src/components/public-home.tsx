import { useRef } from 'react'
import { siAndroid, siExpress, siGithub, siKotlin, siNextdotjs, siNodedotjs, siPostgresql, siReact, siTypescript, siExpo } from 'simple-icons'
import type { AboutSection } from '../home-page'
import { cn } from '../lib/utils'
import { PublicGameVideo, PublicLogoScene, usePublicScrollMotion } from './public-home-motion'

const technologies = [siKotlin, siAndroid, siExpo, siNextdotjs, siReact, siNodedotjs, siExpress, siPostgresql, siTypescript]

const container = 'mx-auto w-full max-w-7xl px-[clamp(1.25rem,2.5vw,2rem)]'
const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-300'
const menuLink = 'block rounded-md px-3 py-[.45rem] no-underline hover:bg-white/8'
const socialLink = 'flex text-neutral-100 transition-colors hover:text-blue-600 motion-reduce:transition-none'
const stripList = 'flex min-h-16 w-[max(100vw,36rem)] flex-none items-center justify-around motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:gap-x-4 motion-reduce:gap-y-3 motion-reduce:p-3'
const stripIcon = 'block h-auto w-[clamp(1.5rem,2.5vw,2rem)]'
const stripFade = 'pointer-events-none absolute inset-y-0 w-[clamp(2rem,9vw,8rem)] from-black to-transparent lg:w-[min(16vw,18rem)] motion-reduce:hidden'
const bentoArtwork = 'inset-x-0 top-5 mx-auto h-[62%] w-[calc(100%-2.5rem)] max-w-xl object-contain md:top-6 md:h-[66%] md:w-[calc(100%-3rem)]'

function BrandIcon({ path, className }: { path: string; className: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={path} /></svg>
}

const capabilities = [
  { title: 'Beyond Static Pages.', description: 'I believe websites should feel alive. Every interaction, transition, and animation has a purpose, making interfaces that are intuitive, engaging, and enjoyable to use.', image: 'logo.svg', style: 'logo', art: 'inset-x-0 top-[12%] mx-auto h-[42%] w-[34%] object-contain group-has-[[data-model-ready]]:invisible' },
  { title: 'Responsive Web.', description: 'I make sure that your website looks great on all devices.', image: 'responsive-web.webp', style: 'devices', art: bentoArtwork },
  { title: 'Clean Code.', description: 'Code that is clean, maintainable, and easy to understand.', image: 'clean-code.svg', style: 'code', art: bentoArtwork },
  { title: 'Playful Games.', description: 'Exploring how interactive fiction, physics, and 3D graphics can create unique player experiences.', image: 'stadia.svg', style: 'games', art: 'inset-x-0 top-[12%] mx-auto h-[42%] w-[34%] object-contain' },
]

export function PublicHome({ about }: { about?: AboutSection }) {
  const menu = useRef<HTMLDetailsElement>(null)
  const menuTrigger = useRef<HTMLElement>(null)
  const { wrapper, content } = usePublicScrollMotion(Boolean(about))

  return (
    <div className="public-home min-h-screen bg-black font-public-body text-public-body leading-[1.55] text-neutral-100 scheme-dark [&_:is(h1,h2,h3)]:font-public-heading [&_:is(h1,h2,h3)]:leading-[1.05] [&_:is(h1,h2,h3)]:font-medium [&_:is(h1,h2,h3)]:text-balance [&_p]:text-neutral-400">
      <header className="public-header fixed inset-x-0 top-0 z-2 border-b border-neutral-800 before:absolute before:inset-0 before:-z-1 before:bg-black/33 before:backdrop-blur-xl">
        <div className={cn(container, 'flex h-16 items-center justify-between')}>
          <a className={focusRing} href="/" aria-label="Portfolio home">
            <img className="block h-auto w-[clamp(1.5rem,3vw,2rem)]" src="/portfolio/logo.svg" alt="" width="32" height="32" />
          </a>
          <details ref={menu} className="relative" onKeyDown={(event) => {
            if (event.key === 'Escape' && menu.current?.open) {
              menu.current.open = false
              menuTrigger.current?.focus()
            }
          }}>
            <summary ref={menuTrigger} className={cn(focusRing, 'grid size-11 cursor-pointer list-none place-items-center rounded-lg hover:bg-white/8 [&::-webkit-details-marker]:hidden')} aria-label="Navigation">
              <img src="/portfolio/menu.svg" alt="" width="24" height="24" />
            </summary>
            <nav className="absolute top-[calc(100%+.625rem)] right-0 w-56 rounded-lg border border-neutral-800 bg-[#141414c9] p-1 shadow-[0_1rem_2rem_#0009] backdrop-blur-xl" aria-label="Portfolio">
              {about && <a className={cn(menuLink, focusRing, 'mb-1')} href="#about" onClick={() => { if (menu.current) menu.current.open = false }}>About</a>}
              <div className={cn('flex items-center justify-between gap-4 px-4 py-3 text-sm text-neutral-400', about && 'border-t border-neutral-800')}>
                <span>Follow me at</span>
                <div className="flex items-center gap-4">
                  <a className={cn(socialLink, focusRing)} href="https://github.com/vshalpr" aria-label="GitHub"><BrandIcon path={siGithub.path} className="block size-5" /></a>
                  <a className={cn(socialLink, focusRing)} href="https://linkedin.com/in/vshalpr" aria-label="LinkedIn"><span className="grid size-5 place-items-center rounded-[.15rem] border border-current font-[system-ui] text-base leading-none font-semibold" aria-hidden="true">in</span></a>
                </div>
              </div>
            </nav>
          </details>
        </div>
      </header>
      <div ref={wrapper}>
        <main ref={content}>
          <section className="grid min-h-svh grid-rows-[1fr_auto] pt-16">
            <div className="public-hero-copy grid content-center justify-items-center gap-4 px-5 py-8 text-center">
              <h1 className="text-public-hero">{about?.headline ?? 'Portfolio'}</h1>
              {about && <p className="max-w-[44rem] text-pretty">{about.role}<br />{about.intro}</p>}
            </div>
            <div className="group relative overflow-hidden border-y border-neutral-800">
              <div className="public-tech-track flex w-max animate-public-marquee group-hover:[animation-play-state:paused] motion-reduce:w-full motion-reduce:animate-none">
                <ul className={stripList} aria-label="Technologies">
                  {technologies.map((icon) => <li key={icon.slug} aria-label={icon.title}><BrandIcon path={icon.path} className={stripIcon} /></li>)}
                </ul>
                <ul className={cn(stripList, 'motion-reduce:hidden')} aria-hidden="true">
                  {technologies.map((icon) => <li key={icon.slug}><BrandIcon path={icon.path} className={stripIcon} /></li>)}
                </ul>
              </div>
              <div aria-hidden="true" className={cn(stripFade, 'left-0 bg-linear-to-r')} />
              <div aria-hidden="true" className={cn(stripFade, 'right-0 bg-linear-to-l')} />
            </div>
          </section>
          {about && (
            <section className={cn(container, 'scroll-mt-22 py-[clamp(6rem,10vw,8rem)]')} id="about" aria-labelledby="public-about-heading">
              <div className="mx-auto mb-[clamp(3rem,5vw,4rem)] grid max-w-[45rem] justify-items-center gap-4 text-center">
                <h2 id="public-about-heading" className="text-public-section">{about.heading}</h2>
                <p>{about.bio}</p>
                {about.ctaUrl && <a className={cn(focusRing, 'inline-block rounded-lg border border-neutral-700 px-[.95rem] py-[.6rem] no-underline hover:border-blue-300')} href={about.ctaUrl}>{about.ctaLabel}</a>}
              </div>
              <div className="public-bento grid grid-cols-1 gap-3 md:grid-cols-[2fr_1fr_2fr] md:gap-4">
                {capabilities.map(({ title, description, image, style, art }) => (
                  <article className={cn(
                    'public-tile group relative isolate flex min-h-80 items-end overflow-hidden rounded-xl border border-neutral-800 p-[clamp(1.5rem,3vw,2rem)] after:absolute after:inset-0 after:-z-1 after:bg-[linear-gradient(0deg,#101010_4%,#101010ea_22%,#10101000_67%)] md:min-h-96',
                    style === 'logo' ? 'bg-[radial-gradient(ellipse_at_55%_34%,#132749,#111_63%)]' : 'bg-[linear-gradient(135deg,#111,#171717)]',
                    (style === 'devices' || style === 'code') && 'md:col-span-2',
                  )} key={title}>
                    <img className={cn('absolute -z-2 opacity-65', art)} src={`/portfolio/${image}`} alt="" loading="lazy" />
                    {style === 'logo' && <PublicLogoScene />}
                    {style === 'games' && <PublicGameVideo />}
                    <div>
                      <h3 className="mb-1.5 text-public-tile">{title}</h3>
                      <p>{description}</p>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  )
}
