const width = 360
const height = 200

const landmarks: [number, number][] = [
  [37, 101],
  [107, 98],
  [171, 87],
  [234, 86],
  [295, 70],
  [299, 144],
  [196, 154],
  [89, 153],
]
export const pins: [number, number][] = landmarks.map(([x, y]) => [
  (x / width) * 100,
  ((y - 24) / height) * 100,
])

export function drawWorld(canvas: HTMLCanvasElement, chapter: number) {
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.imageSmoothingEnabled = false
  const r = (x: number, y: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c
    ctx.fillRect(x, y, w, h)
  }
  function poly(points: [number, number][], color: string) {
    // Rasterize diagonal edges at map resolution instead of smoothing them.
    const first = Math.max(0, Math.floor(Math.min(...points.map((p) => p[1]))))
    const last = Math.min(height, Math.ceil(Math.max(...points.map((p) => p[1]))))
    for (let y = first; y < last; y++) {
      const hits: number[] = []
      for (let i = 0; i < points.length; i++) {
        const [x0, y0] = points[i]
        const [x1, y1] = points[(i + 1) % points.length]
        if (y0 > y + 0.5 === y1 > y + 0.5) continue
        hits.push(x0 + ((x1 - x0) * (y + 0.5 - y0)) / (y1 - y0))
      }
      hits.sort((a, b) => a - b)
      for (let i = 0; i < hits.length; i += 2)
        r(Math.round(hits[i]), y, Math.round(hits[i + 1]) - Math.round(hits[i]), 1, color)
    }
  }
  const ink = '#354653',
    cream = '#f1e2b1',
    red = '#b65a50',
    blue = '#557b89'
  r(0, 0, width, height, '#a2ccd0')
  r(0, 35, width, 32, '#b5d7cf')
  r(0, 59, width, 27, '#cfdfc7')
  r(64, 9, 15, 15, '#f0db9f')
  r(61, 12, 21, 9, '#f0db9f')
  for (const [x, y, w] of [
    [11, 20, 28],
    [87, 31, 22],
    [193, 18, 36],
    [274, 25, 36],
    [324, 12, 26],
  ]) {
    r(x, y + 4, w, 4, '#e2ead3')
    r(x + 5, y, w - 13, 8, '#eeeed7')
    r(x + 13, y - 3, 8, 6, '#eeeed7')
  }
  poly(
    [
      [0, 73],
      [42, 41],
      [60, 55],
      [89, 34],
      [124, 63],
      [160, 42],
      [192, 65],
      [224, 44],
      [278, 73],
      [360, 51],
      [360, 99],
      [0, 99],
    ],
    '#89a6a0',
  )
  poly(
    [
      [49, 79],
      [124, 65],
      [150, 49],
      [179, 23],
      [201, 46],
      [239, 73],
      [275, 82],
    ],
    '#728c8b',
  )
  poly(
    [
      [155, 48],
      [179, 23],
      [199, 44],
      [192, 42],
      [190, 47],
      [183, 40],
      [177, 44],
      [171, 39],
      [164, 48],
    ],
    '#ebecd1',
  )
  poly(
    [
      [0, 79],
      [45, 64],
      [69, 71],
      [110, 62],
      [145, 74],
      [177, 69],
      [215, 70],
      [253, 61],
      [291, 69],
      [331, 58],
      [360, 63],
      [360, 99],
      [0, 99],
    ],
    '#72947e',
  )
  r(0, 88, width, 112, '#77a391')
  r(0, 112, width, 88, '#6c9e94')
  r(0, 169, width, 31, '#578e8d')
  for (let i = 0; i < 135; i++) {
    const x = (i * 109 + 37) % 360,
      y = 86 + ((i * 37) % 111)
    r(x, y, 3 + (i % 5), 1, i % 4 ? '#89b1a0' : '#bdd0b3')
  }
  const island: [number, number][] = [
    [0, 88],
    [20, 77],
    [65, 75],
    [101, 72],
    [125, 77],
    [156, 68],
    [202, 72],
    [231, 61],
    [278, 66],
    [313, 59],
    [338, 72],
    [341, 91],
    [325, 105],
    [334, 120],
    [350, 130],
    [352, 152],
    [326, 166],
    [311, 163],
    [284, 180],
    [223, 174],
    [184, 183],
    [137, 176],
    [105, 185],
    [70, 172],
    [52, 157],
    [22, 154],
    [13, 129],
    [0, 118],
  ]
  poly(
    island.map(([x, y]) => [x, y + 5]),
    '#c0bc8d',
  )
  poly(island, '#92a779')
  poly(
    [
      [0, 90],
      [24, 80],
      [70, 79],
      [106, 75],
      [125, 81],
      [155, 71],
      [196, 77],
      [232, 66],
      [278, 69],
      [315, 64],
      [337, 76],
      [311, 85],
      [337, 129],
      [317, 151],
      [275, 165],
      [249, 169],
      [225, 158],
      [188, 164],
      [137, 158],
      [106, 174],
      [83, 165],
      [69, 142],
      [42, 143],
      [19, 127],
      [0, 118],
    ],
    '#a7b881',
  )
  function onLand(x: number, y: number) {
    let inside = false
    for (let i = 0; i < island.length; i++) {
      const [ax, ay] = island[i]
      const [bx, by] = island[(i + 1) % island.length]
      if (ay > y !== by > y && x < ax + ((bx - ax) * (y - ay)) / (by - ay)) inside = !inside
    }
    return inside
  }
  for (let i = 0; i < 122; i++) {
    const x = 16 + ((i * 53) % 319),
      y = 80 + ((i * 29) % 91)
    if (onLand(x, y) && onLand(x + 3, y + 1)) {
      r(x, y, 3, 1, i % 3 ? '#93a773' : '#c0c48c')
      if (i % 3 === 0) r(x + 1, y - 1, 1, 3, '#849973')
    }
  }
  function trail(points: [number, number][]) {
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1],
        [x, y] = points[i]
      const steps = Math.max(Math.abs(a - x), Math.abs(b - y))
      for (let t = 0; t <= steps; t++)
        r(
          Math.round(a + ((x - a) * t) / steps) - 2,
          Math.round(b + ((y - b) * t) / steps) - 2,
          5,
          6,
          '#bcac78',
        )
    }
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1],
        [x, y] = points[i]
      const steps = Math.max(Math.abs(a - x), Math.abs(b - y))
      for (let t = 0; t <= steps; t++)
        r(
          Math.round(a + ((x - a) * t) / steps) - 1,
          Math.round(b + ((y - b) * t) / steps) - 1,
          3,
          4,
          '#e3cc93',
        )
    }
  }
  trail([
    [10, 109],
    [37, 108],
    [87, 110],
    [110, 105],
    [151, 109],
    [167, 97],
    [197, 101],
    [240, 99],
    [266, 101],
    [298, 87],
    [315, 97],
    [305, 115],
    [311, 135],
    [296, 156],
    [260, 161],
    [222, 151],
    [195, 164],
    [160, 165],
    [134, 158],
    [89, 165],
    [71, 150],
  ])
  function tree(x: number, y: number, pink = false) {
    const a = pink ? '#ce8190' : '#6b916b',
      b = pink ? '#eeb0ad' : '#85a97b'
    r(x - 1, y - 7, 2, 9, '#79634b')
    r(x - 5, y - 12, 10, 6, a)
    r(x - 7, y - 10, 14, 4, a)
    r(x - 4, y - 14, 7, 7, b)
    r(x + 1, y - 12, 4, 4, b)
    r(x - 6, y - 14, 3, 2, pink ? '#f3d2b1' : b)
  }
  for (const [x, y] of [
    [12, 100],
    [25, 112],
    [46, 85],
    [55, 102],
    [37, 87],
    [61, 111],
  ])
    tree(x, y, true)
  for (const [x, y] of [
    [18, 125],
    [49, 130],
    [70, 93],
    [78, 121],
    [93, 84],
    [124, 119],
    [142, 96],
    [152, 119],
    [187, 114],
    [206, 103],
    [211, 82],
    [237, 119],
    [248, 112],
    [259, 82],
    [272, 87],
    [323, 107],
    [332, 133],
    [324, 154],
    [276, 171],
    [243, 160],
    [207, 173],
    [173, 151],
    [158, 173],
    [139, 145],
    [112, 164],
    [81, 174],
    [67, 153],
    [57, 139],
    [105, 132],
  ])
    tree(x, y)
  function building(x: number, y: number, w: number, h: number, wall: string, roof: string) {
    r(x - w / 2 + 3, y - 3, w + 4, 5, '#778c68')
    r(x - w / 2, y - h, w, h, ink)
    r(x - w / 2 + 1, y - h + 2, w - 2, h - 3, wall)
    r(x - w / 2 - 2, y - h - 2, w + 4, 4, roof)
    r(x - w / 2 - 1, y - h - 3, w + 2, 1, '#e1c5a0')
  }
  function windows(x: number, y: number, n: number, step: number) {
    for (let i = 0; i < n; i++) {
      r(x + i * step, y, 4, 5, ink)
      r(x + i * step + 1, y + 1, 2, 3, '#a8c7bd')
    }
  }
  function home(x: number, y: number, s: number) {
    building(x, y, s, 10, cream, red)
    poly(
      [
        [x - s / 2 - 3, y - 11],
        [x, y - 22],
        [x + s / 2 + 3, y - 11],
      ],
      red,
    )
    r(x - 2, y - 8, 4, 7, ink)
  }
  home(37, 104, 18)
  home(19, 118, 12)
  home(54, 116, 14)
  r(62, 102, 7, 2, '#d99c76')
  r(63, 104, 5, 1, '#d99c76')
  // Konbini illuminated fascia and vending machine.
  building(107, 102, 31, 17, '#d5deb9', '#5e8780')
  r(91, 89, 32, 2, '#d68e56')
  r(91, 91, 32, 2, '#65977d')
  r(92, 95, 28, 5, ink)
  for (let i = 0; i < 5; i++) r(94 + i * 5, 96, 3, 3, '#a5c1b9')
  r(124, 95, 4, 7, '#b95d58')
  r(125, 96, 2, 3, cream)
  // School clock tower and fenced playground.
  building(171, 93, 35, 16, cream, '#597b87')
  building(171, 88, 10, 19, cream, blue)
  r(168, 74, 6, 6, ink)
  r(169, 75, 4, 4, '#fff0c8')
  r(171, 76, 1, 2, ink)
  windows(156, 82, 2, 6)
  windows(178, 82, 2, 6)
  r(162, 95, 21, 3, '#d7b780')
  // Supermarket canopy and crates.
  building(234, 94, 32, 18, '#d7d5a8', '#738c68')
  for (let i = 0; i < 8; i++) r(218 + i * 4, 81, 4, 4, i % 2 ? cream : red)
  r(220, 86, 27, 7, '#789b87')
  r(228, 86, 2, 7, ink)
  r(239, 86, 2, 7, ink)
  r(216, 92, 5, 3, '#d2a268')
  r(248, 90, 5, 4, '#bd8555')
  // Tokyo Station brick wings and twin roof domes.
  building(294, 80, 45, 18, '#ba7764', '#566e79')
  for (const x of [278, 310]) {
    r(x - 4, 62, 9, 15, '#b76f5e')
    poly(
      [
        [x - 6, 64],
        [x - 4, 58],
        [x, 55],
        [x + 4, 58],
        [x + 6, 64],
      ],
      '#596f79',
    )
  }
  building(294, 79, 11, 18, '#d08a71', '#596f79')
  windows(275, 68, 7, 6)
  r(292, 72, 5, 7, ink)
  r(272, 81, 45, 2, '#c1a989')
  // Festival gate, paper lanterns and stalls.
  building(288, 151, 18, 10, '#d9aa79', red)
  building(312, 151, 14, 11, cream, '#6c9391')
  r(280, 138, 34, 3, '#af4f48')
  r(284, 136, 27, 2, '#c76753')
  for (const x of [284, 310]) r(x, 141, 3, 14, '#9f4c46')
  for (let i = 0; i < 7; i++) r(282 + i * 5, 145 + (i % 2), 3, 3, i % 2 ? '#eaa458' : '#f5cf7f')
  // Industrial chimneys, tanks and factory roof.
  for (const x of [187, 204]) {
    r(x, 131, 5, 21, '#8d7770')
    r(x - 1, 130, 7, 3, '#a67464')
    r(x, 135, 5, 3, cream)
    r(x - 4, 125, 6, 2, '#b8c4a5')
    r(x - 9, 122, 8, 3, '#c1c8aa')
  }
  building(195, 160, 37, 14, '#abc0a3', '#637f80')
  for (let i = 0; i < 3; i++)
    poly(
      [
        [177 + i * 12, 147],
        [184 + i * 12, 140],
        [190 + i * 12, 147],
      ],
      blue,
    )
  windows(180, 151, 5, 7)
  // District 13 sealed lab and its luminous signal dish.
  building(89, 160, 31, 19, '#74878a', '#526877')
  r(74, 143, 30, 3, '#93a9a1')
  r(78, 149, 6, 6, '#9cccaf')
  r(95, 149, 6, 6, '#9cccaf')
  r(86, 149, 7, 10, ink)
  r(89, 152, 2, 4, '#c3dc98')
  poly(
    [
      [80, 131],
      [89, 122],
      [104, 133],
      [95, 140],
      [87, 139],
    ],
    '#647785',
  )
  r(89, 134, 8, 2, '#abc7ab')
  r(94, 136, 2, 6, ink)
  r(85, 126, 4, 4, '#dece78')
  // Marine details and fine coastal surf.
  for (const [x, y] of [
    [37, 171],
    [71, 193],
    [124, 188],
    [164, 192],
    [230, 188],
    [321, 175],
    [339, 114],
    [14, 153],
  ]) {
    r(x, y, 11, 1, '#b0c5a8')
    r(x + 3, y + 2, 5, 1, '#87b0a1')
  }
  poly(
    [
      [245, 190],
      [264, 190],
      [260, 194],
      [250, 194],
    ],
    '#dfd0a3',
  )
  r(254, 180, 1, 10, '#455e65')
  poly(
    [
      [255, 180],
      [255, 189],
      [261, 188],
    ],
    '#eee2b4',
  )
  const active = landmarks[chapter]
  if (active) {
    const [x, y] = active
    const ring = '#f6e29b'
    for (const offset of [-1, 1]) {
      r(x + offset * 21 - 1, y - 14, 2, 7, ring)
      r(x + offset * 21 - 1, y + 2, 2, 7, ring)
      r(x + offset * 18 - 2, y - 15, 5, 2, ring)
      r(x + offset * 18 - 2, y + 8, 5, 2, ring)
    }
  }
}
