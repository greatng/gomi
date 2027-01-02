import { t } from '../localization/i18n'
import { waveAt } from '../modes/infinite'
import type { Shift } from '../game/shift'
import { music } from '../audio/music'

export function arcadeUI(root: HTMLElement) {
  const el = (id: string) => root.querySelector<HTMLElement>('#' + id)!
  const scoreMusic = music(el('music') as HTMLButtonElement)
  const clock = el('sink-clock')
  const readout = clock.querySelector('b')!
  const report = el('report') as HTMLDialogElement
  report.oncancel = (e) => e.preventDefault()
  return (s: Shift | null, online = false) => {
    const finished = s?.status === 'won' || s?.status === 'lost'
    if (!finished && report.open) report.close()
    clock.hidden = !s?.sink
    if (s?.sink) {
      const { remaining, duration } = s.sink
      readout.textContent = t('{seconds}s', { seconds: remaining })
      clock.style.setProperty('--remaining', (remaining / duration) * 360 + 'deg')
    }
    if (!s) {
      scoreMusic('normal')
      return
    }
    const seconds = s.infinite ? s.elapsed : (s.stage?.limit ?? 180) - s.elapsed
    el('time').textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
    el('lives').textContent = '♥'.repeat(s.lives) + '♡'.repeat(3 - s.lives)
    el('lives').setAttribute('aria-label', t('{lives} lives', { lives: s.lives }))
    const phase = s.overflow ? 'warning' : s.fever ? 'fever' : s.rush ? 'rush' : 'normal'
    root.dataset.pace = phase
    el('phase').textContent = s.overflow
      ? t('FULL {seconds}s', { seconds: s.overflow })
      : s.fever
        ? t('FEVER ×2 {seconds}s', { seconds: s.fever })
        : s.rush
          ? t('RUSH!')
          : s.started
            ? t('Fever {combo}/6', { combo: s.combo % 6 })
            : t('Tap to start')
    scoreMusic(s.status === 'won' || s.status === 'lost' ? s.status : phase, s.stage?.chapter)
    const drain = el('drain-target').querySelector('span.placard span:last-child')!
    drain.textContent = s.sink
      ? t('SINK {bench} · {seconds}s', { bench: ['A', 'B', 'C'][s.sink.slot], seconds: s.sink.remaining })
      : t('SINK')
    if (finished && !online && !report.open) {
      el('result').textContent =
        s.done === s.total
          ? t('Perfect cleanup!')
          : s.lives === 0
            ? t('Out of lives')
            : seconds <= 0
              ? t('Time’s up!')
              : t('Shift complete!')
      el('stars').textContent = '★'.repeat(s.stars) + '☆'.repeat(3 - s.stars)
      el('points').textContent = s.score.toLocaleString()
      el('summary').textContent = t('{done} / {total} sorted · Best {best}', { done: s.done, total: s.total, best: s.best.toLocaleString() })
      const gap = [6, 12, 18][s.stars] - s.done
      el('goal').textContent =
        s.stars === 3
          ? t('お疲れ様！ All three stars earned.')
          : t(gap === 1 ? '{gap} more item for the next star.' : '{gap} more items for the next star.', { gap })
      if (s.infinite) {
        el('result').textContent = t('Lunchpocalypse over')
        el('stars').textContent = ''
        el('summary').textContent = t('Reached wave {wave} · {done} sorted', { wave: waveAt(s.elapsed), done: s.done })
        el('goal').textContent = t(
          s.cabinet ? 'Three missed deliveries · Assisted best {best} pts' : 'Three missed deliveries · Local best {best} pts',
          { best: s.best.toLocaleString() },
        )
      }
      report.showModal()
      el('retry').focus()
    }
  }
}
