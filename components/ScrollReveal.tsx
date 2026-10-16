'use client'

import { useEffect } from 'react'

/** Adds viewport-triggered reveal classes to marked landing-page cards. */
export default function ScrollReveal() {
  useEffect(() => {
    const cards = Array.from(document.querySelectorAll<HTMLElement>('.landing-page [data-scroll-reveal]'))
    if (!cards.length) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reducedMotion || !('IntersectionObserver' in window)) {
      cards.forEach((card) => card.classList.add('scroll-revealed'))
      return
    }

    document.documentElement.classList.add('has-scroll-reveal')
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        const card = entry.target as HTMLElement
        card.style.transitionDelay = `${Number(card.dataset.revealDelay) || 0}ms`
        card.classList.add('scroll-revealed')
        currentObserver.unobserve(card)
      })
    }, { threshold: 0.14, rootMargin: '0px 0px -36px 0px' })

    cards.forEach((card) => observer.observe(card))

    return () => {
      observer.disconnect()
      document.documentElement.classList.remove('has-scroll-reveal')
    }
  }, [])

  return null
}
