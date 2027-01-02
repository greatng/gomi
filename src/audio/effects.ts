let audio: AudioContext | undefined

export function sound(kind: 'cut' | 'press' | 'click' | 'peel' | 'water' | 'drop' | 'done') {
  const Context = window.AudioContext
  if (!Context) return
  audio ??= new Context()
  if (audio.state === 'suspended') void audio.resume().catch(() => {})
  const context = audio
  const now = context.currentTime
  if (kind === 'cut' || kind === 'peel' || kind === 'water') {
    const duration = kind === 'water' ? 0.55 : 0.18
    const buffer = context.createBuffer(1, Math.floor(context.sampleRate * duration), context.sampleRate)
    const samples = buffer.getChannelData(0)
    for (let index = 0; index < samples.length; index++) {
      samples[index] = (Math.random() * 2 - 1) * Math.sin((Math.PI * index) / samples.length)
    }
    const source = context.createBufferSource()
    source.buffer = buffer
    const filter = context.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = kind === 'water' ? 1150 : kind === 'cut' ? 4900 : 2100
    const gain = context.createGain()
    gain.gain.value = 0.18
    source.connect(filter).connect(gain).connect(context.destination)
    source.start(now)
    return
  }
  const frequencies =
    kind === 'press' ? [135, 74] : kind === 'done' ? [523.25, 783.99] : kind === 'click' ? [450] : [190]
  frequencies.forEach((frequency, index) => {
    const start = now + index * 0.14
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = kind === 'click' ? 'triangle' : 'sine'
    oscillator.frequency.setValueAtTime(frequency, start)
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(0.19, start + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.19)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start(start)
    oscillator.stop(start + 0.2)
  })
}
