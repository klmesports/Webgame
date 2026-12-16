export const SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbzIO_OflELs60nanvAcjOlsjuEMUVbq0JTGM-UsF2Ou63V4BmoE1u6zkywsiyUubJLBQg/exec';

export const ALLOWED_ORIGINS = [
  'https://klmesports.github.io',
  'https://klm-esports.github.io',
];

export function readInitialIdentity(search = typeof window !== 'undefined' ? window.location.search : '') {
  const urlParams = new URLSearchParams(search);
  return {
    gameId: urlParams.get('gameId') || 'GPTC_CIRCUIT_BREAK',
    userId: urlParams.get('userId') || '',
    name: urlParams.get('name') || '',
    ign: urlParams.get('ign') || '',
    isGuest: urlParams.get('isGuest') !== 'false',
  };
}

export function getDisplayName(identity) {
  return (identity?.ign || identity?.name || 'കളിക്കാരൻ').trim();
}

export function evaluateAuthLock(identity) {
  if (!identity) return false;
  const isLocked =
    identity.isGuest === true ||
    String(identity.isGuest) === 'true' ||
    !identity.userId ||
    !String(identity.userId).trim();
  return !isLocked;
}

export function listenKlmPortalAuth(getCurrentIdentity, onAuthUpdate) {
  if (typeof window === 'undefined') return () => {};
  const onMessage = (event) => {
    if (
      !ALLOWED_ORIGINS.includes(event.origin) &&
      event.origin !== window.location.origin &&
      event.origin !== 'null'
    ) {
      return;
    }
    if (event.data && event.data.type === 'KLM_USER_INFO') {
      const cur = getCurrentIdentity();
      const nextId = {
        gameId: event.data.gameId || cur.gameId,
        userId: event.data.userId || '',
        name: event.data.name || '',
        ign: event.data.ign || '',
        isGuest: Boolean(event.data.isGuest),
      };
      onAuthUpdate(nextId);
    }
  };
  window.addEventListener('message', onMessage);
  return () => window.removeEventListener('message', onMessage);
}

export function getSeasonStorageKey(identity) {
  return 'KLM_GPTC_SEASONS_' + (identity?.userId || 'local');
}

