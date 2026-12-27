// 100% localStorage persisted multi-profile store with JSON Export/Import and safe migration

import { STORAGE_KEY, SCHEMA_VERSION, todayKey } from './constants.js';
import { createProfile, makeEmptyDailyLog, buildPresetConfig } from './presets.js';

function createDefaultRoot() {
  return {
    version: SCHEMA_VERSION,
    onboarded: false,
    theme: 'light', // 'light' | 'dark' | 'focus'
    activeProfileId: null,
    profiles: [],
    notifications: {
      enabled: false,
      blockTransitions: true,
      habitSlots: true,
      timeCaps: true,
      firedToday: {}, // { dateKey: { id: true } }
    },
    activeTimer: null, // persisted live timer state across reloads
  };
}

function sanitizeProfile(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const base = buildPresetConfig(raw.presetId || 'blank');
  return {
    id: String(raw.id || `prof_${Date.now()}`),
    name: String(raw.name || 'My Profile'),
    createdAt: raw.createdAt || todayKey(),
    presetId: raw.presetId || 'blank',
    modules: { ...base.modules, ...(raw.modules || {}) },
    labels: { ...base.labels, ...(raw.labels || {}) },
    features: { ...base.features, ...(raw.features || {}) },
    rules: { ...base.rules, ...(raw.rules || {}) },
    blocks: Array.isArray(raw.blocks) ? raw.blocks : base.blocks,
    categories: Array.isArray(raw.categories) ? raw.categories : base.categories,
    trackerItems: Array.isArray(raw.trackerItems) ? raw.trackerItems : [],
    roadmap: Array.isArray(raw.roadmap) ? raw.roadmap : [],
    habits: Array.isArray(raw.habits) ? raw.habits : [],
    budget: Array.isArray(raw.budget) ? raw.budget : [],
    tasks: Array.isArray(raw.tasks) ? raw.tasks : [],
    recallCards: Array.isArray(raw.recallCards) ? raw.recallCards : [],
    logs: Array.isArray(raw.logs) ? raw.logs : [],
    examCountdowns: Array.isArray(raw.examCountdowns) ? raw.examCountdowns : [],
    samplePapers: Array.isArray(raw.samplePapers) ? raw.samplePapers : [],
    mistakeTags: Array.isArray(raw.mistakeTags) ? raw.mistakeTags : base.mistakeTags,
    logCategories: Array.isArray(raw.logCategories) ? raw.logCategories : base.logCategories,
    dailyLogs: raw.dailyLogs && typeof raw.dailyLogs === 'object' ? raw.dailyLogs : {},
  };
}

function sanitizeRoot(raw) {
  const def = createDefaultRoot();
  if (!raw || typeof raw !== 'object') return def;
  const profiles = Array.isArray(raw.profiles)
    ? raw.profiles.map(sanitizeProfile).filter(Boolean)
    : [];
  const activeProfileId = profiles.some((p) => p.id === raw.activeProfileId)
    ? raw.activeProfileId
    : profiles[0]?.id || null;
  const theme = ['light', 'dark', 'focus'].includes(raw.theme) ? raw.theme : 'light';
  return {
    version: SCHEMA_VERSION,
    onboarded: Boolean(raw.onboarded && profiles.length > 0),
    theme,
    activeProfileId,
    profiles,
    notifications: {
      ...def.notifications,
      ...(raw.notifications || {}),
      firedToday:
        raw.notifications?.firedToday && typeof raw.notifications.firedToday === 'object'
          ? raw.notifications.firedToday
          : {},
    },
    activeTimer: raw.activeTimer && typeof raw.activeTimer === 'object' ? raw.activeTimer : null,
  };
}

