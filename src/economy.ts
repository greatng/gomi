export type Upgrade = 'faucet' | 'press' | 'bench' | 'scissors' | 'belt' | 'decor'

export const costs: Readonly<Record<Upgrade, number>> = Object.freeze({
  faucet: 25,
  press: 40,
  bench: 60,
  scissors: 30,
  belt: 50,
  decor: 20,
})

function isUpgrade(value: unknown): value is Upgrade {
  return typeof value === 'string' && Object.hasOwn(costs, value)
}

export function readUpgrades(value: unknown): Upgrade[] {
  return Array.isArray(value) ? [...new Set(value.filter(isUpgrade))] : []
}

export function coinReward(index: number, stars: number, best: number) {
  if (!Number.isInteger(stars) || stars < 1 || stars > 3) return 0
  const district = Math.floor(index / 5)
  const firstClear = 2 + district + Math.floor((index % 5) / 2)
  const replay = 1 + Math.floor(district / 2)
  return best ? replay + Math.max(0, stars - best) : firstClear + stars
}

export function economy(saved: unknown, persist: (state: { coins: number; owned: Upgrade[] }) => void) {
  const data = saved && typeof saved === 'object' ? (saved as { coins?: unknown; owned?: unknown }) : {}
  const owned = readUpgrades(data.owned)
  let coins =
    typeof data.coins === 'number' && Number.isSafeInteger(data.coins) && data.coins >= 0 ? data.coins : 0
  const save = () => persist({ coins, owned: [...owned] })
  function credit(value: number) {
    if (!Number.isSafeInteger(value) || value <= 0) return 0
    const amount = Math.min(value, Number.MAX_SAFE_INTEGER - coins)
    coins += amount
    save()
    return amount
  }
  return {
    credit,
    get coins() {
      return coins
    },
    get owned() {
      return [...owned]
    },
    buy(upgrade: Upgrade) {
      if (!isUpgrade(upgrade) || owned.includes(upgrade) || coins < costs[upgrade]) return false
      coins -= costs[upgrade]
      owned.push(upgrade)
      save()
      return true
    },
  }
}
