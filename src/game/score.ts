export interface Score {
  score: number
  combo: number
  best: number
}

export function award<T extends Score>(s: T, points: number): T {
  const combo = s.combo + 1
  const score = s.score + points * Math.min(5, 1 + Math.floor(s.combo / 3))
  return { ...s, score, combo, best: Math.max(score, s.best) }
}
