import { useRef, useState } from 'react'
import { ArrowUpRightIcon } from 'lucide-react'
import { siAndroid, siExpress, siGithub, siKotlin, siNextdotjs, siNodedotjs, siPostgresql, siReact, siTypescript, siExpo } from 'simple-icons'
import { resolveSkillIcon, type AboutSection, type ContactSection, type ProjectsSection, type SkillsSection } from '../home-page'
import { cn } from '../lib/utils'
import { PublicContactSection } from './public-contact-section'
import { PublicProjectsSection } from './public-projects-section'
import { PublicGameVideo, PublicLogoScene, usePublicScrollMotion } from './public-home-motion'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from './ui/popover'

const technologies = [siKotlin, siAndroid, siExpo, siNextdotjs, siReact, siNodedotjs, siExpress, siPostgresql, siTypescript]

const container = 'mx-auto w-full max-w-7xl px-[clamp(1.25rem,2.5vw,2rem)]'
const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-300'
const menuLink = 'block w-full rounded-md px-3 py-[.45rem] text-[length:var(--text-public-body)] text-neutral-100 no-underline transition-colors hover:bg-white/8 focus-visible:bg-white/8 motion-reduce:transition-none'
const socialLink = 'flex text-neutral-100 transition-colors hover:text-blue-600 motion-reduce:transition-none'
const stripList = 'flex min-h-16 w-[max(100vw,36rem)] flex-none items-center justify-around motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:gap-x-4 motion-reduce:gap-y-3 motion-reduce:p-3'
const stripIcon = 'block h-auto w-[clamp(1.5rem,2.5vw,2rem)]'
const stripFade = 'pointer-events-none absolute inset-y-0 w-[clamp(2rem,9vw,8rem)] from-black to-transparent lg:w-[min(16vw,18rem)] motion-reduce:hidden'
const bentoArtwork = 'inset-x-0 top-5 mx-auto h-[62%] w-[calc(100%-2.5rem)] max-w-xl object-contain md:top-6 md:h-[66%] md:w-[calc(100%-3rem)]'

function opensInNewTab(url: string) {
  return /^https?:\/\//i.test(url) || /^[^?#]*\.pdf(?:[?#]|$)/i.test(url)
}

