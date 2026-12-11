import { href } from '../lib/url'
import { getLang, onLangChange } from './lang'

const pageLinks = 'a[href^="/"]:not([download])'

/** Carry the language of a shared URL through links to course pages. */
export function keepLinkLanguage(signal?: AbortSignal): void {
  const language = new URLSearchParams(location.search).get('lang')
  if (language !== 'sv' && language !== 'en') return

  const base = href('/')
  const updateLink = (link: HTMLAnchorElement) => {
    const target = new URL(link.href)
    if (target.origin !== location.origin || !target.pathname.startsWith(base) || !target.pathname.endsWith('/')) return
    const lang = getLang()
    if (target.searchParams.get('lang') === lang) return
    target.searchParams.set('lang', lang)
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
