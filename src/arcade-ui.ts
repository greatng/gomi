import { waveAt } from './infinite'
import type { Shift } from './shift'
import { music } from './music'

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
      readout.textContent = remaining + 's'
      clock.style.setProperty('--remaining', (remaining / duration) * 360 + 'deg')
    }
    if (!s) {
      scoreMusic('normal')
      return
    }
    const seconds = s.infinite ? s.elapsed : (s.stage?.limit ?? 180) - s.elapsed
    el('time').textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
    el('lives').textContent = '♥'.repeat(s.lives) + '♡'.repeat(3 - s.lives)
    el('lives').setAttribute('aria-label', s.lives + ' lives')
    const phase = s.overflow ? 'warning' : s.fever ? 'fever' : s.rush ? 'rush' : 'normal'
    root.dataset.pace = phase
    el('phase').textContent = s.overflow
      ? 'FULL ' + s.overflow + 's'
      : s.fever
        ? 'FEVER ×2 ' + s.fever + 's'
        : s.rush
          ? 'RUSH!'
          : s.started
            ? 'Fever ' + (s.combo % 6) + '/6'
            : 'Tap to start'
    scoreMusic(s.status === 'won' || s.status === 'lost' ? s.status : phase, s.stage?.chapter)
    const drain = el('drain-target').querySelector('span.placard span:last-child')!
    drain.textContent = s.sink ? 'SINK ' + (s.sink.slot ? 'B' : 'A') + ' · ' + s.sink.remaining + 's' : 'SINK'
    if (finished && !online && !report.open) {
      el('result').textContent =
        s.done === s.total
          ? 'Perfect cleanup!'
          : s.lives === 0
            ? 'Out of lives'
            : seconds <= 0
              ? 'Time’s up!'
              : 'Shift complete!'
      el('stars').textContent = '★'.repeat(s.stars) + '☆'.repeat(3 - s.stars)
      el('points').textContent = s.score.toLocaleString()
      el('summary').textContent = s.done + ' / ' + s.total + ' sorted · Best ' + s.best.toLocaleString()
      const gap = [6, 12, 18][s.stars] - s.done
      el('goal').textContent =
        s.stars === 3
          ? 'お疲れ様！ All three stars earned.'
          : gap + ' more ' + (gap === 1 ? 'item' : 'items') + ' for the next star.'
      if (s.infinite) {
        el('result').textContent = 'Lunchpocalypse over'
        el('stars').textContent = ''
        el('summary').textContent = 'Reached wave ' + waveAt(s.elapsed) + ' · ' + s.done + ' sorted'
        el('goal').textContent = 'Three missed deliveries · ' + (s.cabinet ? 'Assisted best ' : 'Local best ') + s.best.toLocaleString() + ' pts'
      }
      report.showModal()
      el('retry').focus()
    }
  }
}
