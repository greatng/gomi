import type { Item } from '../game/sorting.ts'

export const tiers = ['Normal', 'Rare', 'Legendary', 'Epic'] as const
export type Tier = (typeof tiers)[number]
export interface Design {
  tier: Tier
  color: string
  accent: string
  ja: string
  label: string
}

// Each print has a matching ink and trim. Rules never depend on the print.
const prints: Record<Item, [string, string, string, string][]> = {
  ice: [
    ['いちご', 'BERRY', '#b44153', '#ed6674'],
    ['レモン', 'LEMON', '#a65326', '#ffd15c'],
    ['メロン', 'MELON', '#237445', '#9cd570'],
    ['ラムネ', 'SODA', '#135786', '#55bee2'],
  ],
  device: [
    ['冒険', 'QUEST', '#395387', '#e16a65'],
    ['忍者', 'NINJA', '#315c50', '#aee398'],
    ['魔法', 'MAGIC', '#703b75', '#ef98db'],
    ['勇者', 'HERO', '#b24937', '#f1cc69'],
  ],
  can: [
    ['ラムネ', 'RAMUNE', '#287684', '#64b6ba'],
    ['ゆず', 'YUZU', '#a65a17', '#ffd76f'],
    ['桜', 'SAKURA', '#82427c', '#f6b2dd'],
    ['もも', 'PEACH', '#af4461', '#ffb7af'],
  ],
  bottle: [
    ['緑茶', 'GREEN TEA', '#326442', '#89a86c'],
    ['麦茶', 'BARLEY TEA', '#874526', '#f0b750'],
    ['抹茶', 'MATCHA', '#394e23', '#acc053'],
    ['紅茶', 'BLACK TEA', '#7a2941', '#ef9b82'],
  ],
  bento: [
    ['梅', 'UME', '#ab4639', '#ffc47e'],
    ['幕の内', 'MAKUNOUCHI', '#24596a', '#86cebc'],
    ['黄金', 'GOLDEN', '#925b0a', '#fed564'],
    ['和風', 'WAFU', '#653e70', '#f7acbc'],
  ],
  carton: [
    ['牛乳', 'HIGHLAND MILK', '#306272', '#408596'],
    ['低脂肪', 'LIGHT MILK', '#236353', '#51aa89'],
    ['濃厚', 'RICH MILK', '#533378', '#bea4ed'],
    ['特選', 'PREMIUM MILK', '#863332', '#db6558'],
  ],
  news: [
    ['朝刊', 'MORNING EDITION', '#334b51', '#538177'],
    ['夕刊', 'EVENING EDITION', '#74383c', '#ab5847'],
    ['号外', 'EXTRA', '#6b3816', '#dc9433'],
    ['経済', 'BUSINESS DAILY', '#2a4169', '#4774a1'],
  ],
  box: [
    ['宅配', 'LOCAL POST', '#5e4934', '#caa36f'],
    ['青果', 'FRESH PRODUCE', '#24532d', '#72a05a'],
    ['速達', 'EXPRESS', '#313968', '#799ac8'],
    ['産直', 'FARM DIRECT', '#883533', '#db7754'],
  ],
  jar: [
    ['苺', 'STRAWBERRY JAM', '#9d463e', '#d46552'],
    ['杏', 'APRICOT JAM', '#b95c15', '#f0b040'],
    ['柚子', 'YUZU JAM', '#987317', '#ffda5c'],
    ['ぶどう', 'GRAPE JAM', '#623f78', '#9672b2'],
  ],
  issho: [
    ['一升瓶', 'RETURNABLE', '#80552e', '#9b543f'],
    ['若葉', 'RETURNABLE', '#365b43', '#d29b3f'],
    ['満月', 'RETURNABLE', '#47294e', '#e4aa41'],
    ['青空', 'RETURNABLE', '#344863', '#517fa4'],
  ],
  yogurt: [
    ['白桃', 'PEACH', '#b44865', '#ffbbbe'],
    ['プレーン', 'PLAIN', '#295d9e', '#85cfe3'],
    ['マンゴー', 'MANGO', '#ae5519', '#ffe572'],
    ['いちご', 'BERRY', '#be3842', '#ffa37c'],
  ],
  onigiri: [
    ['鮭', 'SALMON', '#c84c35', '#ffad72'],
    ['昆布', 'KOMBU', '#216453', '#bbd374'],
    ['ツナ', 'TUNA', '#344979', '#8ab4ed'],
    ['梅', 'PLUM', '#972343', '#ffa2a9'],
  ],
  pudding: [
    ['プリン', 'CUSTARD', '#a44621', '#ffce56'],
    ['抹茶', 'MATCHA', '#436535', '#add579'],
    ['黒糖', 'BROWN SUGAR', '#653044', '#e89b9d'],
    ['ココア', 'COCOA', '#63352a', '#df935e'],
  ],
}

export function edition(item: Item, tier: Tier): Design {
  const [ja, label, color, accent] = prints[item][tiers.indexOf(tier)]
  return { ja, label, color, accent, tier }
}

export function packaging(item: Item, seed: number, batch = 0): Design {
  let hash = seed >>> 0
  for (const ch of item) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619) >>> 0
  // Mix the batch into the seed independently of the delivery and scoring RNG.
  hash = Math.imul(hash ^ batch, 0x7feb352d)
  hash = Math.imul(hash ^ (hash >>> 15), 0x846ca68b)
  const roll = ((hash ^ (hash >>> 16)) >>> 0) / 2 ** 32
  return edition(item, roll < 0.6 ? 'Normal' : roll < 0.85 ? 'Rare' : roll < 0.95 ? 'Legendary' : 'Epic')
}

// The manual keeps the nickname from the first encounter with each print.
const titles = ['Captain', 'DJ', 'Professor', 'Ninja', 'Boss', 'Doctor', 'Baron', 'Shogun']
const aliases: Record<Item, string[]> = {
  ice: ['Chilly', 'Freeze', 'Slush', 'Snow'],
  device: ['Pixel', 'Glitch', 'Joystick', 'Beep'],
  can: ['Fizz', 'Pop', 'Burp', 'Bubbles'],
  bottle: ['Slurp', 'Steep', 'Oolong', 'Teapot'],
  bento: ['Pickles', 'Lunch', 'Chopsticks', 'Leftovers'],
  carton: ['Moo', 'Milkshake', 'Moochi', 'Udder'],
  news: ['Gossip', 'Scoop', 'Rumor', 'Headlines'],
  box: ['Flaps', 'Tape', 'Parcel', 'Boxy'],
  jar: ['Jam', 'Sticky', 'Jelly', 'Lid'],
  issho: ['Glug', 'Gulp', 'Clink', 'Gigabottle'],
  yogurt: ['Culture', 'Squish', 'Whey', 'Swirl'],
  onigiri: ['Riceball', 'Nori', 'Grains', 'Triangiri'],
  pudding: ['Wobble', 'Jiggle', 'Flan', 'Custard'],
}
export function nickname(item: Item, roll: number) {
  const words = aliases[item]
  return titles[roll % titles.length] + ' ' + words[Math.floor(roll / titles.length) % words.length]
}
