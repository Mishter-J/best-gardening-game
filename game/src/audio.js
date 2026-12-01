// Tiny original synth sounds: short WebAudio blips, no audio files.
let ctx = null;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function playTone(freq, seconds, type) {
  const ac = ensureContext();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.12, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + seconds);
}

export function soundFor(action) {
  if (action === 'plant') playTone(330, 0.12, 'triangle');
  else if (action === 'water') { playTone(520, 0.1, 'sine'); setTimeout(() => playTone(660, 0.12, 'sine'), 70); }
  else if (action === 'harvest') { playTone(440, 0.1, 'triangle'); setTimeout(() => playTone(880, 0.16, 'triangle'), 80); }
  else if (action === 'sell') playTone(990, 0.18, 'sine');
  else if (action === 'day') playTone(262, 0.25, 'sine');
  else playTone(220, 0.08, 'square');
}
