import { useEffect, type RefObject } from 'react'

/**
 * Reveals `.reveal` elements inside `root` as they scroll into view.
 * IntersectionObserver does the normal work; a throttled scroll/resize
 * fallback reveals anything already above or inside the viewport, so a fast
 * scroll, an anchor jump or a full-page screenshot never leaves a section hidden.
 */
export function useReveal(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current
    if (!el) return
    const items = () => Array.from(el.querySelectorAll<HTMLElement>('.reveal:not(.is-visible)'))
    const show = (n: Element) => n.classList.add('is-visible')

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      items().forEach(show)
      return
    }

    let io: IntersectionObserver | null = null
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(
        (entries) =>
          entries.forEach((e) => {
            if (e.isIntersecting) {
              show(e.target)
              io?.unobserve(e.target)
            }
          }),
        { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
      )
      items().forEach((n) => io!.observe(n))
    }

    // Time-based throttle (not rAF): rAF is paused in tabs that have not painted yet,
    // timers are not, so the fallback still works there.
    let last = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    const sweep = () => {
      last = Date.now()
      timer = undefined
      const limit = window.innerHeight * 0.98
      items().forEach((n) => {
        if (n.getBoundingClientRect().top < limit) show(n)
      })
    }
    const onScroll = () => {
      const wait = 80 - (Date.now() - last)
      if (wait <= 0) sweep()
      else if (!timer) timer = setTimeout(sweep, wait)
    }
    sweep()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    window.addEventListener('hashchange', onScroll)
    return () => {
      io?.disconnect()
      if (timer) clearTimeout(timer)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      window.removeEventListener('hashchange', onScroll)
    }
  }, [root])
}
