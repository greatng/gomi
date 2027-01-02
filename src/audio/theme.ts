// ゴミ！もう一回！ / Gomi! One More Time!  •  4/4, 158 BPM, D major.
// One column per eighth note. Negative entries sustain the preceding note.
export const themeBpm = 158
export const themeSteps = 32 * 8
export type Pace = 'normal' | 'rush' | 'warning' | 'fever'
const chords = {
  G: [43, 59, 62, 66, 69],
  A: [45, 61, 64, 67, 71],
  F: [42, 57, 61, 64, 69],
  B: [47, 59, 62, 66, 69],
  E: [40, 59, 62, 64, 67],
  D: [38, 57, 61, 66, 69],
  C: [49, 57, 61, 64, 69],
  X: [42, 58, 61, 64, 68],
}
type Bar = [keyof typeof chords, ...number[]]
const score: Bar[] = [
  ['G', 74, 74, 0, 78, 81, -1, 79, 78],
  ['A', 76, 76, 0, 73, 74, -1, 76, 0],
  ['F', 78, 78, 0, 81, 85, 83, 81, 78],
  ['B', 83, -1, 0, 78, 0, 74, 76, 78],
  ['G', 71, 0, 74, 0, 78, -1, 76, 74],
  ['D', 69, 0, 74, 76, 78, 0, 76, 0],
  ['E', 67, 71, 0, 74, 76, -1, 74, 71],
  ['A', 73, -1, 76, 0, 81, 0, 79, 78],
  ['G', 71, 0, 74, 0, 78, 79, 81, 78],
  ['F', 69, 0, 73, 76, 78, -1, 76, 73],
  ['E', 71, 74, 76, 0, 79, 0, 78, 76],
  ['A', 73, -1, 0, 69, 73, 76, 81, 0],
  ['E', 76, -1, 74, 76, 79, -1, 76, 74],
  ['F', 78, -1, 76, 78, 81, -1, 78, 76],
  ['G', 79, 0, 78, 79, 83, 0, 81, 79],
  ['A', 76, 78, 79, 81, -1, 0, 81, 85],
  ['G', 86, -1, 86, 83, 81, -1, 79, 78],
  ['A', 76, 76, 0, 81, 85, -1, 83, 81],
  ['F', 78, 78, 0, 81, 85, 83, 81, 78],
  ['B', 83, -1, 0, 78, 0, 74, 76, 78],
  ['E', 79, 79, 0, 83, 86, -1, 83, 81],
  ['A', 85, -1, 81, 78, 76, 0, 78, 81],
  ['D', 86, -1, -1, 81, 78, 76, 74, 0],
  ['D', 0, 69, 74, 76, 78, 0, 81, 0],
  ['G', 74, 74, 0, 78, 81, -1, 79, 78],
  ['A', 76, 76, 0, 73, 74, -1, 76, 0],
  ['F', 78, 78, 0, 81, 85, 83, 81, 78],
  ['B', 83, -1, 0, 78, 0, 74, 76, 78],
  ['G', 79, 78, 79, 83, 86, -1, 83, 81],
  ['A', 85, 83, 81, 79, 76, -1, 78, 81],
  ['D', 86, -1, 81, 78, 74, -1, 0, 69],
  ['D', 74, -1, -1, 0, 0, 69, 71, 73],
]

