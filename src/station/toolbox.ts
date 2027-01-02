import { t } from '../localization/i18n'
import type { Tool } from '../game/tools'
export function createToolbox(root: HTMLElement, tell: (text: string) => void, blocked: () => boolean) {
  const panel = root.querySelector<HTMLElement>('#toolbox')!
  const buttons = Array.from(panel.querySelectorAll('button'))
  let selected: Tool | undefined
  function reset() {
    selected = undefined
    for (const button of buttons) button.setAttribute('aria-pressed', 'false')
  }
  for (const button of buttons)
    button.onclick = () => {
      if (blocked()) return
      const cancel = selected === button.dataset.tool
      reset()
      if (cancel) {
        tell('Hands ready.')
        return
      }
      selected = button.dataset.tool as Tool
      button.setAttribute('aria-pressed', 'true')
      tell(t('{tool} ready. Tap the item to use it.', { tool: button.textContent ?? '' }))
    }
  window.addEventListener('keydown', (event) => {
    if (
      panel.hidden ||
      event.repeat ||
      event.ctrlKey ||
      event.altKey ||
      event.metaKey ||
      root.querySelector('dialog[open]')
    )
      return
    if (event.key === '1' || event.key === '2') buttons[Number(event.key) - 1].click()
    if (event.key === 'Escape') reset()
  })
  return {
    reset,
    take() {
      const tool = selected
      reset()
      return tool
    },
    update(visible: boolean, next?: Tool, outage = false) {
      panel.hidden = !visible
      if (!visible || (outage && selected === 'press')) reset()
      const press = buttons.find((button) => button.dataset.tool === 'press')!
      press.disabled = outage
      press.title = outage ? t('Power outage') : ''
      for (const button of buttons) button.classList.toggle('recommended', button.dataset.tool === next)
    },
  }
}
