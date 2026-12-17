import type { Item } from './game.ts'

export interface Design {
  color: string
  accent: string
  ja: string
  label: string
}

// Each print has a matching ink and trim. Rules never depend on the print.
const prints: Record<Item, [string, string, string, string][]> = {
  can: [
    ['ラムネ', 'RAMUNE', '#287684', '#64b6ba'],
    ['ゆず', 'YUZU', '#a65a17', '#ffd76f'],
    ['もも', 'PEACH', '#af4461', '#ffb7af'],
  ],
  bottle: [
    ['緑茶', 'GREEN TEA', '#326442', '#89a86c'],
    ['麦茶', 'BARLEY TEA', '#874526', '#f0b750'],
    ['紅茶', 'BLACK TEA', '#7a2941', '#ef9b82'],
  ],
  bento: [
    ['梅', 'UME', '#ab4639', '#ffc47e'],
    ['幕の内', 'MAKUNOUCHI', '#24596a', '#86cebc'],
    ['和風', 'WAFU', '#653e70', '#f7acbc'],
  ],
  carton: [
    ['牛乳', 'HIGHLAND MILK', '#306272', '#408596'],
    ['低脂肪', 'LIGHT MILK', '#236353', '#51aa89'],
    ['特選', 'PREMIUM MILK', '#863332', '#db6558'],
  ],
  news: [
    ['朝刊', 'MORNING EDITION', '#334b51', '#538177'],
    ['夕刊', 'EVENING EDITION', '#74383c', '#ab5847'],
    ['経済', 'BUSINESS DAILY', '#2a4169', '#4774a1'],
  ],
  box: [
    ['宅配', 'LOCAL POST', '#5e4934', '#caa36f'],
    ['青果', 'FRESH PRODUCE', '#24532d', '#72a05a'],
    ['産直', 'FARM DIRECT', '#883533', '#db7754'],
  ],
  jar: [
    ['苺', 'STRAWBERRY JAM', '#9d463e', '#d46552'],
    ['杏', 'APRICOT JAM', '#b95c15', '#f0b040'],
    ['ぶどう', 'GRAPE JAM', '#623f78', '#9672b2'],
  ],
  issho: [
    ['一升瓶', 'RETURNABLE', '#80552e', '#9b543f'],
    ['若葉', 'RETURNABLE', '#365b43', '#d29b3f'],
    ['青空', 'RETURNABLE', '#344863', '#517fa4'],
  ],
  yogurt: [
    ['白桃', 'PEACH', '#b44865', '#ffbbbe'],
    ['プレーン', 'PLAIN', '#295d9e', '#85cfe3'],
    ['いちご', 'BERRY', '#be3842', '#ffa37c'],
  ],
  onigiri: [
    ['鮭', 'SALMON', '#c84c35', '#ffad72'],
    ['昆布', 'KOMBU', '#216453', '#bbd374'],
    ['梅', 'PLUM', '#972343', '#ffa2a9'],
  ],
  pudding: [
    ['プリン', 'CUSTARD', '#a44621', '#ffce56'],
    ['抹茶', 'MATCHA', '#436535', '#add579'],
    ['ココア', 'COCOA', '#63352a', '#df935e'],
  ],
}

export function packaging(item: Item, seed: number, batch = 0): Design {
  const options = prints[item]
  let hash = seed >>> 0
  for (const ch of item) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619) >>> 0
  const [ja, label, color, accent] = options[((hash % options.length) + batch) % options.length]
  return { ja, label, color, accent }
}
