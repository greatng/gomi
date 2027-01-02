import kimono from './th/kimono.ts'
import chapters from './th/chapters.ts'
import shell from './th/shell.ts'
import feedback from './th/feedback.ts'
import play from './th/play.ts'
import progress from './th/progress.ts'
import extras from './th/extras.ts'

type Language = 'en' | 'th'
type Parameters = Readonly<Record<string, string | number>>
const preference = 'gomi.language'
const thai: Readonly<Record<string, string>> = Object.assign(Object.create(null), shell, feedback, play, progress, extras, chapters, kimono)

function preferredLanguage(): Language {
  try {
    const saved = localStorage.getItem(preference)
    if (saved === 'en' || saved === 'th') return saved
  } catch {}
  return typeof navigator !== 'undefined' && /^th(?:-|$)/i.test(navigator.language) ? 'th' : 'en'
}

export const language = preferredLanguage()
export const isThai = language === 'th'

export function t(source: string, parameters: Parameters = {}) {
  const text = isThai ? thai[source] ?? source : source
  return text.replace(/\{(\w+)\}/g, (token, name: string) => String(parameters[name] ?? token))
}

export function saveLanguage(next: Language) {
  try {
    localStorage.setItem(preference, next)
    return true
  } catch {
    return false
  }
}

export function localizeMarkup(root: HTMLElement) {
  document.documentElement.lang = language
  if (!isThai) return
  const textNodes = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  while (textNodes.nextNode()) {
    const node = textNodes.currentNode
    if (node.parentElement?.closest('[lang]:not(html), svg, canvas, script, style')) continue
    node.nodeValue = (node.nodeValue ?? '').replace(/^(\s*)(\S[\s\S]*?)(\s*)$/, (_, before, content, after) =>
      before + t(content) + after)
  }
  for (const element of [root, ...Array.from(root.querySelectorAll('[aria-label], [title]'))]) {
    for (const attribute of ['aria-label', 'title']) {
      const label = element.getAttribute(attribute)
      if (label) element.setAttribute(attribute, t(label))
    }
  }
}
