import { scenarios, type CabinetScenario } from './cabinet'
import { collectibles, isCollectible, type Collectible } from './collectibles'
import type { createManual } from './manual'
import './cabinet.css'

const suggested: Partial<Record<CabinetScenario, Collectible>> = {
  rain: 'newsRare',
  water: 'bottleLegendary',
  outage: 'cartonLegendary',
}

export function cabinetBrief(
  root: HTMLElement,
  book: ReturnType<typeof createManual>,
  play: (scenario: CabinetScenario, equipped: Collectible) => void,
) {
  const dialog = root.querySelector<HTMLDialogElement>('#cabinet-brief')!
  const scenario = dialog.querySelector<HTMLSelectElement>('#cabinet-scenario')!
  const perk = dialog.querySelector<HTMLSelectElement>('#cabinet-perk')!
  const forecast = dialog.querySelector('#cabinet-forecast')!
  const note = dialog.querySelector('#cabinet-perk-note')!
  const start = dialog.querySelector<HTMLButtonElement>('#start-cabinet')!
  for (const [id, entry] of Object.entries(scenarios)) scenario.add(new Option(entry.title, id))

  function update() {
    const id = scenario.value as CabinetScenario
    const recommended = suggested[id]
    forecast.textContent = scenarios[id].detail +
      (recommended ? ' Suggested: ' + collectibles[recommended].name + '.' : '')
    note.textContent = isCollectible(perk.value)
      ? collectibles[perk.value].perk + ' Activates automatically once per shift.'
      : book.ownedPerks.length ? 'Choose a collectible to use this run.' : 'Collect a print from Inventory & hunts in the Discovery Manual.'
    start.disabled = !isCollectible(perk.value)
  }

  scenario.onchange = perk.onchange = update
  dialog.querySelector<HTMLFormElement>('#cabinet-launch')!.onsubmit = (event) => {
    event.preventDefault()
    if (!isCollectible(perk.value) || !book.equip(perk.value)) return
    dialog.close()
    play(scenario.value as CabinetScenario, perk.value)
  }

  return {
    dialog,
    open() {
      perk.replaceChildren(new Option(book.ownedPerks.length ? 'Choose a collectible' : 'No perks collected', ''))
      for (const id of book.ownedPerks) perk.add(new Option(collectibles[id].name, id))
      perk.value = book.equipped ?? ''
      update()
      dialog.showModal()
    },
  }
}
