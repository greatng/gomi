// "Tuesday at the Station" — original 8-bar pulse melody, bass, harmony and noise.
export type Mood = 'normal' | 'rush' | 'fever' | 'warning' | 'won' | 'lost'
const tune = [
  [76, 0, 79, 81, 0, 79, 76, 72],
  [74, 76, 0, 72, 0, 69, 67, 0],
  [69, 72, 76, 0, 79, 0, 76, 74],
  [71, 0, 74, 76, 0, 74, 71, 67],
  [76, 79, 81, 84, 0, 81, 79, 76],
  [74, 0, 72, 69, 0, 67, 69, 72],
  [71, 74, 0, 79, 78, 74, 71, 69],
  [67, 0, 71, 74, 0, 79, 0, 0],
]
const chords = [
  [53, 69, 72, 76],
  [52, 67, 71, 74],
  [50, 65, 69, 72],
  [55, 67, 71, 74],
  [53, 69, 72, 76],
  [52, 67, 69, 72],
  [50, 66, 69, 74],
  [55, 67, 71, 74],
]

export function music(button: HTMLButtonElement) {
  let context: AudioContext | undefined
  let noise: AudioBuffer
  let enabled = true
  let mood: Mood = 'normal'
  let next = 0
  let index = 0
  try {
    enabled = localStorage.getItem('gomi.music') !== 'off'
  } catch {}
  const label = () => {
    button.textContent = enabled ? '♫ On' : '♫ Off'
    button.setAttribute('aria-pressed', String(enabled))
  }
  label()
  function note(
    pitch: number,
    time: number,
    length: number,
    volume: number,
    wave: OscillatorType = 'square',
  ) {
    if (!pitch || !context) return
    const osc = context.createOscillator(),
      gain = context.createGain()
    osc.type = wave
    osc.frequency.value = 440 * 2 ** ((pitch - 69) / 12)
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.linearRampToValueAtTime(volume, time + 0.006)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + length)
    osc.connect(gain).connect(context.destination)
    osc.start(time)
    osc.stop(time + length + 0.01)
  }
  function schedule() {
    if (!context || !enabled || document.hidden || context.state !== 'running') return
    next = Math.max(next, context.currentTime)
    while (next < context.currentTime + 0.12) {
      if (mood === 'won' || mood === 'lost') {
        if (index >= 8) return
        const melody = mood === 'won' ? [72, 76, 79, 84, 81, 83, 84, 91] : [76, 74, 72, 69, 67, 64, 62, 60]
        note(melody[index++], next, 0.4, 0.048)
        next += 0.14
        continue
      }
      const beat = index % 8,
        bar = Math.floor(index / 8) % 8,
        chord = chords[bar]
      const speed = { normal: 116, rush: 146, fever: 164, warning: 156 }[mood]
      const t = 30 / speed
      note(tune[bar][beat], next, t * 1.3, 0.038)
      if (beat % 2 === 0) note(chord[0] - 12 + (beat === 4 ? 7 : 0), next, t * 2, 0.12, 'triangle')
      if (beat % 4 === 2) chord.slice(1).forEach((p) => note(p, next, t * 0.7, 0.013))
      if (mood !== 'normal') {
        note(chord[1 + (beat % 3)] + 12, next + t / 2, t * 0.65, 0.021)
        const hit = context.createBufferSource(),
          gain = context.createGain()
        hit.buffer = noise
        gain.gain.setValueAtTime(beat % 4 === 2 ? 0.04 : 0.012, next)
        gain.gain.exponentialRampToValueAtTime(0.0001, next + 0.055)
        hit.connect(gain).connect(context.destination)
        hit.start(next)
      }
      if (mood === 'fever') note(tune[bar][beat] ? tune[bar][beat] + 12 : 0, next, t, 0.018)
      index++
      next += t
    }
  }
  function sync() {
    if (!window.AudioContext) return
    if (!enabled || document.hidden) {
      void context?.suspend()
      return
    }
    if (!context) {
      context = new AudioContext()
      noise = context.createBuffer(1, Math.ceil(context.sampleRate * 0.06), context.sampleRate)
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      setInterval(schedule, 50)
    }
    if (context.state === 'suspended') void context.resume().catch(() => {})
  }
  button.onclick = () => {
    enabled = !enabled
    try {
      localStorage.setItem('gomi.music', enabled ? 'on' : 'off')
    } catch {}
    label()
    sync()
  }
  document.addEventListener('visibilitychange', () => {
    if (context) sync()
  })
  for (const event of ['pointerdown', 'keydown'])
    document.addEventListener(event, (e) => {
      if (e.target !== button && (!context || context.state === 'suspended')) sync()
    })
  return (value: Mood) => {
    if (value === mood) return
    if ([value, mood].some((m) => m === 'won' || m === 'lost')) index = 0
    mood = value
  }
}
