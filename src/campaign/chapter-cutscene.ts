import { t } from '../localization/i18n'
import { chapters } from './journey'
import { chapterDialogue, localizedLine } from './journey-story'
import { stageChapter } from './chapter-staging'
import './chapter-cutscene.css'

const shotDuration = 7_000

export function chapterCutscene(root: HTMLElement) {
  const dialog = document.createElement('dialog')
  dialog.id = 'chapter-cutscene'
  dialog.setAttribute('aria-labelledby', 'chapter-scene-title')
  dialog.innerHTML =
    '<div class="chapter-scene-heading"><small></small><h2 id="chapter-scene-title"></h2><span lang="ja"></span></div>' +
    '<div class="chapter-scene-art" aria-hidden="true"></div><p class="chapter-scene-caption" aria-live="polite" aria-atomic="true"><b></b> <span></span></p>' +
    '<progress max="1" value="0" aria-hidden="true"></progress><div class="chapter-scene-actions">' +
    '<button type="button" data-pause></button><button type="button" data-skip autofocus></button></div>'
  root.append(dialog)

  const heading = dialog.querySelector('.chapter-scene-heading')!
  const art = dialog.querySelector<HTMLElement>('.chapter-scene-art')!
  const caption = dialog.querySelector<HTMLElement>('.chapter-scene-caption')!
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
  let stage: ReturnType<typeof stageChapter>

  function showShot(index: number) {
    shot = index
    const line = chapterDialogue[chapter][index]
    const { speaker, text } = localizedLine(line)
    caption.style.setProperty('--speaker-x', stage(index, line[0]) + '%')
    caption.querySelector('b')!.textContent = speaker + ':'
    caption.querySelector('span')!.textContent = text
  }

  function finish() {
    cancelAnimationFrame(frame)
    seenInSession.add(chapter)
    try { localStorage.setItem(key(chapter), 'yes') } catch {}
    dialog.close()
  }

  function animate(now: number) {
    if (lastFrame && !document.hidden) elapsed += now - lastFrame
    lastFrame = document.hidden ? 0 : now
    const total = shotDuration * chapterDialogue[chapter].length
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
    open(index: number, automatic = false) {
      if (dialog.open) return
      chapter = index
      art.style.setProperty('--chapter-column', index % 2 ? '100%' : '0%')
      art.style.setProperty('--chapter-row', String(Math.floor(index / 2) * 100 / 3) + '%')
      elapsed = 0
      progress.value = 0
      heading.querySelector('small')!.textContent = t('Chapter {number}', { number: chapter + 1 })
      heading.querySelector('h2')!.textContent = t(chapters[chapter][0])
      heading.querySelector('[lang=ja]')!.textContent = chapters[chapter][1]
      skip.textContent = t(automatic ? 'Skip intro' : 'Back to map')
      stage = stageChapter(art, index)
      showShot(0)
      dialog.showModal()
      setPaused(false)
    },
  }
}
