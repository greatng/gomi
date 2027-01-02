import { portrait } from '../characters/portraits'
import type { ShareDataModel } from './share-model'
import { drawWorld } from '../campaign/world'
import { isThai, t } from '../localization/i18n'

const ink = '#203449'
const paper = '#fff4d4'
const gold = '#ffce65'
const teal = '#21655d'

// Rasterize local game art at export resolution, independent of the phone's viewport.
async function sprite(svg: string) {
  const image = new Image()
  const namespace = svg.includes('xmlns=') ? '' : 'xmlns="http://www.w3.org/2000/svg"'
  const source = svg.replace('<svg', `<svg ${namespace} width="240" height="240"`)
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source)
  await image.decode()
  return image
}

// Fixed bitmap lettering keeps the Japanese title intact on devices without CJK fonts.
const glyphs = [
  ['01111', '11000', '11000', '11011', '11001', '11001', '01111'],
  ['01110', '11011', '11011', '11011', '11011', '11011', '01110'],
  ['11011', '11111', '11111', '11011', '11011', '11011', '11011'],
  ['1111', '0110', '0110', '0110', '0110', '0110', '1111'],
  ['00000101', '11111000', '00001000', '00001000', '00001000', '00001000', '11111000'],
  ['111000', '000110', '110000', '001100', '000000', '111000', '000111'],
]

function logo(ctx: CanvasRenderingContext2D) {
  for (const [offset, color] of [
    [10, ink],
    [0, ink],
    [0, paper],
  ] as const) {
    let x = 216
    glyphs.forEach((rows, index) => {
      const unit = index < 4 ? 18 : 13
      const edge = color === ink ? 7 : 0
      rows.forEach((row, y) => {
        for (let i = 0; i < row.length; i++) {
          if (row[i] === '0') continue
          ctx.fillStyle = index < 4 || edge ? color : gold
          ctx.fillRect(
            x + i * unit - edge,
            50 + y * unit + (index < 4 ? 0 : 30) + offset - edge,
            unit + 2 * edge,
            unit + 2 * edge,
          )
        }
      })
      x += rows[0].length * unit + (index === 3 ? 38 : 22)
    })
  }
}

export async function renderCard(data: ShareDataModel): Promise<HTMLCanvasElement> {
  if (isThai) await document.fonts.load('16px "Gomi Thai"', 'ไทย').catch(() => [])
  const font = isThai ? '"Gomi Thai", "Noto Sans Thai", "Leelawadee UI", Tahoma, system-ui, sans-serif' : 'system-ui, sans-serif'
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const ctx = canvas.getContext('2d')!
  const icons = data.icons.length
    ? data.icons.slice(0, 5)
    : [portrait('crow'), portrait('robot'), portrait('tanuki')]
  const [cat, ...finds] = await Promise.all([portrait('cat'), ...icons].map(sprite))
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  function text(line: string, x: number, y: number, size: number, width: number, color = ink) {
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `bold ${size}px ${font}`
    ctx.fillText(line, x, y, width)
  }
  function sparkle(x: number, y: number, unit: number, color: string) {
    rect(x - 2 * unit, y, unit * 5, unit, color)
    rect(x, y - 2 * unit, unit, unit * 5, color)
    rect(x - unit, y - unit, unit * 3, unit * 3, color)
  }

  const map = document.createElement('canvas')
  drawWorld(map, -1)
  ctx.imageSmoothingEnabled = false
  rect(0, 0, 1080, 1350, ink)
  rect(0, 0, 1080, 150, '#a2ccd0')
  ctx.drawImage(map, 0, 150, 1080, 600)
  logo(ctx)
  sparkle(113, 106, 12, paper)
  sparkle(956, 127, 10, paper)
  ctx.drawImage(cat, 72, 288, 240, 240)
  sparkle(332, 365, 10, gold)
  sparkle(63, 421, 7, paper)

  // A perforated paper ticket overlays the lower half of the pixel map.
  rect(42, 512, 996, 660, ink)
  rect(52, 522, 976, 650, paper)
  for (let x = 52; x < 1028; x += 40) rect(x, 1172, 16, 12, paper)
  text(data.heading, 540, 596, 62, 890)
  for (let x = 96; x < 984; x += 28) rect(x, 661, 15, 5, '#cebb8d')
  data.stats.forEach(([label, value], index) => {
    const x = 240 + index * 300
    if (index) rect(x - 152, 697, 4, 110, '#cebb8d')
    text(value, x, 734, 70, 268, teal)
    text(label.toUpperCase(), x, 795, 31, 267)
  })
  finds.forEach((image, i) => {
    const x = 540 + (i - (finds.length - 1) / 2) * 174
    rect(x - 74, 856, 148, 130, '#d7ba80')
    rect(x - 74, 849, 148, 128, '#f6dfad')
    ctx.drawImage(image, x - 60, 852, 120, 120)
  })
  const words = data.joke.split(' ')
  ctx.font = `bold 44px ${font}`
  if (ctx.measureText(data.joke).width > 890) {
    let first: string
    let second: string
    if (isThai && typeof Intl.Segmenter === 'function') {
      const segments = [...new Intl.Segmenter('th', { granularity: 'word' }).segment(data.joke)]
      const split = segments.slice(1).reduce((best, { index }) => {
        const width = (at: number) => Math.max(
          ctx.measureText(data.joke.slice(0, at).trim()).width,
          ctx.measureText(data.joke.slice(at).trim()).width,
        )
        return width(index) < width(best) ? index : best
      }, segments[1]?.index ?? data.joke.length)
      first = data.joke.slice(0, split).trim()
      second = data.joke.slice(split).trim()
    } else {
      const mid = Math.floor(data.joke.length / 2)
      const split = words.reduce((best, _, i) => {
        const distance = (n: number) => Math.abs(words.slice(0, n).join(' ').length - mid)
        return distance(i) < distance(best) ? i : best
      }, 1)
      first = words.slice(0, split).join(' ')
      second = words.slice(split).join(' ')
    }
    text(first, 540, 1056, 44, 890)
    if (second) text(second, 540, 1113, 44, 890)
  } else text(data.joke, 540, 1084, 44, 890)

  sparkle(113, 1260, 9, gold)
  sparkle(958, 1260, 9, gold)
  text(t('YOUR TURN. PLAY GOMI!'), 540, 1262, 51, 750, gold)
  return canvas
}
