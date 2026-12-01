// Original synthesized sound presets for ConnectX (no external audio files required)
export const RINGTONE_PRESETS = [
  { id: 'ocean', labelKey: 'sounds.tones.ocean' },
  { id: 'wave', labelKey: 'sounds.tones.wave' },
  { id: 'horizon', labelKey: 'sounds.tones.horizon' },
  { id: 'marina', labelKey: 'sounds.tones.marina' },
  { id: 'serenade', labelKey: 'sounds.tones.serenade' },
];

export const MESSAGE_TONE_PRESETS = [
  { id: 'bubble', labelKey: 'sounds.tones.bubble' },
  { id: 'chime', labelKey: 'sounds.tones.chime' },
  { id: 'pulse', labelKey: 'sounds.tones.pulse' },
  { id: 'ripple', labelKey: 'sounds.tones.ripple' },
];

export const ALLOWED_RINGTONE_IDS = RINGTONE_PRESETS.map((t) => t.id);
export const ALLOWED_MESSAGE_TONE_IDS = MESSAGE_TONE_PRESETS.map((t) => t.id);

const PRESET_SPECS = {
  // Ringtones (~5.2s - 8.5s including gentle pause for looping)
  ocean: {
    duration: 5.2,
    notes: [
      { freq: 523.25, start: 0.0, len: 0.35, gain: 0.2, type: 'sine' },
      { freq: 659.25, start: 0.24, len: 0.35, gain: 0.2, type: 'sine' },
      { freq: 783.99, start: 0.48, len: 0.45, gain: 0.22, type: 'triangle' },
      { freq: 987.77, start: 0.78, len: 0.65, gain: 0.18, type: 'sine' },
      { freq: 783.99, start: 1.7, len: 0.35, gain: 0.2, type: 'sine' },
      { freq: 880.0, start: 1.98, len: 0.35, gain: 0.2, type: 'sine' },
      { freq: 1046.5, start: 2.26, len: 0.8, gain: 0.2, type: 'triangle' },
    ],
  },
  serenade: {
    duration: 8.5,
    notes: [
      // Phrase 1 (C major7 ascending)
      { freq: 261.63, start: 0.0, len: 1.6, gain: 0.1, type: 'sine' },
      { freq: 523.25, start: 0.0, len: 0.4, gain: 0.18, type: 'sine' },
      { freq: 659.25, start: 0.32, len: 0.4, gain: 0.18, type: 'sine' },
      { freq: 783.99, start: 0.64, len: 0.45, gain: 0.2, type: 'triangle' },
      { freq: 987.77, start: 0.96, len: 0.7, gain: 0.18, type: 'sine' },
      // Phrase 2 (A minor9 gentle answer)
      { freq: 220.0, start: 1.85, len: 1.6, gain: 0.1, type: 'sine' },
      { freq: 880.0, start: 1.85, len: 0.4, gain: 0.18, type: 'sine' },
      { freq: 783.99, start: 2.2, len: 0.4, gain: 0.18, type: 'sine' },
      { freq: 659.25, start: 2.55, len: 0.45, gain: 0.18, type: 'triangle' },
      { freq: 587.33, start: 2.9, len: 0.65, gain: 0.16, type: 'sine' },
      // Phrase 3 (F major7 lift)
      { freq: 349.23, start: 3.75, len: 1.6, gain: 0.1, type: 'sine' },
      { freq: 523.25, start: 3.75, len: 0.38, gain: 0.18, type: 'sine' },
      { freq: 659.25, start: 4.08, len: 0.38, gain: 0.18, type: 'sine' },
      { freq: 880.0, start: 4.4, len: 0.45, gain: 0.2, type: 'triangle' },
      { freq: 783.99, start: 4.8, len: 0.65, gain: 0.18, type: 'sine' },
      // Phrase 4 (G -> C warm resolution)
      { freq: 392.0, start: 5.65, len: 1.4, gain: 0.1, type: 'sine' },
      { freq: 659.25, start: 5.65, len: 0.35, gain: 0.18, type: 'sine' },
      { freq: 587.33, start: 6.0, len: 0.35, gain: 0.18, type: 'sine' },
      { freq: 523.25, start: 6.35, len: 0.95, gain: 0.2, type: 'triangle' },
    ],
  },
  wave: {
    duration: 3.2,
    notes: [
      { freq: 587.33, start: 0.0, len: 0.45, gain: 0.22, type: 'sine' },
      { freq: 880.0, start: 0.3, len: 0.55, gain: 0.2, type: 'sine' },
      { freq: 739.99, start: 0.9, len: 0.45, gain: 0.18, type: 'sine' },
      { freq: 1174.66, start: 1.2, len: 0.6, gain: 0.16, type: 'sine' },
    ],
  },
  horizon: {
    duration: 3.0,
    notes: [
      { freq: 659.25, start: 0.0, len: 0.4, gain: 0.22, type: 'triangle' },
      { freq: 830.61, start: 0.28, len: 0.4, gain: 0.2, type: 'sine' },
      { freq: 987.77, start: 0.56, len: 0.7, gain: 0.2, type: 'sine' },
    ],
  },
  marina: {
    duration: 3.0,
    notes: [
      { freq: 783.99, start: 0.0, len: 0.25, gain: 0.22, type: 'sine' },
      { freq: 987.77, start: 0.2, len: 0.25, gain: 0.22, type: 'sine' },
      { freq: 1174.66, start: 0.4, len: 0.35, gain: 0.2, type: 'triangle' },
      { freq: 783.99, start: 0.75, len: 0.5, gain: 0.18, type: 'sine' },
    ],
  },

  // Message notification tones (0.3s - 0.7s)
  bubble: {
    duration: 0.45,
    notes: [
      { freq: 540, start: 0.0, len: 0.14, gain: 0.24, type: 'sine', glideTo: 820 },
      { freq: 880, start: 0.13, len: 0.22, gain: 0.18, type: 'sine' },
    ],
  },
  chime: {
    duration: 0.65,
    notes: [
      { freq: 783.99, start: 0.0, len: 0.28, gain: 0.2, type: 'sine' },
      { freq: 1046.5, start: 0.14, len: 0.4, gain: 0.18, type: 'sine' },
    ],
  },
  pulse: {
    duration: 0.45,
    notes: [
      { freq: 660, start: 0.0, len: 0.12, gain: 0.2, type: 'triangle' },
      { freq: 660, start: 0.18, len: 0.16, gain: 0.18, type: 'sine' },
    ],
  },
  ripple: {
    duration: 0.6,
    notes: [
      { freq: 987.77, start: 0.0, len: 0.18, gain: 0.18, type: 'sine' },
      { freq: 783.99, start: 0.12, len: 0.18, gain: 0.18, type: 'sine' },
      { freq: 659.25, start: 0.24, len: 0.28, gain: 0.16, type: 'sine' },
    ],
  },

  // Call state & conversation tones
  ringback: {
    duration: 3.4,
    notes: [
      { freq: 440, start: 0.0, len: 1.2, gain: 0.12, type: 'sine' },
      { freq: 480, start: 0.0, len: 1.2, gain: 0.12, type: 'sine' },
    ],
  },
  call_connected: {
    duration: 0.25,
    notes: [{ freq: 659.25, start: 0.0, len: 0.18, gain: 0.14, type: 'sine' }],
  },
  call_ended: {
    duration: 0.5,
    notes: [
      { freq: 523.25, start: 0.0, len: 0.18, gain: 0.18, type: 'sine' },
      { freq: 392.0, start: 0.16, len: 0.26, gain: 0.16, type: 'sine' },
    ],
  },
  call_busy: {
    duration: 0.7,
    notes: [
      { freq: 480, start: 0.0, len: 0.2, gain: 0.16, type: 'sine' },
      { freq: 480, start: 0.32, len: 0.2, gain: 0.16, type: 'sine' },
    ],
  },
  call_failed: {
    duration: 0.55,
    notes: [
      { freq: 370, start: 0.0, len: 0.18, gain: 0.16, type: 'triangle' },
      { freq: 293.66, start: 0.2, len: 0.24, gain: 0.16, type: 'triangle' },
    ],
  },
  conversation_soft: {
    duration: 0.18,
    notes: [{ freq: 620, start: 0.0, len: 0.1, gain: 0.08, type: 'sine', glideTo: 740 }],
  },
};

