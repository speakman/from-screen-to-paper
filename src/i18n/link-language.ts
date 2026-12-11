import { href } from '../lib/url'
import { getLang, onLangChange } from './lang'

const pageLinks = 'a[href^="/"]:not([download])'

/** The route offered on this page that matches the address, if any. */
export function activeRouteTemplate(): HTMLTemplateElement | undefined {
  const via = new URLSearchParams(location.search).get('via')
  return [...document.querySelectorAll<HTMLTemplateElement>('template[data-via]')]
    .find(template => template.dataset.via === via)
}

/** Carry a shared language and an active troubleshooting route through course links. */
export function keepLinkContext(signal?: AbortSignal): void {
  const language = new URLSearchParams(location.search).get('lang')
  const sharedLanguage = language === 'sv' || language === 'en'
  const route = activeRouteTemplate()
  const via = route?.dataset.via
  if (!sharedLanguage && !via) return

  const base = href('/')
  const onRoute = new Set((route?.dataset.routeSteps?.split(' ') ?? []).map(step => href(`/step/${step}/`)))
  const updateLink = (link: HTMLAnchorElement) => {
    const target = new URL(link.href)
    if (target.origin !== location.origin || !target.pathname.startsWith(base) || !target.pathname.endsWith('/')) return
    const lang = sharedLanguage ? getLang() : undefined
    const route = onRoute.has(target.pathname) && !link.hasAttribute('data-leave-via') ? via : undefined
    if ((!lang || target.searchParams.get('lang') === lang) && (!route || target.searchParams.get('via') === route)) return
    if (route) target.searchParams.set('via', route)
    if (lang) target.searchParams.set('lang', lang)
    link.setAttribute('href', target.pathname + target.search + target.hash)
  }
  const updateAll = () => document.querySelectorAll<HTMLAnchorElement>(pageLinks).forEach(updateLink)
  updateAll()
  onLangChange(updateAll, signal)

  // A return from the back/forward cache can change the Continue link. The
  // troubleshooting walk and the demos also insert links after page load.
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'attributes' && record.target instanceof HTMLAnchorElement && record.target.matches(pageLinks)) {
        updateLink(record.target)
      }
      for (const node of record.addedNodes) {
        if (!(node instanceof Element)) continue
        if (node instanceof HTMLAnchorElement && node.matches(pageLinks)) updateLink(node)
        node.querySelectorAll<HTMLAnchorElement>(pageLinks).forEach(updateLink)
      }
    }
  })
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] })
  signal?.addEventListener('abort', () => observer.disconnect(), { once: true })
}
