import { t } from '../localization/i18n'
import { createTheme, type Pace } from './theme'
export type Mood = Pace | 'won' | 'lost'
export function music(button: HTMLButtonElement) {
  let context: AudioContext | undefined
  let theme: ReturnType<typeof createTheme>
  let enabled = true
  let chapter: number | undefined
  let mood: Mood = 'normal'
  let next = 0,
    index = 0,
    ended = false
  try {
    enabled = localStorage.getItem('gomi.music') !== 'off'
  } catch {}
  function label() {
    button.textContent = t(enabled ? '♫ On' : '♫ Off')
    button.title = t('Gomi! One More Time! · 8-bit theme')
    button.setAttribute('aria-pressed', String(enabled))
  }
  label()
  function schedule() {
    if (!context || !enabled || document.hidden || context.state !== 'running' || ended) return
    next = Math.max(next, context.currentTime + 0.005)
    while (next < context.currentTime + 0.12) {
      if (mood === 'won' || mood === 'lost') {
        theme.ending(next, mood === 'won')
        ended = true
        return
      }
      next += theme.play(index++, next, mood, chapter)
    }
  }
  function sync() {
    if (!window.AudioContext) return
    if (!enabled || document.hidden) {
      void context?.suspend()
      return
    }
    if (!context) {
      context = new AudioContext()
      const master = context.createGain()
      master.gain.value = 0.32
      master.connect(context.destination)
      theme = createTheme(context, master)
      setInterval(schedule, 45)
    }
    if (context.state === 'suspended') void context.resume().catch(() => {})
  }
  button.onclick = () => {
    enabled = !enabled
    try {
      localStorage.setItem('gomi.music', enabled ? 'on' : 'off')
    } catch {}
    label()
    sync()
  }
  document.addEventListener('visibilitychange', () => {
    if (context) sync()
  })
  for (const event of ['pointerdown', 'keydown'])
    document.addEventListener(event, (e) => {
      if (e.target !== button && (!context || context.state === 'suspended')) sync()
    })
  return (value: Mood, district?: number) => {
    if (chapter !== district) {
      chapter = district
      index = 0
    }
    if (mood === value) return
    if (ended) {
      index = 0
      ended = false
      next = 0
    }
    mood = value
  }
}
