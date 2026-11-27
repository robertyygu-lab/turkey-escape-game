// All sound is synthesised in the browser with WebAudio: no audio files, no
// network, just a few oscillators shaped into gobbles, boings and thuds. The
// context is created on the first player gesture, and M toggles the mute.

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;
  let lastGobble = 0;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.16;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  /** One short tone: frequency slide, shape and length. */
  function blip(fromHz, toHz, seconds, type, volume, when = 0) {
    if (!ensure() || muted) return;
    try {
      const start = context.currentTime + when;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(fromHz, start);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, toHz), start + seconds);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
      osc.connect(gain);
      gain.connect(master);
      osc.start(start);
      osc.stop(start + seconds + 0.02);
    } catch {
      // Sound is garnish: a failure here must never stop the game.
    }
  }

  function noiseBurst(seconds, volume) {
    if (!ensure() || muted) return;
    try {
      const start = context.currentTime;
      const length = Math.floor(context.sampleRate * seconds);
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = context.createBufferSource();
      const gain = context.createGain();
      gain.gain.value = volume;
      source.buffer = buffer;
      source.connect(gain);
      gain.connect(master);
      source.start(start);
    } catch {
      // As above: never let sound break the run.
    }
  }

  return {
    unlock() {
      if (ensure() && context.state === 'suspended') context.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    jump() {
      blip(280, 620, 0.16, 'sine', 0.5);
    },
    land() {
      blip(160, 90, 0.08, 'triangle', 0.25);
    },
    pickup() {
      blip(880, 1320, 0.12, 'sine', 0.45);
      blip(1320, 1760, 0.12, 'sine', 0.35, 0.09);
    },
    hit() {
      noiseBurst(0.18, 0.6);
      blip(220, 60, 0.25, 'sawtooth', 0.5);
    },
    hide() {
      blip(520, 780, 0.14, 'triangle', 0.4);
      blip(780, 1040, 0.14, 'triangle', 0.35, 0.12);
    },
    gobble() {
      // The farmer's taunt: three descending clucks, throttled so it cannot spam.
      const now = performance.now();
      if (now - lastGobble < 4000) return;
      lastGobble = now;
      blip(300, 180, 0.09, 'square', 0.22);
      blip(280, 160, 0.09, 'square', 0.22, 0.12);
      blip(250, 140, 0.12, 'square', 0.22, 0.24);
    },
    win() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((note, index) => blip(note, note, 0.22, 'triangle', 0.45, index * 0.14));
    },
    lose() {
      const notes = [392, 330, 262, 196];
      notes.forEach((note, index) => blip(note, note * 0.9, 0.25, 'sawtooth', 0.3, index * 0.16));
    },
    click() {
      blip(700, 900, 0.06, 'sine', 0.3);
    },
  };
}