export function createTheme(ctx: BaseAudioContext, output: AudioNode) {
  const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.3), ctx.sampleRate)
  let seed = 13
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    samples[i] = seed / 2 ** 31 - 1
  }
  // A short harmonic series keeps the arcade lead soft on phone speakers.
  const pulse = ctx.createPeriodicWave(
    new Float32Array(9),
    new Float32Array([0, 1, 0.36, 0.23, 0.03, 0.16, 0.08, 0.06, 0.02]),
  )
  function channel(time: number, length: number, level: number, pan: number) {
    const env = ctx.createGain()
    env.gain.setValueAtTime(0, time)
    env.gain.linearRampToValueAtTime(level, time + 0.004)
    env.gain.exponentialRampToValueAtTime(level * 0.62, time + length * 0.62)
    env.gain.exponentialRampToValueAtTime(0.00001, time + length)
    if (pan) {
      const stereo = ctx.createStereoPanner()
      stereo.pan.value = pan
      env.connect(stereo).connect(output)
    } else env.connect(output)
    return env
  }
  function tone(
    pitch: number,
    time: number,
    len: number,
    volume: number,
    wave: OscillatorType | 'pulse',
    pan = 0,
  ) {
    const osc = ctx.createOscillator()
    if (wave === 'pulse') osc.setPeriodicWave(pulse)
    else osc.type = wave
    osc.frequency.value = 440 * 2 ** ((pitch - 69) / 12)
    osc.connect(channel(time, len, volume, pan))
    osc.start(time)
    osc.stop(time + len + 0.01)
  }
  function hit(time: number, snare: boolean) {
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter()
    filter.type = snare ? 'bandpass' : 'highpass'
    filter.frequency.value = snare ? 2150 : 7100
    source.buffer = noise
    const len = snare ? 0.125 : 0.047
    source.connect(filter).connect(channel(time, len, snare ? 0.15 : 0.063, snare ? -0.1 : 0.28))
    source.start(time)
    source.stop(time + len)
  }
  function kick(time: number) {
    const osc = ctx.createOscillator()
    osc.frequency.setValueAtTime(169, time)
    osc.frequency.exponentialRampToValueAtTime(48, time + 0.065)
    osc.connect(channel(time, 0.19, 0.245, 0))
    osc.start(time)
    osc.stop(time + 0.2)
  }
  function play(index: number, time: number, pace: Pace, chapter?: number) {
    const keyChange = chapter === undefined ? 0 : [0, 2, -3, 4, 5, -2, -5, -7][chapter]
    if (chapter !== undefined) index += chapter * 32
    const t = 30 / { normal: themeBpm, rush: 168, fever: 176, warning: 172 }[pace]
    const bar = Math.floor(index / 8) % score.length,
      beat = index % 8
    const [key, ...line] = score[bar],
      [bass, ...chord] = chords[key]
    const chorus = bar >= 16 || pace !== 'normal'
    const quiet = bar === 0 || bar === 1 || (bar === 15 && beat >= 4) || (bar === 31 && beat >= 3)
    const pitch = line[beat] > 0 ? line[beat] + keyChange : line[beat]
    if (pitch > 0) {
      let steps = 1
      while (line[beat + steps] === -1) steps++
      const len = t * (steps - 0.12)
      tone(pitch, time, len, 0.139, 'pulse')
      tone(pitch, time + t * 1.5, len, 0.026, 'triangle', 0.58)
      if (chorus) tone(pitch - 12, time, len, 0.053, 'triangle', -0.22)
    }
    if (beat === 0 || beat === 3 || beat === 5 || beat === 7) {
      const p = bass + keyChange + (beat === 7 ? 12 : beat === 5 ? 7 : 0)
      tone(p, time, t * (beat === 0 ? 2.7 : 1.13), 0.202, 'triangle')
      tone(p + 12, time, t * 0.71, 0.037, 'pulse')
    }
    if (beat === 0 || beat === 3 || beat === 6) {
      chord.forEach((p, i) =>
        tone(
          p + keyChange,
          time + i * 0.007,
          t * (beat === 0 ? 2.3 : 1.06),
          0.051,
          'triangle',
          i % 2 ? 0.39 : -0.39,
        ),
      )
    }
    if (!quiet) {
      if ((beat % 2 === 0 && (chorus || beat % 4 === 0)) || (beat === 7 && bar % 4 === 3)) kick(time)
      if (beat % 4 === 2) {
        hit(time, true)
        tone(51, time, 0.1, 0.08, 'sine')
      }
      if (beat % 2 === 1) hit(time, false)
      if (bar >= 12 || pace !== 'normal') {
        tone(keyChange + chord[beat % 4] + 12, time + t / 2, t * 0.5, 0.035, 'square', -0.5)
        if (pace === 'fever')
          tone(keyChange + chord[(beat + 1) % 4] + 24, time, t * 0.45, 0.031, 'sine', 0.45)
      }
      if (bar % 8 === 7 && beat > 4) hit(time + t / 2, true)
    } else if (beat % 2 === 1) tone(keyChange + chord[beat % 4] + 12, time, t * 0.61, 0.055, 'triangle', -0.5)
    return t
  }
  function ending(time: number, won: boolean) {
    const notes = won ? [74, 78, 81, 86, 83, 85, 86, 93] : [78, 76, 74, 71, 69, 66, 64, 62]
    notes.forEach((p, i) => tone(p, time + i * 0.124, i === 7 ? 0.86 : 0.22, 0.14, 'pulse'))
    if (won) [38, 57, 62, 66, 69].forEach((p) => tone(p, time + 0.868, 1.3, 0.105, 'triangle'))
  }
  return { play, ending }
}