function BrandIcon({ path, className }: { path: string; className: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={path} /></svg>
}

const capabilities = [
  { title: 'Beyond Static Pages.', description: 'I believe websites should feel alive. Every interaction, transition, and animation has a purpose, making interfaces that are intuitive, engaging, and enjoyable to use.', image: 'logo.svg', style: 'logo', art: 'inset-x-0 top-[12%] mx-auto h-[42%] w-[34%] object-contain group-has-[[data-model-ready]]:invisible' },
  { title: 'Responsive Web.', description: 'I make sure that your website looks great on all devices.', image: 'responsive-web.webp', style: 'devices', art: bentoArtwork },
  { title: 'Clean Code.', description: 'Code that is clean, maintainable, and easy to understand.', image: 'clean-code.svg', style: 'code', art: bentoArtwork },
  { title: 'Playful Games.', description: 'Exploring how interactive fiction, physics, and 3D graphics can create unique player experiences.', image: 'stadia.svg', style: 'games', art: 'inset-x-0 top-[12%] mx-auto h-[42%] w-[34%] object-contain' },
]

export function PublicHome({
  about,
  projects,
  skills,
  contact,
  turnstileSiteKey,
  currentYear,
}: {
  about?: AboutSection
  projects?: ProjectsSection
  skills?: SkillsSection
  contact?: ContactSection
  turnstileSiteKey?: string
  currentYear?: number
}) {
  const hasSectionLinks = Boolean(about || projects || skills || contact)
  const { wrapper, content, scrollToSection } = usePublicScrollMotion(hasSectionLinks, projects)
  const [menuOpen, setMenuOpen] = useState(false)
  const navigatingRef = useRef(false)

  function handleSectionNavigate(event: React.MouseEvent<HTMLAnchorElement>, sectionId: string, headingId: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return
    }
    event.preventDefault()
    navigatingRef.current = true
    setMenuOpen(false)
    requestAnimationFrame(() => scrollToSection(sectionId, headingId))
  }
  const ctaOpensNewTab = Boolean(about?.ctaUrl && opensInNewTab(about.ctaUrl))
  const skillsGridColumns = !skills || skills.groups.length === 1
    ? 'grid-cols-1'
    : skills.groups.length === 2 || skills.groups.length === 4
      ? 'grid-cols-1 md:grid-cols-2'
      : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'

  return (
    <div className="public-home min-h-screen bg-black font-public-body text-public-body leading-[1.55] text-neutral-100 scheme-dark [&_:is(h1,h2,h3)]:font-public-heading [&_:is(h1,h2,h3)]:leading-[1.05] [&_:is(h1,h2,h3)]:font-medium [&_:is(h1,h2,h3)]:text-balance">
      <header className="public-header fixed inset-x-0 top-0 z-2 border-b border-neutral-800 before:absolute before:inset-0 before:-z-1 before:bg-black/33 before:backdrop-blur-xl">
        <div className={cn(container, 'flex h-16 items-center justify-between')}>
          <a className={focusRing} href="/" aria-label="Portfolio home">
            <img className="block h-auto w-[clamp(1.5rem,3vw,2rem)]" src="/portfolio/logo.svg" alt="" width="32" height="32" />
          </a>
          <Popover
            modal={false}
            open={menuOpen}
            onOpenChange={(nextOpen) => {
              if (nextOpen) navigatingRef.current = false
              setMenuOpen(nextOpen)
            }}
          >
            <PopoverTrigger
              render={
                <button
                  type="button"
                  className={cn(focusRing, 'grid size-11 cursor-pointer place-items-center rounded-lg hover:bg-white/8')}
                  aria-label="Navigation"
                />
              }
            >
              <img src="/portfolio/menu.svg" alt="" width="24" height="24" />
            </PopoverTrigger>
            <PopoverContent
              align="end"
              sideOffset={10}
              finalFocus={() => {
                if (navigatingRef.current) {
                  navigatingRef.current = false
                  return false
                }
                return true
              }}
              className="w-56 gap-0 rounded-lg border border-neutral-800 bg-[#141414c9] p-1 font-public-body text-[length:var(--text-public-body)] leading-[1.55] text-neutral-100 shadow-[0_1rem_2rem_#0009] ring-0 scheme-dark backdrop-blur-xl"
            >
              <nav aria-label="Main navigation">
                {hasSectionLinks && (
                  <>
                    <div className="flex flex-col gap-1">
                      {about && (
                        <a
                          href="#about"
                          className={cn(menuLink, focusRing)}
                          onClick={(event) => handleSectionNavigate(event, 'about', 'public-about-heading')}
                        >
                          About
                        </a>
                      )}
                      {projects && (
                        <a
                          href="#projects"
                          className={cn(menuLink, focusRing)}
                          onClick={(event) => handleSectionNavigate(event, 'projects', 'public-projects-heading')}
                        >
                          Projects
                        </a>
                      )}
                      {skills && (
                        <a
                          href="#skills"
                          className={cn(menuLink, focusRing)}
                          onClick={(event) => handleSectionNavigate(event, 'skills', 'public-skills-heading')}
                        >
                          Skills
                        </a>
                      )}
                      {contact && (
                        <a
                          href="#contact"
                          className={cn(menuLink, focusRing)}
                          onClick={(event) => handleSectionNavigate(event, 'contact', 'public-contact-heading')}
                        >
                          Contact
                        </a>
                      )}
                    </div>
                    <hr className="my-1 border-neutral-800" />
                  </>
                )}
                <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm text-neutral-400">
                  <span>Follow me at</span>
                  <div className="flex items-center gap-4">
                    <a className={cn(socialLink, focusRing)} href="https://github.com/vshalpr" target="_blank" rel="noopener noreferrer" aria-label="GitHub (opens in a new tab)"><BrandIcon path={siGithub.path} className="block size-5" /></a>
                    <a className={cn(socialLink, focusRing)} href="https://linkedin.com/in/vshalpr" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn (opens in a new tab)"><span className="grid size-5 place-items-center rounded-[.15rem] border border-current font-[system-ui] text-base leading-none font-semibold" aria-hidden="true">in</span></a>
                  </div>
                </div>
              </nav>
            </PopoverContent>
          </Popover>
        </div>
      </header>
      <div ref={wrapper}>
        <div ref={content}>
          <main>
          <section className="grid min-h-svh grid-rows-[1fr_auto] pt-16">
            <div className="public-hero-copy grid content-center justify-items-center gap-4 px-5 py-8 text-center">
              <h1 className="text-public-hero">{about?.headline ?? 'Portfolio'}</h1>
              {about && <p className="max-w-[44rem] text-pretty text-neutral-400">{about.role}<br />{about.intro}</p>}
              {about?.ctaUrl && (
                <a
                  className={cn(
                    focusRing,
                    'group mt-2 inline-flex w-fit items-center justify-center gap-3 rounded-full border border-neutral-700 bg-neutral-900 px-8 py-3 font-medium text-neutral-100 no-underline transition-colors duration-300 hover:border-blue-600 hover:bg-blue-600 motion-reduce:transition-none',
                  )}
                  href={about.ctaUrl}
                  target={ctaOpensNewTab ? '_blank' : undefined}
                  rel={ctaOpensNewTab ? 'noopener noreferrer' : undefined}
                >
                  <span>{about.ctaLabel}</span>
                  {ctaOpensNewTab && <span className="sr-only"> (opens in a new tab)</span>}
                  <ArrowUpRightIcon
                    className="size-5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
                    aria-hidden="true"
                  />
                </a>
              )}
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
            <section className={cn(container, 'scroll-mt-22 py-[clamp(8rem,14vw,12rem)]')} id="about" aria-labelledby="public-about-heading">
              <div className="mx-auto mb-[clamp(3rem,5vw,4rem)] grid max-w-[45rem] justify-items-center gap-4 text-center">
                <h2 id="public-about-heading" tabIndex={-1} className={cn(focusRing, 'scroll-mt-28 text-public-section')}>{about.heading}</h2>
                <p className="text-neutral-400">{about.bio}</p>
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
                      <p className="text-neutral-400">{description}</p>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
          {projects && <PublicProjectsSection projects={projects} hasPrecedingSection={Boolean(about)} />}
          {skills && (
            <section
              className={cn(
                container,
                'scroll-mt-22 flex flex-col items-center justify-center gap-12 pb-[clamp(8rem,14vw,12rem)] md:gap-16',
                !about && !projects && 'pt-[clamp(8rem,14vw,12rem)]',
              )}
              id="skills"
              aria-labelledby="public-skills-heading"
            >
              <div className="mx-auto grid max-w-[45rem] justify-items-center gap-4 text-center">
                <h2 id="public-skills-heading" tabIndex={-1} className={cn(focusRing, 'scroll-mt-28 text-public-section text-center')}>{skills.heading}</h2>
                {skills.intro && <p className="text-pretty text-neutral-400">{skills.intro}</p>}
              </div>
              <div className={cn('grid w-full gap-3 md:gap-4', skillsGridColumns)}>
                {skills.groups.map((group, groupIndex) => (
                  <article
                    key={`${group.title}-${groupIndex}`}
                    className="public-tile flex h-full flex-col items-start gap-4 overflow-hidden rounded-xl border border-neutral-800 bg-linear-to-br from-neutral-900/50 to-neutral-800/50 p-6 md:gap-6 md:p-8"
                  >
                    <img
                      className="h-auto w-12 md:w-16"
                      src={`/portfolio/${resolveSkillIcon(group.icon, group.title)}.svg`}
                      alt=""
                      width="64"
                      height="64"
                      loading="lazy"
                    />
                    <div className="flex flex-col gap-2">
                      <h3 className="text-public-tile">{group.title}</h3>
                      <p className="text-neutral-400">{group.description}</p>
                    </div>
                    {group.skills.length > 0 && (
                      <ul className="mt-auto flex flex-wrap gap-2 pt-2" aria-label={`${group.title} skills`}>
                        {group.skills.map((skill, skillIndex) => (
                          <li
                            key={`${skill}-${skillIndex}`}
                            className="rounded-md border border-neutral-800 bg-black/40 px-2.5 py-1 text-sm text-neutral-300"
                          >
                            {skill}
                          </li>
                        ))}
                      </ul>
                    )}
                  </article>
                ))}
              </div>
            </section>
          )}
          {contact && (
            <PublicContactSection
              contact={contact}
              turnstileSiteKey={turnstileSiteKey}
              hasPrecedingSection={Boolean(about || projects || skills)}
            />
          )}
          </main>
          <footer className="border-t border-neutral-800/80">
            <div className={cn(container, 'flex flex-col items-center justify-between gap-4 py-8 text-sm text-neutral-400 sm:flex-row')}>
              <p>
                ©{' '}
                {currentYear !== undefined
                  ? currentYear
                  : <span suppressHydrationWarning>{new Date().getFullYear()}</span>}
                {about?.headline ? ` ${about.headline}` : ''}
              </p>
              <p>Built with care & curiosity.</p>
            </div>
          </footer>
        </div>
      </div>
    </div>
  )
}
