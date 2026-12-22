let audioCtx = null;
let cachedSpanishVoice = null;

function getCtx() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) audioCtx = new AudioContextClass();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, duration = 0.12, type = 'sine', volume = 0.14, delay = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

// Weighty wooden/toy thump ("plom!") for dice bounces
function playThump(freq = 135, volume = 0.22, delay = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(48, now + 0.12);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.16);
}

export const sfx = {
  join() {
    playTone(523.25, 0.1, 'triangle', 0.14, 0);
    playTone(659.25, 0.14, 'triangle', 0.14, 0.08);
  },
  diceRoll() {
    // 3 heavy bounces ("plom... plom... plom!") + landing chime!
    playThump(150, 0.26, 0.42);
    playThump(130, 0.2, 0.88);
    playThump(115, 0.16, 1.24);
    playTone(784, 0.22, 'triangle', 0.15, 1.38);
  },
  hop() {
    playTone(440, 0.08, 'sine', 0.1, 0);
    playTone(587, 0.09, 'sine', 0.1, 0.05);
  },
  trap() {
    playTone(392, 0.16, 'sawtooth', 0.09, 0);
    playTone(311, 0.18, 'sawtooth', 0.09, 0.14);
    playTone(233, 0.28, 'sawtooth', 0.09, 0.28);
  },
  boost() {
    playTone(523, 0.1, 'triangle', 0.13, 0);
    playTone(659, 0.1, 'triangle', 0.13, 0.08);
    playTone(784, 0.12, 'triangle', 0.14, 0.16);
    playTone(1046, 0.24, 'triangle', 0.16, 0.25);
  },
  minigameStart() {
    playTone(440, 0.12, 'triangle', 0.14, 0);
    playTone(554, 0.12, 'triangle', 0.14, 0.11);
    playTone(659, 0.2, 'triangle', 0.16, 0.22);
  },
  countdownBeep(urgent = false) {
    // Crisp "pip!" every second on mobile during minigame countdown
    playTone(urgent ? 980 : 720, urgent ? 0.09 : 0.06, 'sine', urgent ? 0.18 : 0.11, 0);
  },
  timeUp() {
    playTone(320, 0.28, 'sawtooth', 0.12, 0);
  },
  victory() {
    const notes = [523, 659, 784, 1046, 784, 1046];
    notes.forEach((n, idx) => {
      playTone(n, idx === notes.length - 1 ? 0.45 : 0.14, 'triangle', 0.16, idx * 0.13);
    });
  },
};

function resolveSpanishVoice() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (voices.length === 0) return null;

  // Strictly prefer Castilian Spanish (es-ES) voices first, then any Spanish voice!
  const best =
    voices.find((v) => /es[-_]es/i.test(v.lang) && /helena|laura|pablo|alvaro|elvira|google|natural/i.test(v.name)) ||
    voices.find((v) => /es[-_]es/i.test(v.lang)) ||
    voices.find((v) => /^es\b/i.test(v.lang)) ||
    voices.find((v) => /spanish|español|castellano/i.test(v.name)) ||
    null;

  cachedSpanishVoice = best;
  return best;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  resolveSpanishVoice();
  window.speechSynthesis.addEventListener?.('voiceschanged', resolveSpanishVoice);
}

let currentTtsAudio = null;

export function speakSpanish(text, enabled = true) {
  if (!enabled || typeof window === 'undefined' || !text) return;
  stopSpeaking();

  // 1. Primary: Real Castilian Spanish (es-ES) MP3 via our backend /api/tts proxy!
  try {
    const audio = new Audio(`/api/tts?text=${encodeURIComponent(text.slice(0, 200))}`);
    audio.playbackRate = 1.06;
    currentTtsAudio = audio;
    audio.play().catch(() => {
      // 2. Fallback ONLY if a real Spanish voice exists locally (NEVER speak with English voice!)
      if ('speechSynthesis' in window) {
        const voice = cachedSpanishVoice || resolveSpanishVoice();
        if (!voice) return;
        const utter = new SpeechSynthesisUtterance(text);
        utter.voice = voice;
        utter.lang = voice.lang || 'es-ES';
        utter.rate = 1.04;
        window.speechSynthesis.speak(utter);
      }
    });
  } catch {
    // Ignore audio errors
  }
}

export function stopSpeaking() {
  if (currentTtsAudio) {
    try {
      currentTtsAudio.pause();
      currentTtsAudio.src = '';
    } catch {
      // ignore
    }
    currentTtsAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
