import type { dailyChallenge } from '../modes/daily'
import { t } from '../localization/i18n'
import './leaderboard.css'

type Daily = ReturnType<typeof dailyChallenge>
type Entry = { display_name: string; score: number; sorted: number }

export function createLeaderboard(root: HTMLElement, daily: () => Daily) {
  const dialog = root.querySelector<HTMLDialogElement>('#leaderboard')!
  const rows = dialog.querySelector('ol')!
  const date = dialog.querySelector('time')!
  const status = dialog.querySelector('[role=status]')!
  const form = dialog.querySelector<HTMLFormElement>('#post-score')!
  const input = form.querySelector('input')!
  const post = form.querySelector('button')!
  const endpoint = '/api/leaderboard/daily'
  let requestId = 0

  async function api(options?: RequestInit) {
    if (!['http:', 'https:'].includes(location.protocol)) throw new Error('Play the hosted game to use the online leaderboard.')
    const response = await fetch(endpoint, { ...options, signal: AbortSignal.timeout(7000) })
    if (!response.headers.get('content-type')?.includes('application/json')) {
      if (response.status === 404) throw new Error('The leaderboard API is missing from this deployment.')
      if (response.status === 401 || response.status === 403 || response.redirected)
        throw new Error('The leaderboard API is blocked by this deployment’s access settings.')
      throw new Error('The leaderboard server is unavailable. Please try again shortly.')
    }
    const data = await response.json()
    if (!response.ok) throw new Error(data.error)
    return data
  }

  async function load(message = '') {
    const id = ++requestId
    const day = daily()
    rows.replaceChildren()
    date.textContent = day.date + ' UTC'
    status.textContent = t('Loading scores…')
    form.hidden = true
    try {
      const data: { date: string; entries: Entry[] } = await api()
      if (!dialog.open || id !== requestId) return
      date.textContent = data.date + ' UTC'
      for (const entry of data.entries) {
        const row = document.createElement('li')
        const name = document.createElement('span')
        const points = document.createElement('b')
        name.textContent = entry.display_name
        points.textContent = t('{score} pts', { score: entry.score.toLocaleString() })
        row.append(name, points)
        rows.append(row)
      }
      status.textContent = message || (data.entries.length ? '' : t('No scores yet today.'))
      form.hidden = day.date !== data.date || !day.entry
    } catch (error) {
      if (dialog.open && id === requestId) status.textContent = t((error as Error).message)
    }
  }

  form.onsubmit = async (event) => {
    event.preventDefault()
    const entry = daily().entry
    if (!entry) return
    const id = requestId
    post.disabled = true
    try {
      const player = localStorage.getItem('gomi.leaderboard.player') ?? crypto.randomUUID()
      // Persist before posting so a retry cannot accidentally create a second entry.
      localStorage.setItem('gomi.leaderboard.player', player)
      const result = await api({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...entry, player, name: input.value }),
      })
      if (dialog.open && id === requestId)
        await load(t(result.alreadyPosted ? 'Your first score is already posted.' : 'Your first score is posted!'))
    } catch (error) {
      if (dialog.open && id === requestId) status.textContent = t((error as Error).message)
    } finally {
      post.disabled = false
    }
  }

  root.querySelectorAll<HTMLButtonElement>('[data-leaderboard]').forEach((button) => {
    button.onclick = () => {
      dialog.showModal()
      void load()
    }
  })
  return () => {
    if (dialog.open) void load()
  }
}
