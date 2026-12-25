/**
 * Safe, subtle tactile feedback (haptics + soft synthesized Web Audio pops)
 * Zero external assets, zero errors on unsupported devices.
 */

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!audioCtx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

export function triggerHaptic(kind: 'tap' | 'complete' | 'undo' | 'celebrate', enabled = true): void {
  if (!enabled || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    if (kind === 'tap') navigator.vibrate(10);
    else if (kind === 'undo') navigator.vibrate(12);
    else if (kind === 'complete') navigator.vibrate([16, 36, 22]);
    else if (kind === 'celebrate') navigator.vibrate([20, 40, 20, 40, 35]);
  } catch {
    // Ignore vibration restrictions silently
  }
}

export function playSoftChime(kind: 'tap' | 'complete' | 'undo' | 'celebrate', enabled = true): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    const tone = (freq: number, start: number, duration: number, peakGain: number, type: OscillatorType = 'sine') => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + duration + 0.02);
    };

    if (kind === 'tap') {
      tone(520, 0, 0.06, 0.028, 'sine');
    } else if (kind === 'undo') {
      tone(340, 0, 0.08, 0.026, 'sine');
    } else if (kind === 'complete') {
      // Gentle ascending harmonic two-note pop
      tone(587.33, 0, 0.14, 0.045, 'triangle'); // D5
      tone(880, 0.055, 0.22, 0.04, 'sine'); // A5
    } else if (kind === 'celebrate') {
      // Warm soft major triad chord arpeggio
      tone(523.25, 0, 0.22, 0.042, 'triangle'); // C5
      tone(659.25, 0.07, 0.26, 0.042, 'sine'); // E5
      tone(783.99, 0.14, 0.34, 0.045, 'sine'); // G5
      tone(1046.5, 0.21, 0.48, 0.036, 'sine'); // C6
    }
  } catch {
    // Audio playback silently ignored if blocked
  }
}
