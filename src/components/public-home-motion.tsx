import { useCallback, useEffect, useRef, useState } from 'react'

export function usePublicScrollMotion(enabled: boolean) {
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
          normalizeScroll: true,
          onFocusIn: (_self, event) => {
            if (programmaticFocusRef.current && event.target === programmaticFocusRef.current) {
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
        return () => {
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
  }, [enabled])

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
