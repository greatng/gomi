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

export function coinReward(stars: number, multiplier = 1) {
  if (!Number.isInteger(stars) || stars < 1 || stars > 3) return 0
  const amount = (10 + 5 * stars) * multiplier
  return Number.isSafeInteger(amount) && amount > 0 ? amount : 0
}

export function economy(saved: unknown, persist: (state: { coins: number; owned: Upgrade[] }) => void) {
  const data = saved && typeof saved === 'object' ? (saved as { coins?: unknown; owned?: unknown }) : {}
  const owned = readUpgrades(data.owned)
  let coins =
    typeof data.coins === 'number' && Number.isSafeInteger(data.coins) && data.coins >= 0 ? data.coins : 0
  const save = () => persist({ coins, owned: [...owned] })
  return {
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
    earn(stars: number, multiplier = 1) {
      const amount = Math.min(coinReward(stars, multiplier), Number.MAX_SAFE_INTEGER - coins)
      if (amount) {
        coins += amount
        save()
      }
      return amount
    },
  }
}
