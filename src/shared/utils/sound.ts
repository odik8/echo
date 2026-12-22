let context: AudioContext | undefined

export const enableAudio = () => {
  if (!window.AudioContext) return
  context ??= new AudioContext()
  void context.resume()
}

export const playNotification = () => {
  if (!context || context.state !== 'running') return
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.frequency.value = 740
  gain.gain.value = 0.08
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.25)
  oscillator.connect(gain).connect(context.destination)
  oscillator.start()
  oscillator.stop(context.currentTime + 0.26)
}