// Optional real audio file overrides (must be CC0/licensed, < 60KB, .ogg/.mp3)
export const AUDIO_FILE_OVERRIDES = {};

const TAB_CHANNEL_NAME = 'connectx_sound_tab';
const MESSAGE_COALESCE_MS = 1500;

export class SoundEngine {
  constructor({ AudioContextClass, OfflineAudioContextClass } = {}) {
    this.AudioContextClass =
      AudioContextClass ||
      (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) ||
      null;
    this.OfflineAudioContextClass =
      OfflineAudioContextClass ||
      (typeof window !== 'undefined' &&
        (window.OfflineAudioContext || window.webkitOfflineAudioContext)) ||
      null;

    this.ctx = null;
    this.masterGain = null;
    this.masterVolume = 0.8; // 0..1 (default 80%)
    this.unlocked = false;
    this.lockedListeners = new Set();
    this.bufferCache = new Map();
    this.activeSources = new Map();
    this.activeRingId = null;
    this.lastMessageSoundAt = 0;
    this.nextPlayId = 1;

    // Multi-tab coordination
    this.tabId = `tab_${Math.random().toString(36).slice(2, 10)}`;
    this.lastActiveAt = Date.now();
    this.peerTabs = new Map();
    this.channel = null;

    if (typeof window !== 'undefined') {
      this._setupUnlockListeners();
      this._setupTabChannel();
    }
  }

