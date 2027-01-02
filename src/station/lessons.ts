import { t } from '../localization/i18n'
import type { Upgrade } from '../campaign/economy'
import { characterLine } from '../characters/cast'
import type { Shift } from '../game/shift'
import { foodTarget, visitPhase } from '../game/visitors'
import type { Item } from '../game/sorting'

export const lessons: Record<Item, string[]> = {
  ice: ['Remove the wooden spoon and choose Burnable Waste.', 'Rinse the ice cup. Choose Plastic Packaging.'],
  device: [
    'Slide out the removable dry cell and choose Batteries.',
    'Send the handheld to Small Electronics.',
  ],
  can: [
    'Tap the can, then the sink to rinse it.',
    'Tap Empty Cans to recycle it. You can also drag pieces to their destinations.',
  ],
  bottle: [
    'Twist off the cap and peel the label. Sort both as Plastic Packaging.',
    'Select the bottle. Use the sink twice to empty and rinse it.',
    'Choose PET Bottles.',
  ],
  bento: [
    'Lift the lid and sort it as Plastic Packaging.',
    'Send leftover rice to Burnable Waste.',
    'Rinse the tray and sort it as Plastic Packaging.',
  ],
  carton: [
    'Select the carton and rinse it at the sink.',
    'Choose Scissors, then tap the carton to cut it open.',
    'Choose Press and tap the carton again. Sort it as Paper Cartons.',
  ],
  news: ['This bundle is already tied.', 'Select it and choose Newspapers.'],
  box: ['Choose Press, then tap the box to flatten it.', 'Send it to Cardboard.'],
  jar: ['Unscrew the lid and choose Metal Lids.', 'Rinse the jar, then choose Glass.'],
  issho: [
    'Remove the cap and choose Metal Lids.',
    'Rinse the bottle. The return mark means it goes to Store Return.',
  ],
  yogurt: [
    'Peel off the mixed-material lid. This town sorts it as Burnable Waste.',
    'Rinse the cup, then choose Plastic Packaging.',
  ],
  onigiri: ['Pull off the film and choose Plastic Packaging.', 'Send the remaining rice to Burnable Waste.'],
  pudding: [
    'Peel off the seal and sort it as Plastic Packaging.',
    'Rinse the pot and sort it as Plastic Packaging too.',
  ],
}
export const laboratory = [
  ['Cell', 'Use the stabilizer.', 'Send the cell to Radioactive Waste.'],
  [
    'Vial',
    'Remove the cap and band. Sort both as Parts.',
    'Use the stabilizer twice, then choose Specimens.',
  ],
  [
    'Pod',
    'Slide off the lid and choose Parts.',
    'Send the egg to Biohazard.',
    'Stabilize the pod and sort it as Parts.',
  ],
]
export function createLessons(root: HTMLElement) {
  const dialog = root.querySelector<HTMLDialogElement>('#lesson')!
  const seen = new Set<string>()
  let current: { key: string; afterClose?: () => void } | undefined
  dialog.addEventListener('close', () => {
    const lesson = current
    current = undefined
    if (!lesson) return
    seen.add(lesson.key)
    try {
      localStorage.setItem(lesson.key, 'yes')
    } catch {}
    lesson.afterClose?.()
  })

  function show(key: string, title: string, lines: string[], speaker: string, afterClose?: () => void) {
    if (current || seen.has(key)) return
    try {
      if (localStorage.getItem(key)) return
    } catch {}
    dialog.querySelector('.neighbor')?.remove()
    dialog.querySelector('form')!.insertAdjacentHTML('afterbegin', speaker)
    dialog.querySelector('h2')!.textContent = t(title)
    dialog.querySelector('ol')!.replaceChildren(
      ...lines.map((line) => {
        const li = document.createElement('li')
        li.textContent = t(line)
        return li
      }),
    )
    current = { key, afterClose }
    dialog.showModal()
  }

  return {
    dialog,
    crow(shift: Shift) {
      const visitor = shift.visitor
      if (visitor?.kind !== 'crow' || visitPhase(shift)?.locked) return
      const food = foodTarget(shift)
      show(
        'gomi.guide.v1.crow',
        'Meet Karasu the crow',
        [
          food
            ? t('The clock is paused. Karasu is after your {food}.', { food: t(food).toLowerCase() })
            : 'The clock is paused. Find Karasu on the conveyor.',
          'Tap Shoo on the crow before the six-second countdown ends.',
          'Missed it? Karasu returns the parcel after three seconds.',
        ],
        characterLine('crow', 'I’ve got my eye on that parcel!'),
        () => root.querySelector<HTMLButtonElement>(`[data-visitor="${visitor.id}"]`)?.focus(),
      )
    },
    show(item: Item, title: string, labIndex: number, manual: boolean, upgrades: Upgrade[] = []) {
      const lab = laboratory[labIndex]
      let key = 'gomi.guide.v1.' + (lab?.[0] ?? item) + (manual ? 'Tools' : '')
      let lines = lab ? lab.slice(1) : lessons[item]
      if (!manual && item === 'carton')
        lines = ['Rinse the carton at the sink. It flattens automatically.', 'Choose Paper Cartons.']
      if (!manual && item === 'box') lines = ['Tap the box to flatten it.', 'Choose Cardboard.']
      if (manual && (item === 'carton' || item === 'box')) {
        lines = [...lines]
        if (item === 'carton' && upgrades.includes('scissors')) {
          key += 'AutoCut'
          lines[1] = 'Your upgraded scissors cut open the carton after rinsing.'
        }
        if (upgrades.includes('press')) {
          key += 'AutoPress'
          if (item === 'carton')
            lines[2] = 'The machine flattens cut cartons when powered. Sort as Paper Cartons.'
          else lines[0] = 'The machine flattens the box automatically when powered.'
        }
      }
      show(key, lab?.[0] ?? title, lines, characterLine('cat', 'Let’s sort this together!'))
    },
  }
}
