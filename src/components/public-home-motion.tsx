import { useCallback, useEffect, useRef, useState } from 'react'
import type { ProjectsSection } from '../home-page'
import type { ScrollSmoother } from 'gsap/ScrollSmoother'

export function usePublicScrollMotion(enabled: boolean, projects?: ProjectsSection) {
  const wrapper = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const smootherRef = useRef<{ scrollTo: (target: HTMLElement | number, smooth?: boolean, position?: string) => void } | null>(null)
  const programmaticFocusRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const wrapperElement = wrapper.current
    const contentElement = content.current
    if (!enabled || !wrapperElement || !contentElement) return

    let disposed = false
    let revert: (() => void) | undefined

    void Promise.all([
      import('gsap'),
      import('gsap/ScrollTrigger'),
      import('gsap/ScrollSmoother'),
    ]).then(([{ gsap }, { ScrollTrigger }, { ScrollSmoother }]) => {
      if (disposed) return
      gsap.registerPlugin(ScrollTrigger, ScrollSmoother)
      const motion = gsap.matchMedia()
      revert = () => motion.revert()

      motion.add('(prefers-reduced-motion: no-preference)', () => {
        const smoother = ScrollSmoother.create({
          wrapper: wrapperElement,
          content: contentElement,
          smooth: 1,
          smoothTouch: 0.1,
          effects: true,
          normalizeScroll: { debounce: true, allowNestedScroll: true },
          onFocusIn: (_self, event) => {
            if (event.target === programmaticFocusRef.current || (
              event.target instanceof HTMLElement && event.target.closest('[data-public-projects-rail][data-pinned] > ul')
            )) {
              return false
            }
            return undefined
          },
        })
        smootherRef.current = smoother

        const hero = contentElement.querySelector('.public-hero-copy')
        if (hero && window.scrollY < 20) {
          gsap.from(hero, { opacity: 0, y: 18, filter: 'blur(8px)', duration: 0.85, clearProps: 'transform,opacity,filter' })
        }
        for (const tile of contentElement.querySelectorAll('.public-tile')) {
          gsap.from(tile, {
            y: 28,
            opacity: 0.35,
            duration: 0.65,
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: tile, start: 'top 95%', once: true },
          })
        }
        const stopProjects = mountProjectsScroll(contentElement, gsap, ScrollTrigger, smoother)
        return () => {
          stopProjects?.()
          if (smootherRef.current === smoother) smootherRef.current = null
          smoother.kill()
        }
      })
    }).catch(() => revert?.())

    return () => {
      disposed = true
      smootherRef.current = null
      revert?.()
    }
  }, [enabled, projects])

  const scrollToSection = useCallback((sectionId: string, headingId?: string) => {
    const section = document.getElementById(sectionId)
    const target = (headingId ? document.getElementById(headingId) : null) ?? section
    if (!target) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const smoother = smootherRef.current

    window.history.replaceState(
      { ...window.history.state, __hashScrollIntoViewOptions: false },
      '',
      `#${sectionId}`,
    )

    if (smoother && !reducedMotion) {
      if (wrapper.current && wrapper.current.scrollTop !== 0) {
        wrapper.current.scrollTop = 0
      }
      smoother.scrollTo(target, true, 'top 112px')
    } else {
      target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' })
    }

    programmaticFocusRef.current = target
    try {
      target.focus({ preventScroll: true })
    } finally {
      programmaticFocusRef.current = null
    }
  }, [])

  return { wrapper, content, scrollToSection }
}

