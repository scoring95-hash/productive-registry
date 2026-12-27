// Built-in Focus (Pomodoro / Stopwatch) & Activity Cap Countdown Timer
// Persists running state in localStorage so reloads never interrupt an active session.

import { store } from './state.js';
import { todayKey } from './constants.js';

let chimeCtx = null;

export function playSoftChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!chimeCtx) chimeCtx = new AudioCtx();
    const now = chimeCtx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const osc = chimeCtx.createOscillator();
      const gain = chimeCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      gain.gain.setValueAtTime(0.001, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.12, now + i * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.55);
      osc.connect(gain);
      gain.connect(chimeCtx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.6);
    });
  } catch {
    // Silent fallback when audio is blocked
  }
}

class TimerEngine {
  constructor() {
    this.intervalId = null;
    this.onTick = null;
    this.onFinish = null;
  }

  get state() {
    return store.data.activeTimer;
  }

  start({ mode = 'pomodoro', targetType = 'block', targetId = null, label = 'Focus Session', durationSec = 1500, breakSec = 300, isBreak = false }) {
    store.data.activeTimer = {
      id: `tmr_${Date.now()}`,
      profileId: store.data.activeProfileId,
      mode, // 'pomodoro' | 'stopwatch' | 'cap'
      targetType, // 'block' | 'tracker' | 'budget' | 'free'
      targetId,
      label,
      durationSec: mode === 'stopwatch' ? 0 : Math.max(60, Number(durationSec) || 1500),
      breakSec: Math.max(60, Number(breakSec) || 300),
      isBreak,
      elapsedSec: 0,
      running: true,
      startedAt: Date.now(),
      completedFired: false,
    };
    store.save(true);
    this.ensureLoop();
  }

  getCurrentElapsedSec() {
    const t = this.state;
    if (!t) return 0;
    const base = Number(t.elapsedSec || 0);
    if (!t.running || !t.startedAt) return base;
    return base + Math.floor((Date.now() - t.startedAt) / 1000);
  }

  getDisplaySeconds() {
    const t = this.state;
    if (!t) return 0;
    const elapsed = this.getCurrentElapsedSec();
    if (t.mode === 'stopwatch') return elapsed;
    return Math.max(0, Number(t.durationSec || 0) - elapsed);
  }

  getProgressRatio() {
    const t = this.state;
    if (!t || t.mode === 'stopwatch' || !t.durationSec) return 0;
    return Math.min(1, this.getCurrentElapsedSec() / t.durationSec);
  }

  togglePause() {
    const t = this.state;
    if (!t) return;
    if (t.running) {
      t.elapsedSec = this.getCurrentElapsedSec();
      t.running = false;
      t.startedAt = null;
    } else {
      t.running = true;
      t.startedAt = Date.now();
    }
    store.save(true);
    this.ensureLoop();
  }

  stopAndLog(saveMinutes = true) {
    const t = this.state;
    if (!t) return 0;
    const elapsedSec = this.getCurrentElapsedSec();
    const mins = Math.max(0, Math.round(elapsedSec / 60));

    if (saveMinutes && mins > 0 && !t.isBreak) {
      const profile = store.data.profiles.find((p) => p.id === t.profileId) || store.getActiveProfile();
      if (profile) {
        const day = store.ensureDailyLog(profile, todayKey());
        if (t.targetType === 'block' && t.targetId) {
          day.blockMinutes[t.targetId] = Number(day.blockMinutes[t.targetId] || 0) + mins;
        } else if (t.targetType === 'budget' && t.targetId) {
          day.capMinutes[t.targetId] = Number(day.capMinutes[t.targetId] || 0) + mins;
        } else if (t.targetType === 'tracker' && t.targetId) {
          const item = (profile.trackerItems || []).find((i) => i.id === t.targetId);
          if (item) {
            item.practiceMin = Number(item.practiceMin || 0) + mins;
            item.updatedAt = todayKey();
          }
          // Also log to first available block so daily focus chart reflects it
          const firstBlock = profile.blocks?.[0];
          if (firstBlock) {
            day.blockMinutes[firstBlock.id] = Number(day.blockMinutes[firstBlock.id] || 0) + mins;
          }
        } else {
          const firstBlock = profile.blocks?.[0];
          if (firstBlock) {
            day.blockMinutes[firstBlock.id] = Number(day.blockMinutes[firstBlock.id] || 0) + mins;
          }
        }
      }
    }

    store.data.activeTimer = null;
    store.save(true);
    this.stopLoop();
    return mins;
  }

  discard() {
    store.data.activeTimer = null;
    store.save(true);
    this.stopLoop();
  }

  ensureLoop() {
    if (this.intervalId) return;
    if (!this.state) return;
    this.intervalId = setInterval(() => this.tick(), 500);
  }

  stopLoop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  tick() {
    const t = this.state;
    if (!t) {
      this.stopLoop();
      return;
    }
    if (t.running && t.mode !== 'stopwatch') {
      const remaining = this.getDisplaySeconds();
      if (remaining <= 0 && !t.completedFired) {
        t.completedFired = true;
        t.elapsedSec = t.durationSec;
        t.running = false;
        t.startedAt = null;
        store.save(false);
        playSoftChime();
        if (typeof this.onFinish === 'function') this.onFinish({ ...t });
      }
    }
    if (typeof this.onTick === 'function') this.onTick();
  }

  resumeIfActive() {
    if (this.state && this.state.running) {
      this.ensureLoop();
    }
  }
}

export const timerEngine = new TimerEngine();
