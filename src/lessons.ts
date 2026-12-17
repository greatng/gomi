import type { Item } from './game'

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
  let key = ''
  dialog.onclose = () => {
    seen.add(key)
    try {
      localStorage.setItem(key, 'yes')
    } catch {}
  }
  return {
    dialog,
    show(item: Item, title: string, labIndex: number, manual: boolean) {
      const lab = laboratory[labIndex]
      key = 'gomi.guide.v1.' + (lab?.[0] ?? item) + (manual ? 'Tools' : '')
      if (seen.has(key)) return
      try {
        if (localStorage.getItem(key)) return
      } catch {}
      let lines = lab ? lab.slice(1) : lessons[item]
      if (!manual && item === 'carton')
        lines = ['Rinse the carton at the sink. It flattens automatically.', 'Choose Paper Cartons.']
      if (!manual && item === 'box') lines = ['Tap the box to flatten it.', 'Choose Cardboard.']
      dialog.querySelector('h2')!.textContent = lab?.[0] ?? title
      dialog.querySelector('ol')!.replaceChildren(
        ...lines.map((line) => {
          const li = document.createElement('li')
          li.textContent = line
          return li
        }),
      )
      dialog.showModal()
    },
  }
}
