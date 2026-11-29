let ctx: AudioContext | null = null

function getContext() {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const AudioCtor =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtor) return null
    ctx = new AudioCtor()
  }
  return ctx
}

/** Browsers only allow audio after a user gesture, so the context is resumed on the first tap. */
export function unlockAudio() {
  const audio = getContext()
  if (audio && audio.state === 'suspended') void audio.resume()
}

export function playChime() {
  const audio = getContext()
  if (!audio) return
  if (audio.state === 'suspended') void audio.resume()
  const start = audio.currentTime + 0.02
  const notes = [880, 660, 880, 1046]
  notes.forEach((freq, i) => {
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.type = 'square'
    osc.frequency.value = freq
    const t = start + i * 0.22
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.2)
    osc.connect(gain).connect(audio.destination)
    osc.start(t)
    osc.stop(t + 0.21)
  })
  if ('vibrate' in navigator) navigator.vibrate?.([300, 120, 300])
}
