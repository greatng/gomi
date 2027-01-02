import { isThai, t } from '../localization/i18n'
import type { Item } from '../game/sorting'

const notices: Record<Item, [string, string]> = {
  ice: ['かき氷', 'SHAVED ICE'],
  device: ['小型家電', 'ELECTRONICS'],
  can: ['空き缶', 'EMPTY CANS'],
  bottle: ['ペットボトル', 'PET BOTTLES'],
  yogurt: ['プラ容器包装', 'PLASTIC PACKAGING'],
  onigiri: ['プラ容器包装', 'PLASTIC PACKAGING'],
  pudding: ['プラ容器包装', 'PLASTIC PACKAGING'],
  bento: ['プラ容器包装', 'PLASTIC PACKAGING'],
  carton: ['紙パック', 'PAPER CARTONS'],
  news: ['新聞紙', 'NEWSPAPERS'],
  box: ['段ボール', 'CARDBOARD'],
  jar: ['空きびん', 'GLASS'],
  issho: ['一升びん', '1.8 L BOTTLE'],
}

let current: Item
export function drawCalendar(item: Item) {
  current = item
  paint(item)
  const fonts = [document.fonts.load('38px DotGothic', '火曜日')]
  if (isThai) fonts.push(document.fonts.load('17px "Gomi Thai"', 'วันอังคาร'))
  void Promise.all(fonts).then(() => {
    if (current === item) paint(item)
  })
}

const paper = '#fff6dc'
const ink = '#243749'

function paint(item: Item) {
  const lab = document.querySelector('main')!.dataset.district === 'lab'
  const [ja, en] = lab
    ? [
        ['動力電池', 'ENERGY CELL'],
        ['検体びん', 'SPECIMEN VIAL'],
        ['卵カプセル', 'EGG POD'],
      ][['can', 'bottle', 'bento'].indexOf(item)]
    : notices[item]
  const canvas = document.querySelector<HTMLCanvasElement>('#calendar')!
  canvas.setAttribute('aria-label', t('Tuesday collection · {category}', { category: t(en) }))
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = paper
  ctx.fillRect(4, 19, 412, 346)
  ctx.strokeStyle = ink
  ctx.lineWidth = 5
  ctx.strokeRect(4, 19, 412, 346)
  ctx.fillStyle = '#326442'
  ctx.fillRect(7, 22, 406, 67)
  ctx.fillStyle = paper
  ctx.font = '38px DotGothic, sans-serif'
  ctx.fillText(lab ? '第十三地区' : '資源回収', 25, 67)
  ctx.font = 'bold 16px "Gomi Thai", system-ui'
  ctx.fillText(t(lab ? 'DISTRICT 13' : 'COLLECTION DAY'), 241, 63)
  ctx.fillStyle = '#89988b'
  for (const x of [84, 329]) {
    ctx.fillRect(x, 2, 13, 33)
    ctx.strokeRect(x, 2, 13, 33)
  }
  ctx.fillStyle = '#ad422c'
  ctx.font = '82px DotGothic, sans-serif'
  ctx.fillText('火曜日', 25, 195)
  ctx.font = 'bold 28px "Gomi Thai", system-ui'
  ctx.fillText(t('TUESDAY'), 27, 236)
  ctx.strokeStyle = '#a5a990'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(27, 256)
  ctx.lineTo(390, 256)
  ctx.stroke()
  ctx.fillStyle = '#326442'
  ctx.font = '32px DotGothic, sans-serif'
  ctx.fillText(ja, 26, 307)
  ctx.font = 'bold 17px "Gomi Thai", system-ui'
  ctx.fillText(t(en), 28, 337, 265)
  ctx.strokeStyle = '#326442'
  ctx.lineWidth = 5
  ctx.lineJoin = 'round'
  ctx.beginPath()
  if (item === 'can' || item === 'jar' || item === 'carton') {
    ctx.roundRect(333, 277, 42, 63, 6)
    ctx.moveTo(333, 286)
    ctx.lineTo(375, 286)
    ctx.moveTo(333, 331)
    ctx.lineTo(375, 331)
    ctx.stroke()
    return
  }
  if (item === 'bento' || item === 'news' || item === 'box') {
    ctx.roundRect(309, 287, 80, 47, 8)
    ctx.moveTo(353, 288)
    ctx.lineTo(353, 333)
    ctx.stroke()
    return
  }
  ctx.moveTo(345, 277)
  ctx.lineTo(361, 277)
  ctx.lineTo(361, 292)
  ctx.lineTo(369, 306)
  ctx.lineTo(369, 336)
  ctx.lineTo(337, 336)
  ctx.lineTo(337, 306)
  ctx.lineTo(345, 292)
  ctx.closePath()
  ctx.stroke()
}
