// Kebun Senja: every sound is synthesised in code with WebAudio — no audio files,
// no network, nothing borrowed. One file, one job: the garden's own little voice.

let context = null;
let muted = false;

/** The browser only lets sound start after a gesture; call this from the first one. */
export function unlockAudio() {
  try {
    if (!context) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      context = new AudioContextClass();
    }
    if (context.state === 'suspended') void context.resume();
  } catch {
    context = null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, startAt, duration, type = 'sine', volume = 0.12) {
  if (!context || muted) return;
  try {
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, context.currentTime + startAt);
    gain.gain.setValueAtTime(0.0001, context.currentTime + startAt);
    gain.gain.exponentialRampToValueAtTime(volume, context.currentTime + startAt + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + startAt + duration);
    osc.connect(gain).connect(context.destination);
    osc.start(context.currentTime + startAt);
    osc.stop(context.currentTime + startAt + duration + 0.05);
  } catch {
    // Sound is garnish: a garden that cannot sing still grows.
  }
}

/** A soft pop when a seed goes into the soil. */
export function soundPlant() {
  tone(320, 0, 0.12, 'triangle', 0.14);
  tone(480, 0.07, 0.14, 'sine', 0.1);
}

/** Falling droplets while the can pours. */
export function soundWater() {
  tone(880, 0, 0.09, 'sine', 0.07);
  tone(660, 0.08, 0.09, 'sine', 0.07);
  tone(520, 0.16, 0.12, 'sine', 0.08);
  tone(392, 0.24, 0.14, 'triangle', 0.06);
}

/** A bright little arpeggio when fruit is picked. */
export function soundHarvest() {
  tone(523, 0, 0.12, 'triangle', 0.12);
  tone(659, 0.08, 0.12, 'triangle', 0.12);
  tone(784, 0.16, 0.2, 'triangle', 0.12);
}

/** The evening chime as one day folds into the next. */
export function soundEndDay() {
  tone(392, 0, 0.18, 'sine', 0.1);
  tone(523, 0.14, 0.18, 'sine', 0.1);
  tone(659, 0.28, 0.3, 'sine', 0.1);
}

/** A low buzz for a move the garden refuses. */
export function soundError() {
  tone(160, 0, 0.16, 'square', 0.05);
}

/** Coins clinking when a harvest is sold. */
export function soundCoins() {
  tone(988, 0, 0.08, 'square', 0.05);
  tone(1319, 0.07, 0.12, 'square', 0.05);
}
