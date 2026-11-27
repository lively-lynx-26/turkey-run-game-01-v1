// Pepper's Great Escape — the sound engine. One job: make every sound with the
// Web Audio API alone (oscillators and filtered noise, no audio files, no
// network), so the game stays a handful of static files and still has a gobble.

// Every sound is a tiny recipe: a tone that slides, or a burst of noise.
// Nothing here touches the network or the disk.

/**
 * The sound engine. Call unlock() from the first key press or click (browsers
 * only let audio start after a gesture), then any named sound. Muted toggles
 * everything off. All failures are swallowed: silence beats a crash.
 */
export function createSoundEngine() {
  let context = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  /** A tone that slides from `from` Hz to `to` Hz over `seconds`. */
  function tone(from, to, seconds, type, volume, delay = 0) {
    if (muted || !ensure() || !context) return;
    try {
      const t0 = context.currentTime + delay;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, from), t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + seconds);
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t0);
      osc.stop(t0 + seconds + 0.05);
    } catch {
      /* silence is fine */
    }
  }

  /** A burst of white noise through a low-pass filter. */
  function noise(seconds, cutoff, volume, delay = 0) {
    if (muted || !ensure() || !context) return;
    try {
      const t0 = context.currentTime + delay;
      const length = Math.max(1, Math.floor(context.sampleRate * seconds));
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
      const source = context.createBufferSource();
      source.buffer = buffer;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      const gain = context.createGain();
      gain.gain.setValueAtTime(volume, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      source.start(t0);
    } catch {
      /* silence is fine */
    }
  }

  return {
    /** Let the browser start audio (call from a key or click handler). */
    unlock() {
      if (!ensure() || !context) return;
      try {
        if (context.state === 'suspended') void context.resume();
      } catch {
        /* ignore */
      }
    },
    toggleMuted() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    /** Pepper's gobble: three quick low clucks. */
    gobble() {
      tone(320, 180, 0.09, 'square', 0.16);
      tone(300, 160, 0.09, 'square', 0.16, 0.11);
      tone(340, 150, 0.14, 'square', 0.18, 0.22);
    },
    /** A springy hop. */
    jump() {
      tone(280, 640, 0.16, 'sine', 0.22);
    },
    /** A whoosh for the dash. */
    dash() {
      noise(0.18, 2400, 0.2);
      tone(500, 900, 0.14, 'sine', 0.08);
    },
    /** A bright two-note corn pickup. */
    corn() {
      tone(880, 880, 0.07, 'triangle', 0.2);
      tone(1318, 1318, 0.12, 'triangle', 0.2, 0.07);
    },
    /** The spotted alarm: two sharp blasts when Otis sees Pepper. */
    spotted() {
      tone(740, 740, 0.12, 'sawtooth', 0.2);
      tone(740, 740, 0.12, 'sawtooth', 0.2, 0.16);
    },
    /** A thud and a squawk when Pepper is hit. */
    hit() {
      noise(0.16, 700, 0.3);
      tone(420, 110, 0.25, 'sawtooth', 0.22);
    },
    /** The caught sting: a descending slide. */
    caught() {
      tone(520, 90, 0.9, 'sawtooth', 0.22);
      tone(260, 70, 0.9, 'triangle', 0.16, 0.1);
    },
    /** The escape fanfare: a rising major arpeggio. */
    escaped() {
      [523, 659, 784, 1046].forEach((freq, i) => tone(freq, freq, 0.22, 'triangle', 0.22, i * 0.13));
      tone(1318, 1318, 0.4, 'triangle', 0.18, 0.55);
    },
    /** A soft click for menus. */
    click() {
      tone(660, 660, 0.05, 'square', 0.1);
    },
    /** A warm chord when a stage is cleared. */
    stageClear() {
      [392, 523, 659].forEach((freq, i) => tone(freq, freq, 0.18, 'triangle', 0.18, i * 0.08));
    },
  };
}
