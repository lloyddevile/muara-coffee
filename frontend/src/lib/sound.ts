// Notification sound helpers. Browsers block audio until a user gesture, so
// the cashier/barista screens call unlockAudio() from the "Mulai Shift" button.

let audioCtx: AudioContext | null = null

type AudioContextCtor = typeof AudioContext

export async function unlockAudio(): Promise<boolean> {
  try {
    const Ctor: AudioContextCtor | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext
    if (!Ctor) return false
    if (!audioCtx) audioCtx = new Ctor()
    if (audioCtx.state === 'suspended') await audioCtx.resume()
    return audioCtx.state === 'running'
  } catch {
    return false
  }
}

function tone(ctx: AudioContext, freq: number, startAt: number, duration: number, volume: number) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(freq, startAt)
  gain.gain.setValueAtTime(0.0001, startAt)
  gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(startAt)
  osc.stop(startAt + duration + 0.05)
}

/** Plays a short two-tone "ding" notification. */
export function playDing() {
  const ctx = audioCtx
  if (!ctx) return
  if (ctx.state === 'suspended') {
    void ctx.resume()
  }
  try {
    const now = ctx.currentTime
    tone(ctx, 987.77, now, 0.28, 0.22) // B5
    tone(ctx, 1318.51, now + 0.16, 0.42, 0.24) // E6
  } catch {
    // audio is best-effort only
  }
}