class Store {
  constructor() {
    this.data = this.load();
    this.listeners = new Set();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultRoot();
      const parsed = JSON.parse(raw);
      return sanitizeRoot(parsed);
    } catch (err) {
      console.warn('Could not load saved registry state, starting fresh.', err);
      return createDefaultRoot();
    }
  }

  save(notify = true) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch (err) {
      console.warn('localStorage save failed:', err);
    }
    if (notify) {
      for (const fn of this.listeners) fn(this.data);
    }
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  getActiveProfile() {
    if (!this.data.profiles.length) return null;
    return (
      this.data.profiles.find((p) => p.id === this.data.activeProfileId) ||
      this.data.profiles[0]
    );
  }

  ensureDailyLog(profile, dateKey = todayKey()) {
    if (!profile.dailyLogs[dateKey]) {
      profile.dailyLogs[dateKey] = makeEmptyDailyLog();
    }
    const log = profile.dailyLogs[dateKey];
    if (!log.blockMinutes) log.blockMinutes = {};
    if (!log.tasksDone) log.tasksDone = {};
    if (!log.habitDone) log.habitDone = {};
    if (!log.capMinutes) log.capMinutes = {};
    if (!log.guardrail) {
      log.guardrail = { consumed: 0, produced: 0, consumedMinutes: 0, producedMinutes: 0, entries: [] };
    }
    if (!Array.isArray(log.guardrail.entries)) log.guardrail.entries = [];
    return log;
  }

  createAndActivateProfile(presetId, customName = '') {
    const profile = createProfile(presetId, customName);
    this.data.profiles.push(profile);
    this.data.activeProfileId = profile.id;
    this.data.onboarded = true;
    this.save();
    return profile;
  }

  switchProfile(profileId) {
    if (this.data.profiles.some((p) => p.id === profileId)) {
      this.data.activeProfileId = profileId;
      this.save();
    }
  }

  deleteProfile(profileId) {
    if (this.data.profiles.length <= 1) return false;
    this.data.profiles = this.data.profiles.filter((p) => p.id !== profileId);
    if (this.data.activeProfileId === profileId) {
      this.data.activeProfileId = this.data.profiles[0]?.id || null;
    }
    this.save();
    return true;
  }

  setTheme(theme) {
    if (['light', 'dark', 'focus'].includes(theme)) {
      this.data.theme = theme;
      document.documentElement.setAttribute('data-theme', theme);
      this.save();
    }
  }

  exportJSON(scope = 'all') {
    const payload =
      scope === 'profile'
        ? {
            app: 'Productive Registry',
            exportType: 'profile',
            version: SCHEMA_VERSION,
            exportedAt: new Date().toISOString(),
            profile: this.getActiveProfile(),
          }
        : {
            app: 'Productive Registry',
            exportType: 'full_backup',
            version: SCHEMA_VERSION,
            exportedAt: new Date().toISOString(),
            data: this.data,
          };
    return JSON.stringify(payload, null, 2);
  }

  importJSON(jsonText, mode = 'replace') {
    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      return { ok: false, error: 'That file is not valid JSON.' };
    }

    // Full backup format
    if (parsed && parsed.data && Array.isArray(parsed.data.profiles)) {
      const sanitized = sanitizeRoot(parsed.data);
      if (!sanitized.profiles.length) {
        return { ok: false, error: 'Backup contains no profiles.' };
      }
      if (mode === 'merge') {
        const existingIds = new Set(this.data.profiles.map((p) => p.id));
        for (const prof of sanitized.profiles) {
          if (existingIds.has(prof.id)) {
            prof.id = `prof_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
            prof.name = `${prof.name} (Imported)`;
          }
          this.data.profiles.push(prof);
        }
        this.data.activeProfileId = this.data.profiles[this.data.profiles.length - 1].id;
        this.data.onboarded = true;
      } else {
        this.data = sanitized;
      }
      this.save();
      return { ok: true, count: sanitized.profiles.length };
    }

    // Single profile format
    if (parsed && parsed.profile && typeof parsed.profile === 'object') {
      const prof = sanitizeProfile(parsed.profile);
      if (!prof) return { ok: false, error: 'Could not read profile data.' };
      if (this.data.profiles.some((p) => p.id === prof.id)) {
        prof.id = `prof_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        prof.name = `${prof.name} (Imported)`;
      }
      this.data.profiles.push(prof);
      this.data.activeProfileId = prof.id;
      this.data.onboarded = true;
      this.save();
      return { ok: true, count: 1 };
    }

    // Raw root fallback
    if (parsed && Array.isArray(parsed.profiles)) {
      const sanitized = sanitizeRoot(parsed);
      if (!sanitized.profiles.length) return { ok: false, error: 'No profiles found in JSON.' };
      this.data = sanitized;
      this.save();
      return { ok: true, count: sanitized.profiles.length };
    }

    return { ok: false, error: 'Unrecognized Productive Registry backup format.' };
  }

  getStorageSizeKB() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || '';
      return (new Blob([raw]).size / 1024).toFixed(1);
    } catch {
      return '0.0';
    }
  }
}

export const store = new Store();