export function loadSeasonTimes(identity) {
  try {
    const parsed = JSON.parse(localStorage.getItem(getSeasonStorageKey(identity)) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSeasonTime(identity, seasonNum, finalTimeSec) {
  const times = loadSeasonTimes(identity);
  const idx = seasonNum - 1;
  times[idx] = times[idx] ? Math.min(times[idx], finalTimeSec) : finalTimeSec;
  try {
    localStorage.setItem(getSeasonStorageKey(identity), JSON.stringify(times));
  } catch {
    // Ignore storage quota errors
  }
  return times;
}

export function readInitialGraphics() {
  const defaults = {
    quality: 'balanced',
    fps: 60,
    shadows: 'on',
    postProcessing: true,
  };
  try {
    const saved = localStorage.getItem('KLM_GPTC_GFX');
    if (saved) return { ...defaults, ...JSON.parse(saved) };
  } catch {
    // Ignore storage read error
  }
  return defaults;
}

export function stepDynamicPixelRatio(currentRatio, avgFrameMs, maxRatio = 1.5, minRatio = 0.5) {
  if (!Number.isFinite(avgFrameMs) || avgFrameMs <= 0) return currentRatio;
  if (avgFrameMs > 18) {
    return Math.max(minRatio, Math.round((currentRatio - 0.08) * 100) / 100);
  }
  if (avgFrameMs < 13.5 && currentRatio < maxRatio) {
    return Math.min(maxRatio, Math.round((currentRatio + 0.04) * 100) / 100);
  }
  return currentRatio;
}

export async function fetchLeaderboardInit(gameId) {
  try {
    const res = await fetch(`${SCRIPT_URL}?action=init&gameId=${encodeURIComponent(gameId)}`);
    const data = await res.json();
    const leaderboard = data && Array.isArray(data.leaderboard) ? data.leaderboard : [];
    let topGhost = [];
    if (data && data.status === 'success' && data.topGhost) {
      const parsed = JSON.parse(data.topGhost);
      if (Array.isArray(parsed) && parsed.length > 0) {
        topGhost = parsed;
      }
    }
    return { leaderboard, topGhost };
  } catch {
    return { leaderboard: [], topGhost: [] };
  }
}

export async function submitGameScore(payload) {
  try {
    const res = await fetch(SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (data && data.status === 'success') {
      return {
        syncSuccess: true,
        syncStatus: 'സ്കോർ വിജയകരമായി KLM Esports ലീഡർബോർഡിൽ രേഖപ്പെടുത്തി! (Synced)',
      };
    }
    return {
      syncSuccess: false,
      syncStatus: data?.message || 'സ്കോർ രേഖപ്പെടുത്തി.',
    };
  } catch {
    return {
      syncSuccess: false,
      syncStatus: 'നെറ്റ്‌വർക്ക് തടസ്സം: ലോക്കൽ ബ്രൗസറിൽ സമയം സേവ് ചെയ്തു.',
    };
  }
}

// Procedural Web Audio sound effects + Malayalam Web Speech API narrator
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.rainNode = null;
    this.rainGain = null;
  }

  init() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(mute) {
    this.muted = mute;
    if (this.rainGain && this.ctx) {
      this.rainGain.gain.setTargetAtTime(mute ? 0 : 0.035, this.ctx.currentTime, 0.15);
    }
  }

  startRainAmbience(active) {
    if (!this.ctx || this.muted) {
      if (this.rainGain && this.ctx) {
        this.rainGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
      }
      return;
    }
    if (!this.rainNode) {
      const bufferSize = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.04 * white) / 1.04;
        lastOut = data[i];
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1150;
      filter.Q.value = 0.65;

      const gain = this.ctx.createGain();
      gain.gain.value = 0;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start();

      this.rainNode = src;
      this.rainGain = gain;
    }
    if (this.rainGain) {
      this.rainGain.gain.setTargetAtTime(active ? 0.035 : 0.012, this.ctx.currentTime, 0.3);
    }
  }

  tone(freq, type, duration, vol = 0.12) {
    if (!this.ctx || this.muted) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    const jitter = 0.94 + Math.random() * 0.12;
    osc.frequency.setValueAtTime(freq * jitter, this.ctx.currentTime);
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playStep(wet = true) {
    this.tone(wet ? 140 : 110, 'triangle', 0.06, 0.045);
  }

  playJump() {
    this.tone(240, 'sine', 0.09, 0.07);
  }

  playCollect() {
    this.tone(580, 'triangle', 0.12, 0.14);
    setTimeout(() => this.tone(880, 'sine', 0.18, 0.14), 80);
  }

  playAlert() {
    this.tone(220, 'sawtooth', 0.24, 0.16);
    setTimeout(() => this.tone(175, 'sawtooth', 0.28, 0.16), 140);
  }

  playBoost() {
    this.tone(440, 'sine', 0.1, 0.12);
    setTimeout(() => this.tone(660, 'sine', 0.15, 0.14), 70);
  }

  playWin() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      setTimeout(() => this.tone(f, 'triangle', 0.28, 0.15), i * 110);
    });
  }
}

export const sfx = new SoundEngine();

class MalayalamNarrator {
  constructor() {
    this.voiceEnabled = true;
    this.lastSpokenText = '';
    this.malayalamVoice = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.loadVoices();
      window.speechSynthesis.onvoiceschanged = () => this.loadVoices();
    }
  }

  loadVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices();
    this.malayalamVoice =
      voices.find((v) => v.lang && v.lang.toLowerCase().includes('ml')) ||
      voices.find((v) => v.lang && v.lang.toLowerCase().includes('hi')) ||
      voices.find((v) => v.lang && v.lang.toLowerCase().includes('en-in')) ||
      null;
  }

  setEnabled(enabled) {
    this.voiceEnabled = enabled;
    if (!enabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  speak(text, force = false) {
    this.lastSpokenText = text;
    if ((!this.voiceEnabled && !force) || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'ml-IN';
      if (this.malayalamVoice) utter.voice = this.malayalamVoice;
      utter.rate = 0.96;
      utter.pitch = 1.02;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore synthesis errors in restricted environments
    }
  }

  replay() {
    if (this.lastSpokenText) this.speak(this.lastSpokenText, true);
  }
}

export const narrator = new MalayalamNarrator();