function mountProjectsScroll(
  content: HTMLElement,
  gsap: typeof import('gsap').gsap,
  ScrollTrigger: typeof import('gsap/ScrollTrigger').ScrollTrigger,
  smoother: ScrollSmoother,
) {
  const pin = content.querySelector<HTMLElement>('[data-public-projects-pin]')
  const rail = pin?.querySelector<HTMLElement>('[data-public-projects-rail]')
  const list = rail?.querySelector('ul')
  const firstCard = list?.firstElementChild
  if (!pin || !rail || !list || !firstCard) return

  const header = content.closest('.public-home')?.querySelector<HTMLElement>('.public-header')
  const headerHeight = () => header?.offsetHeight ?? 0
  const centeredPinTop = () => (window.innerHeight + headerHeight() - list.offsetHeight) / 2
  const distance = () => rail.scrollWidth - rail.clientWidth
  const cardOffset = (card: Element) =>
    card.getBoundingClientRect().left - firstCard.getBoundingClientRect().left
  let animation: gsap.core.Tween | undefined

  const disable = () => {
    animation?.scrollTrigger?.kill(true)
    animation?.kill()
    animation = undefined
    delete rail.dataset.pinned
  }

  const syncPin = () => {
    const wasPinned = Boolean(animation)
    if (list.offsetHeight + headerHeight() + 16 > window.innerHeight || distance() < 1) {
      if (wasPinned) {
        disable()
        ScrollTrigger.refresh()
      }
      return
    }
    let anchor: HTMLElement | null = null
    let anchorTop = 0
    if (!animation) {
      // Pin spacing moves any section that the browser has already reached by hash.
      const target = content.querySelector<HTMLElement>(':target')
      if (target && (pin.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING)) {
        const top = target.getBoundingClientRect().top
        if (top >= 0 && top <= 120) {
          anchor = target
          anchorTop = top
        }
      }
      rail.dataset.pinned = ''
      animation = gsap.fromTo(rail, { scrollLeft: 0 }, {
        scrollLeft: distance,
        ease: 'none',
        scrollTrigger: {
          trigger: pin,
          start: () => `top ${centeredPinTop()}px`,
          end: () => `+=${distance()}`,
          pin: true,
          scrub: true,
          invalidateOnRefresh: true,
        },
      })
    }
    ScrollTrigger.refresh()
    if (anchor) smoother.scrollTo(anchor, false, `top ${anchorTop}px`)
  }

  const goToCard = (card: Element) => {
    const trigger = animation?.scrollTrigger
    if (!trigger) return
    const offset = gsap.utils.clamp(0, distance(), Math.round(cardOffset(card)))
    smoother.scrollTo(trigger.start + offset, false)
  }

  const onFocus = (event: FocusEvent) => {
    if (!(event.target instanceof HTMLElement) || !event.target.matches(':focus-visible')) return
    const card = event.target.closest('li')
    if (card?.parentElement === list) goToCard(card)
  }

  const onKey = (event: KeyboardEvent) => {
    if (!animation || event.target !== rail || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return
    const cards = Array.from(list.children)
    const next = event.key === 'ArrowRight'
      ? cards.find((card) => cardOffset(card) > rail.scrollLeft + 2)
      : cards.reverse().find((card) => cardOffset(card) < rail.scrollLeft - 2)
    if (!next) return
    event.preventDefault()
    goToCard(next)
  }

  const observer = new ResizeObserver(syncPin)
  observer.observe(list)
  window.addEventListener('resize', syncPin)
  rail.addEventListener('focusin', onFocus)
  rail.addEventListener('keydown', onKey)
  return () => {
    observer.disconnect()
    window.removeEventListener('resize', syncPin)
    rail.removeEventListener('focusin', onFocus)
    rail.removeEventListener('keydown', onKey)
    disable()
  }
}

export function PublicLogoScene() {
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = host.current
    if (!element) return

    let disposed = false
    let unmount: (() => void) | undefined
    void import('../lib/public-logo-scene').then(({ mountPublicLogoScene }) => {
      if (!disposed) unmount = mountPublicLogoScene(element)
    }).catch(() => undefined)

    return () => {
      disposed = true
      unmount?.()
    }
  }, [])

  return <div className="pointer-events-none absolute inset-0 -z-2 [&_canvas]:block [&_canvas]:size-full" ref={host} aria-hidden="true" />
}

export function PublicGameVideo() {
  const [play, setPlay] = useState(false)
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = host.current
    if (!element) return

    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false
    const sync = () => setPlay(visible && !preference.matches)
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false
      sync()
    }, { threshold: 0.15 })

    observer.observe(element)
    preference.addEventListener('change', sync)
    return () => {
      observer.disconnect()
      preference.removeEventListener('change', sync)
    }
  }, [])

  return (
    <div className="public-game-video pointer-events-none absolute inset-0 -z-2" ref={host} aria-hidden="true">
      {play && <video className="block size-full object-cover brightness-[.62] [mask-image:radial-gradient(ellipse_at_center,black_48%,transparent_98%)]" autoPlay loop muted playsInline src="/portfolio/games.mp4" />}
    </div>
  )
}