  _setupUnlockListeners() {
    const events = ['pointerdown', 'touchend', 'keydown'];
    const handleUnlock = async () => {
      const ok = await this.unlock();
      if (ok) {
        events.forEach((ev) => window.removeEventListener(ev, handleUnlock, true));
      }
    };
    events.forEach((ev) => window.addEventListener(ev, handleUnlock, true));

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          this.lastActiveAt = Date.now();
          this._broadcastPresence();
          if (this.ctx && (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted')) {
            this.ctx.resume().catch(() => {});
          }
        }
      });
    }
  }

  _setupTabChannel() {
    if (typeof BroadcastChannel === 'undefined') return;
    try {
      this.channel = new BroadcastChannel(TAB_CHANNEL_NAME);
      this.channel.onmessage = (e) => {
        const msg = e.data;
        if (!msg || msg.tabId === this.tabId) return;
        if (msg.type === 'presence') {
          this.peerTabs.set(msg.tabId, {
            visible: msg.visible,
            lastActiveAt: msg.lastActiveAt,
            seenAt: Date.now(),
          });
        } else if (msg.type === 'stop_rings') {
          this.stopAllRings({ broadcast: false });
        }
      };
      this._broadcastPresence();
    } catch {
      this.channel = null;
    }
  }

  _broadcastPresence() {
    if (!this.channel) return;
    try {
      this.channel.postMessage({
        type: 'presence',
        tabId: this.tabId,
        visible: typeof document !== 'undefined' ? document.visibilityState === 'visible' : true,
        lastActiveAt: this.lastActiveAt,
      });
    } catch {
      // ignore
    }
  }

  isLeaderTab() {
    const now = Date.now();
    const myVisible = typeof document !== 'undefined' ? document.visibilityState === 'visible' : true;

    for (const [id, info] of this.peerTabs.entries()) {
      if (now - info.seenAt > 60000) {
        this.peerTabs.delete(id);
        continue;
      }
      if (info.visible && !myVisible) return false;
      if (info.visible === myVisible && info.lastActiveAt > this.lastActiveAt) return false;
      if (info.visible === myVisible && info.lastActiveAt === this.lastActiveAt && id > this.tabId) {
        return false;
      }
    }
    return true;
  }

  _ensureContext() {
    if (!this.AudioContextClass) return null;
    if (!this.ctx) {
      this.ctx = new this.AudioContextClass();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.masterVolume;
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  isUnlocked() {
    if (!this.ctx) return this.unlocked;
    return this.ctx.state === 'running';
  }

  onLockChange(listener) {
    this.lockedListeners.add(listener);
    return () => this.lockedListeners.delete(listener);
  }

  _notifyLockChange() {
    const unlocked = this.isUnlocked();
    this.lockedListeners.forEach((fn) => fn(unlocked));
  }

  async unlock() {
    const ctx = this._ensureContext();
    if (!ctx) return false;
    try {
      if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
        await ctx.resume();
      }
      // Play a silent 1-sample buffer to satisfy iOS Safari unlock
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);

      this.unlocked = ctx.state === 'running';
      this._notifyLockChange();
      return this.unlocked;
    } catch {
      this.unlocked = false;
      this._notifyLockChange();
      return false;
    }
  }

  setMasterVolume(volumePercent) {
    const clamped = Math.min(100, Math.max(0, Number(volumePercent) || 0));
    this.masterVolume = clamped / 100;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime || 0);
    }
  }

  async _renderPresetBuffer(name) {
    if (this.bufferCache.has(name)) {
      return this.bufferCache.get(name);
    }
    const spec = PRESET_SPECS[name];
    if (!spec) return null;

    const sampleRate = 44100;
    const totalSamples = Math.ceil(spec.duration * sampleRate);

    if (this.OfflineAudioContextClass) {
      try {
        const offline = new this.OfflineAudioContextClass(1, totalSamples, sampleRate);
        for (const note of spec.notes) {
          const osc = offline.createOscillator();
          const gain = offline.createGain();
          osc.type = note.type || 'sine';
          osc.frequency.setValueAtTime(note.freq, note.start);
          if (note.glideTo) {
            osc.frequency.exponentialRampToValueAtTime(note.glideTo, note.start + note.len);
          }
          // Gentle fade-in and fade-out to avoid clicks
          gain.gain.setValueAtTime(0.0001, note.start);
          gain.gain.linearRampToValueAtTime(note.gain, note.start + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, note.start + note.len);

          osc.connect(gain);
          gain.connect(offline.destination);
          osc.start(note.start);
          osc.stop(note.start + note.len + 0.02);
        }
        const buffer = await offline.startRendering();
        this.bufferCache.set(name, buffer);
        return buffer;
      } catch {
        // Fallback to live oscillator if OfflineAudioContext fails
      }
    }
    return null;
  }

  async play(name, { loop = false, volume = 1, isRing = false, isMessage = false } = {}) {
    if (this.masterVolume <= 0 || volume <= 0) return null;

    if (isMessage) {
      const now = Date.now();
      if (now - this.lastMessageSoundAt < MESSAGE_COALESCE_MS) {
        return null;
      }
      if (!this.isLeaderTab()) return null;
    }

    if (isRing) {
      if (!this.isLeaderTab()) return null;
      this.stopAllRings({ broadcast: false });
    }

    const ctx = this._ensureContext();
    if (!ctx) return null;

    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      if (this.unlocked) {
        try {
          await ctx.resume();
        } catch {
          this._notifyLockChange();
          return null;
        }
      } else {
        this._notifyLockChange();
        return null;
      }
    }

    if (ctx.state !== 'running') {
      this._notifyLockChange();
      return null;
    }

    if (isMessage) {
      this.lastMessageSoundAt = Date.now();
    }

    this.unlocked = true;
    const playId = this.nextPlayId++;
    const buffer = await this._renderPresetBuffer(name);

    if (buffer && ctx.createBufferSource) {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = Boolean(loop);

      const gainNode = ctx.createGain();
      gainNode.gain.value = Math.min(1, Math.max(0, volume));
      src.connect(gainNode);
      gainNode.connect(this.masterGain || ctx.destination);

      src.onended = () => {
        if (!loop) {
          this.activeSources.delete(playId);
          if (this.activeRingId === playId) this.activeRingId = null;
        }
      };

      src.start(0);
      this.activeSources.set(playId, { src, isRing });
      if (isRing) this.activeRingId = playId;
      return playId;
    }

    // Direct oscillator fallback for minimal environments / mocks
    const spec = PRESET_SPECS[name];
    if (!spec) return null;
    const now = ctx.currentTime || 0;
    const first = spec.notes[0];
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    osc.type = first.type || 'sine';
    osc.frequency.setValueAtTime(first.freq, now);
    gainNode.gain.setValueAtTime(first.gain * volume, now);
    osc.connect(gainNode);
    gainNode.connect(this.masterGain || ctx.destination);
    osc.start(now);
    osc.stop(now + first.len);
    this.activeSources.set(playId, { src: osc, isRing });
    if (isRing) this.activeRingId = playId;
    return playId;
  }

  preview(name) {
    return this.play(name, { loop: false, volume: 1 });
  }

  stop(playId) {
    const entry = this.activeSources.get(playId);
    if (!entry) return;
    try {
      entry.src.stop(0);
    } catch {
      // ignore if already stopped
    }
    this.activeSources.delete(playId);
    if (this.activeRingId === playId) {
      this.activeRingId = null;
    }
  }

  stopAllRings({ broadcast = true } = {}) {
    for (const [id, entry] of this.activeSources.entries()) {
      if (entry.isRing) {
        this.stop(id);
      }
    }
    this.activeRingId = null;
    if (broadcast && this.channel) {
      try {
        this.channel.postMessage({ type: 'stop_rings', tabId: this.tabId });
      } catch {
        // ignore
      }
    }
  }

  stopAll() {
    for (const id of Array.from(this.activeSources.keys())) {
      this.stop(id);
    }
    this.activeRingId = null;
  }
}

export const soundEngine = new SoundEngine();
export default soundEngine;
