export const shiftSeconds = 180
export const overflowGrace = 8
export const maxLives = 3
export const feverSeconds = 12
export const feverCombo = 6
export const arrivalTimes = [12, 24, 36, 42, 46, 50, 61, 76, 91, 106, 112, 116, 120, 135]

export function isRush(elapsed: number) {
  return (elapsed >= 40 && elapsed < 52) || (elapsed >= 108 && elapsed < 122)
}

export function starRating(done: number) {
  return Math.min(3, Math.floor(done / 6))
}
