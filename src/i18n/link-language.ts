import { getLang, onLangChange } from './lang'

/** Carry the language of a shared troubleshooting URL through the walk. */
export function keepLinkLanguage(links: HTMLAnchorElement[]): void {
  const language = new URLSearchParams(location.search).get('lang')
  if (language !== 'sv' && language !== 'en') return
  const update = () => {
    for (const link of links) {
      const url = new URL(link.href)
      url.searchParams.set('lang', getLang())
      link.setAttribute('href', url.pathname + url.search + url.hash)
    }
  }
  update()
  onLangChange(update)
}
