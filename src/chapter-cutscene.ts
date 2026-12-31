import { t } from './i18n'
import { chapters } from './journey'
import { chapterLandscapes } from './journey-story-art'
import { chapterProps, chapterScenes } from './chapter-scenes'
import { portrait } from './portraits'
import './chapter-cutscene.css'

const shotDuration = 7_000

export function chapterCutscene(root: HTMLElement) {
  const dialog = document.createElement('dialog')
  dialog.id = 'chapter-cutscene'
  dialog.setAttribute('aria-labelledby', 'chapter-scene-title')
  dialog.innerHTML =
    '<div class="chapter-scene-heading"><small></small><h2 id="chapter-scene-title"></h2><span lang="ja"></span></div>' +
    '<div class="chapter-scene-art" aria-hidden="true"></div><p class="chapter-scene-caption" aria-live="polite"></p>' +
    '<progress max="1" value="0" aria-hidden="true"></progress><div class="chapter-scene-actions">' +
    '<button type="button" data-pause></button><button type="button" data-skip autofocus></button></div>'
  root.append(dialog)

  const heading = dialog.querySelector('.chapter-scene-heading')!
  const art = dialog.querySelector<HTMLElement>('.chapter-scene-art')!
  const caption = dialog.querySelector('.chapter-scene-caption')!
  const progress = dialog.querySelector('progress')!
  const pause = dialog.querySelector<HTMLButtonElement>('[data-pause]')!
  const skip = dialog.querySelector<HTMLButtonElement>('[data-skip]')!
  const seenInSession = new Set<number>()
  const key = (chapter: number) => 'gomi.journey.intro.' + chapter
  let chapter = 0
  let shot = -1
  let elapsed = 0
  let lastFrame = 0
  let frame = 0
  let paused = false
  let after: (() => void) | undefined

  function showShot(index: number) {
    shot = index
    const [motion, companion, ...shots] = chapterScenes[chapter]
    const [prop, text] = shots[index]
    const [sky, terrain, silhouette] = chapterLandscapes[chapter]
    art.dataset.motion = motion
    art.dataset.shot = String(index)
    art.style.setProperty('--chapter-sky', sky)
    art.innerHTML =
      '<svg class="chapter-landscape" viewBox="0 0 36 32" preserveAspectRatio="none" shape-rendering="crispEdges">' +
      '<path fill-rule="evenodd" fill="' + terrain + '" d="' + silhouette + '"/><path fill="#34454b" d="M0 28h36v4H0z"/></svg>' +
      '<div class="chapter-effect"></div>' +
      (companion === 'cat' ? '' : '<div class="chapter-companion">' + portrait(companion) + '</div>') +
      '<div class="chapter-gomi">' + portrait('cat') + '</div>' +
      '<svg class="chapter-prop" viewBox="0 0 24 24" shape-rendering="crispEdges">' + chapterProps[prop] + '</svg>'
    caption.textContent = t(text)
  }

  function finish() {
    cancelAnimationFrame(frame)
    seenInSession.add(chapter)
    try { localStorage.setItem(key(chapter), 'yes') } catch {}
    const next = after
    after = undefined
    dialog.close()
    next?.()
  }

  function animate(now: number) {
    if (lastFrame && !document.hidden) elapsed += now - lastFrame
    lastFrame = document.hidden ? 0 : now
    const total = shotDuration * (chapterScenes[chapter].length - 2)
    progress.value = Math.min(elapsed / total, 1)
    if (elapsed >= total) return finish()
    const index = Math.floor(elapsed / shotDuration)
    if (index !== shot) showShot(index)
    frame = requestAnimationFrame(animate)
  }

  function setPaused(value: boolean) {
    paused = value
    art.classList.toggle('paused', value)
    pause.textContent = t(value ? 'Resume intro' : 'Pause intro')
    cancelAnimationFrame(frame)
    lastFrame = 0
    if (!value) frame = requestAnimationFrame(animate)
  }

  pause.onclick = () => setPaused(!paused)
  skip.onclick = finish
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault()
    finish()
  })
  document.addEventListener('visibilitychange', () => { lastFrame = 0 })

  return {
    dialog,
    seen(index: number) {
      try {
        return seenInSession.has(index) || localStorage.getItem(key(index)) === 'yes'
      } catch {
        return seenInSession.has(index)
      }
    },
    open(index: number, next?: () => void) {
      if (dialog.open) return
      chapter = index
      after = next
      elapsed = 0
      progress.value = 0
      heading.querySelector('small')!.textContent = t('Chapter {number}', { number: chapter + 1 })
      heading.querySelector('h2')!.textContent = t(chapters[chapter][0])
      heading.querySelector('[lang=ja]')!.textContent = chapters[chapter][1]
      skip.textContent = t(next ? 'Skip intro' : 'Back to map')
      showShot(0)
      dialog.showModal()
      setPaused(false)
    },
  }
}
