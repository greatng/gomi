import { t } from '../localization/i18n'
import type { journey } from './journey'
import { costs, type Upgrade } from './economy'
import './shop.css'

const stock = {
  faucet: {
    name: 'Quick faucet',
    detail: 'Rinse cycles take 1 second less.',
    art: 'M3 18h4v-7h2V7h8v2h4v6h-5v-3h-4v6h3v3H3zM9 3h8v2H9zM12 5h2v2h-2zM18 17h2v4h-2z',
  },
  press: {
    name: 'Auto press',
    detail: 'Automatically flattens prepared cartons and cardboard.',
    art: 'M3 3h18v18H3zM5 6v13h14V6zM11 7h2v4h4v2H7v-2h4zM7 16h10v2H7z',
  },
  bench: {
    name: 'Extra bench',
    detail: 'Adds a third place to prepare items.',
    art: 'M2 7h20v6H2zM4 13h3v8H4zM17 13h3v8h-3zM7 15h10v2H7z',
  },
  scissors: {
    name: 'Auto scissors',
    detail: 'Automatically cuts cartons after rinsing.',
    art: 'M4 2h3v3h2v3h2v3l3-3V5h2V2h3v5h-2v3h-2v4h6v8h-8v-7h-2v7H3v-8h5v-4H6V7H4zM5 16v4h4v-4zM15 16v4h4v-4z',
  },
  belt: {
    name: 'Wide belt',
    detail: 'Holds up to eight items on the conveyor.',
    art: 'M4 13h16v2h2v5h-2v2H4v-2H2v-5h2zM5 16v3h3v-3zM10 16v3h4v-3zM16 16v3h3v-3zM4 5h4v6H4zM10 3h4v8h-4zM16 6h4v5h-4z',
  },
  decor: {
    name: 'Festival lanterns',
    detail: 'Hang festival lanterns above your campaign workstation.',
    art: 'M2 3h20v2H2zM5 5h2v3h2v2h2v6H9v2H3v-2H1v-6h2V8h2zM17 5h2v3h2v2h2v6h-2v2h-6v-2h-2v-6h2V8h2zM5 19h2v3H5zM17 19h2v3h-2z',
  },
} satisfies Record<Upgrade, { name: string; detail: string; art: string }>

export function createShop(root: HTMLElement, trip: ReturnType<typeof journey>) {
  const dialog = root.querySelector<HTMLDialogElement>('#shop')!
  const open = root.querySelector<HTMLButtonElement>('#open-shop')!
  const balance = dialog.querySelector<HTMLElement>('#shop-coins')!
  const upgrades = dialog.querySelector<HTMLUListElement>('#shop-upgrades')!
  const status = dialog.querySelector<HTMLElement>('.shop-status')!
  const reward = root.querySelector<HTMLElement>('#coin-reward')!
  const cards = (Object.keys(stock) as Upgrade[]).map((key) => {
    const { name, detail, art } = stock[key]
    const price = costs[key]
    const card = document.createElement('li')
    card.className = 'shop-card'
    card.innerHTML = `
      <svg class="shop-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" shape-rendering="crispEdges"><path fill-rule="evenodd" d="${art}"/></svg>
      <div class="shop-item"><h3>${t(name)}</h3><p>${t(detail)}</p></div>
      <button type="button" data-upgrade="${key}"></button>`
    const button = card.querySelector('button')!
    button.onclick = () => {
      if (trip.buy(key)) status.textContent = t('{name} purchased.', { name: t(name) })
      refresh()
      if (button.disabled) dialog.querySelector<HTMLButtonElement>('header button')!.focus()
    }
    upgrades.append(card)
    return { key, name, price, button }
  })
  function refresh() {
    const coins = trip.coins
    const total = t(coins === 1 ? '{count} coin' : '{count} coins', { count: coins })
    if (balance.textContent !== total) balance.textContent = total
    const earned = trip.earned
    reward.hidden = earned <= 0
    const rewardText = t(earned === 1 ? '+{count} coin earned' : '+{count} coins earned', { count: earned })
    if (reward.textContent !== rewardText) reward.textContent = rewardText
    for (const { key, name, price, button } of cards) {
      const owned = trip.owned.includes(key)
      const label = owned ? t('Owned') : t('{count} coins', { count: price })
      if (button.textContent !== label) button.textContent = label
      button.disabled = owned || coins < price
      button.classList.toggle('owned', owned)
      button.setAttribute('aria-label', owned
        ? t('{name}, owned', { name: t(name) })
        : t('Buy {name} for {price} coins', { name: t(name), price }))
    }
  }
  open.onclick = () => {
    status.textContent = ''
    refresh()
    dialog.showModal()
  }
  refresh()
  return { refresh }
}
