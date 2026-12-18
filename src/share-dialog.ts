import type { ShareDataModel } from './share-model'
import { renderCard } from './share-card'
import './share-dialog.css'

export function openShare(data: ShareDataModel) {
  if (document.querySelector('#share-dialog[open]')) return
  const dialog = document.createElement('dialog')
  dialog.id = 'share-dialog'
  dialog.setAttribute('aria-labelledby', 'share-title')
  dialog.innerHTML = `
    <div class="postcard-header">
      <h2 id="share-title">Share your Gomi card</h2>
      <button type="button" id="share-close" aria-label="Close share preview" autofocus>×</button>
    </div>
    <div class="postcard-body">
      <img id="share-preview" hidden>
      <div class="postcard-options">
        <p id="share-caption" tabindex="0"></p>
        <div class="postcard-actions">
          <button type="button" id="share-native" disabled>Share</button>
          <a id="share-save" download="gomi-card.png" hidden>Save image</a>
          <button type="button" id="share-copy">Copy text</button>
        </div>
        <div role="status" id="share-status">Drawing your card…</div>
      </div>
    </div>`
  const preview = dialog.querySelector('img')!
  const caption = dialog.querySelector<HTMLElement>('#share-caption')!
  const status = dialog.querySelector<HTMLElement>('#share-status')!
  const save = dialog.querySelector('a')!
  const share = dialog.querySelector<HTMLButtonElement>('#share-native')!
  const text = [data.caption, data.url].filter(Boolean).join('\n')
  caption.textContent = text
  preview.alt = [data.heading, data.joke, ...data.stats.map(([label, value]) => label + ' ' + value)].join(
    '. ',
  )
  share.hidden = typeof navigator.share !== 'function'
  const payload: ShareData = { title: 'Gomi · ゴミ', text: data.caption }
  if (data.url) payload.url = data.url
  let objectURL: string | undefined
  dialog.querySelector<HTMLButtonElement>('#share-close')!.onclick = () => dialog.close()
  dialog.onclose = () => {
    if (objectURL) URL.revokeObjectURL(objectURL)
    dialog.remove()
  }
  dialog.querySelector<HTMLButtonElement>('#share-copy')!.onclick = async () => {
    try {
      await navigator.clipboard.writeText(text)
      status.textContent = 'Copied! Paste it with your card.'
    } catch {
      caption.focus()
      const range = document.createRange()
      range.selectNodeContents(caption)
      const selection = window.getSelection()
      selection?.removeAllRanges()
      selection?.addRange(range)
      status.textContent = 'Use Copy on the selected text.'
    }
  }
  share.onclick = async () => {
    share.disabled = true
    try {
      await navigator.share(payload)
      status.textContent = ''
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
      status.textContent = objectURL
        ? 'Sharing unavailable. Save the image and copy the text instead.'
        : 'Sharing unavailable. Copy the text instead.'
    } finally {
      share.disabled = false
    }
  }
  document.body.append(dialog)
  dialog.showModal()

  async function prepare() {
    try {
      const canvas = await renderCard(data)
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
      if (!dialog.open) return
      if (!blob) throw new Error('No image')
      objectURL = URL.createObjectURL(blob)
      preview.src = save.href = objectURL
      preview.hidden = save.hidden = false
      if (!share.hidden) {
        const files = [new File([blob], save.download, { type: blob.type })]
        if (navigator.canShare?.({ ...payload, files })) payload.files = files
        else share.textContent = 'Share text'
      }
      status.textContent = ''
    } catch {
      status.textContent = 'Card unavailable. You can still share the text.'
      share.textContent = 'Share text'
    } finally {
      share.disabled = false
    }
  }
  void prepare()
}
