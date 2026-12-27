// Multi-profile store backed by Firebase Auth + Firestore real-time sync.
// Never writes unauthenticated data to localStorage or synthetic guest IDs.
// Existing pre-upgrade localStorage data (if any) can be explicitly imported after signing in.

import { STORAGE_KEY, SCHEMA_VERSION, todayKey } from './constants.js';
import { createProfile, makeEmptyDailyLog, buildPresetConfig } from './presets.js';
import {
  initFirebase,
  getFirebase,
  handleFirestoreError,
  OperationType,
  onAuthStateChanged,
  collection,
  doc,
  query,
  where,
  setDoc,
  deleteDoc,
  onSnapshot,
  verifyUserDocConnectivity,
} from './firebase.js';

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
      firedToday: {},
    },
    activeTimer: null,
  };
}

const ALLOWED_PRESETS = new Set([
  'jee-boards',
  'boards-only',
  'junior-student',
  'discipline-lifestyle',
  'blank',
]);

function sanitizeProfile(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const presetId = ALLOWED_PRESETS.has(raw.presetId) ? raw.presetId : 'blank';
  const base = buildPresetConfig(presetId);
  const cleanId = String(raw.id || raw.profileId || `prof_${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '_');
  return {
    id: cleanId,
    name: String(raw.name || 'My Profile').trim().slice(0, 60) || 'My Profile',
    createdAt: raw.createdAt || todayKey(),
    presetId,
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

function serializeProfilePayload(profile) {
  return JSON.stringify({
    modules: profile.modules,
    labels: profile.labels,
    features: profile.features,
    rules: profile.rules,
    blocks: profile.blocks,
    categories: profile.categories,
    trackerItems: profile.trackerItems,
    roadmap: profile.roadmap,
    habits: profile.habits,
    budget: profile.budget,
    tasks: profile.tasks,
    recallCards: profile.recallCards,
    logs: profile.logs,
    examCountdowns: profile.examCountdowns,
    samplePapers: profile.samplePapers,
    mistakeTags: profile.mistakeTags,
    logCategories: profile.logCategories,
    dailyLogs: profile.dailyLogs,
  });
}

function buildUniqueProfileId(uid, existingId = null) {
  if (existingId && /^[a-zA-Z0-9_-]+$/.test(existingId) && existingId.length <= 100) {
    return existingId;
  }
  const prefix = String(uid || 'u').replace(/[^a-zA-Z0-9]/g, '').slice(0, 8);
  const rand = Math.random().toString(36).slice(2, 7);
  return `p_${prefix}_${Date.now().toString(36)}_${rand}`;
}

class Store {
  constructor() {
    this.data = createDefaultRoot();
    this.listeners = new Set();
    this.user = null;
    this.authReady = false;
    this.syncState = 'signed-out'; // 'signed-out' | 'loading' | 'syncing' | 'synced' | 'error'
    this.lastSyncedAt = null;
    this.lastError = null;
    this.unsubProfiles = null;
    this.unsubPrefs = null;
    this.saveTimers = new Map();
    this.prefSaveTimer = null;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    for (const fn of this.listeners) fn(this.data);
  }

  isAuthenticated() {
    return Boolean(this.user && getFirebase().auth?.currentUser);
  }

  getLegacyLocalProfiles() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.profiles)) return [];
      return parsed.profiles.map(sanitizeProfile).filter(Boolean);
    } catch {
      return [];
    }
  }

  clearLegacyLocalData() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  async initAuthSync() {
    try {
      const { auth } = await initFirebase();
      onAuthStateChanged(auth, (user) => {
        this.detachListeners();
        this.user = user || null;
        this.authReady = true;
        this.lastError = null;

        if (!user) {
          this.data = createDefaultRoot();
          this.syncState = 'signed-out';
          this.lastSyncedAt = null;
          this.emit();
          return;
        }

        this.syncState = 'loading';
        this.emit();
        verifyUserDocConnectivity(user.uid);
        this.attachUserListeners(user);
      });
    } catch (err) {
      this.authReady = true;
      this.syncState = 'error';
      this.lastError = err instanceof Error ? err.message : String(err);
      this.emit();
    }
  }

  detachListeners() {
    if (this.unsubProfiles) {
      this.unsubProfiles();
      this.unsubProfiles = null;
    }
    if (this.unsubPrefs) {
      this.unsubPrefs();
      this.unsubPrefs = null;
    }
    for (const id of this.saveTimers.values()) clearTimeout(id);
    this.saveTimers.clear();
    if (this.prefSaveTimer) {
      clearTimeout(this.prefSaveTimer);
      this.prefSaveTimer = null;
    }
  }

  attachUserListeners(user) {
    const { db } = getFirebase();
    let profilesLoaded = false;
    let prefsLoaded = false;

    const markReadyIfDone = () => {
      if (profilesLoaded && prefsLoaded) {
        this.syncState = 'synced';
        this.lastSyncedAt = new Date().toISOString();
      }
      this.emit();
    };

    const q = query(collection(db, 'profiles'), where('ownerId', '==', user.uid));
    this.unsubProfiles = onSnapshot(
      q,
      (snap) => {
        profilesLoaded = true;
        const nextProfiles = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          if (!d) return;
          let payload = {};
          try {
            payload = d.payloadJson ? JSON.parse(d.payloadJson) : {};
          } catch {
            payload = {};
          }
          const prof = sanitizeProfile({
            id: docSnap.id,
            name: d.name,
            presetId: d.presetId,
            createdAt: d.createdAt,
            ...payload,
          });
          if (prof) nextProfiles.push(prof);
        });
        nextProfiles.sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || '') || a.id.localeCompare(b.id));
        this.data.profiles = nextProfiles;
        this.data.onboarded = nextProfiles.length > 0;
        if (!nextProfiles.some((p) => p.id === this.data.activeProfileId)) {
          this.data.activeProfileId = nextProfiles[0]?.id || null;
        }
        markReadyIfDone();
      },
      (err) => {
        this.syncState = 'error';
        this.lastError = err?.message || 'Sync error';
        this.emit();
        handleFirestoreError(err, OperationType.LIST, 'profiles');
      }
    );

    const prefRef = doc(db, 'userPreferences', user.uid);
    this.unsubPrefs = onSnapshot(
      prefRef,
      (docSnap) => {
        prefsLoaded = true;
        if (docSnap.exists()) {
          const d = docSnap.data();
          if (d?.theme && ['light', 'dark', 'focus'].includes(d.theme)) {
            this.data.theme = d.theme;
            document.documentElement.setAttribute('data-theme', d.theme);
          }
          if (d?.activeProfileId && this.data.profiles.some((p) => p.id === d.activeProfileId)) {
            this.data.activeProfileId = d.activeProfileId;
          } else if (d?.activeProfileId && !this.data.activeProfileId) {
            this.data.activeProfileId = d.activeProfileId;
          }
          if (d?.notificationsJson) {
            try {
              const np = JSON.parse(d.notificationsJson);
              this.data.notifications = {
                ...this.data.notifications,
                ...np,
              };
            } catch {
              // ignore malformed json
            }
          }
        }
        markReadyIfDone();
      },
      (err) => {
        this.syncState = 'error';
        this.lastError = err?.message || 'Preferences sync error';
        this.emit();
        handleFirestoreError(err, OperationType.GET, `userPreferences/${user.uid}`);
      }
    );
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

  async persistProfileNow(profile) {
    const { db, auth } = getFirebase();
    const u = auth?.currentUser;
    if (!u || !profile) return;
    const payloadJson = serializeProfilePayload(profile);
    const payloadBytes = new TextEncoder().encode(payloadJson).length;
    if (payloadBytes > 890000) {
      throw new Error('Profile data is close to the sync size limit. Please export a JSON backup and archive old logs.');
    }
    const safePreset = ALLOWED_PRESETS.has(profile.presetId) ? profile.presetId : 'blank';
    const path = `profiles/${profile.id}`;
    this.syncState = 'syncing';
    this.emit();
    try {
      await setDoc(doc(db, 'profiles', profile.id), {
        ownerId: u.uid,
        profileId: profile.id,
        name: String(profile.name || 'My Profile').trim().slice(0, 60) || 'My Profile',
        presetId: safePreset,
        schemaVersion: SCHEMA_VERSION,
        payloadJson,
        createdAt: String(profile.createdAt || todayKey()).slice(0, 40),
        updatedAt: new Date().toISOString(),
      });
      this.syncState = 'synced';
      this.lastSyncedAt = new Date().toISOString();
      this.lastError = null;
      this.emit();
    } catch (err) {
      this.syncState = 'error';
      this.lastError = err?.message || 'Save failed';
      this.emit();
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  }

  async persistPreferencesNow() {
    const { db, auth } = getFirebase();
    const u = auth?.currentUser;
    if (!u) return;
    const path = `userPreferences/${u.uid}`;
    try {
      await setDoc(doc(db, 'userPreferences', u.uid), {
        ownerId: u.uid,
        theme: this.data.theme || 'light',
        activeProfileId: String(this.data.activeProfileId || ''),
        notificationsJson: JSON.stringify({
          enabled: Boolean(this.data.notifications?.enabled),
          blockTransitions: Boolean(this.data.notifications?.blockTransitions),
          habitSlots: Boolean(this.data.notifications?.habitSlots),
          timeCaps: Boolean(this.data.notifications?.timeCaps),
        }),
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      this.syncState = 'error';
      this.lastError = err?.message || 'Preference save failed';
      this.emit();
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  }

  save(notify = true, specificProfile = null) {
    if (notify) this.emit();
    if (!this.isAuthenticated()) return;

    const target = specificProfile || this.getActiveProfile();
    if (target) {
      const prev = this.saveTimers.get(target.id);
      if (prev) clearTimeout(prev);
      const t = setTimeout(() => {
        this.saveTimers.delete(target.id);
        this.persistProfileNow(target).catch(() => {});
      }, 280);
      this.saveTimers.set(target.id, t);
    }

    if (this.prefSaveTimer) clearTimeout(this.prefSaveTimer);
    this.prefSaveTimer = setTimeout(() => {
      this.prefSaveTimer = null;
      this.persistPreferencesNow().catch(() => {});
    }, 350);
  }

  async createAndActivateProfile(presetId, customName = '') {
    const u = getFirebase().auth?.currentUser;
    if (!u) throw new Error('Sign in required before creating a profile.');
    const raw = createProfile(presetId, customName);
    raw.id = buildUniqueProfileId(u.uid);
    this.data.profiles.push(raw);
    this.data.activeProfileId = raw.id;
    this.data.onboarded = true;
    this.emit();
    await this.persistProfileNow(raw);
    await this.persistPreferencesNow();
    return raw;
  }

  switchProfile(profileId) {
    if (this.data.profiles.some((p) => p.id === profileId)) {
      this.data.activeProfileId = profileId;
      this.emit();
      if (this.isAuthenticated()) {
        this.persistPreferencesNow().catch(() => {});
      }
    }
  }

  async deleteProfile(profileId) {
    if (this.data.profiles.length <= 1) return false;
    const { db, auth } = getFirebase();
    const u = auth?.currentUser;
    if (!u) return false;

    const prev = this.saveTimers.get(profileId);
    if (prev) {
      clearTimeout(prev);
      this.saveTimers.delete(profileId);
    }

    this.data.profiles = this.data.profiles.filter((p) => p.id !== profileId);
    if (this.data.activeProfileId === profileId) {
      this.data.activeProfileId = this.data.profiles[0]?.id || null;
    }
    this.emit();
    try {
      await deleteDoc(doc(db, 'profiles', profileId));
      await this.persistPreferencesNow();
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `profiles/${profileId}`);
    }
  }

  async clearAllProfiles() {
    const { db, auth } = getFirebase();
    const u = auth?.currentUser;
    if (!u) return;
    for (const t of this.saveTimers.values()) clearTimeout(t);
    this.saveTimers.clear();
    if (this.prefSaveTimer) {
      clearTimeout(this.prefSaveTimer);
      this.prefSaveTimer = null;
    }
    const ids = this.data.profiles.map((p) => p.id);
    this.data.profiles = [];
    this.data.activeProfileId = null;
    this.data.onboarded = false;
    this.emit();
    for (const id of ids) {
      try {
        await deleteDoc(doc(db, 'profiles', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `profiles/${id}`);
      }
    }
    await this.persistPreferencesNow();
  }

  setTheme(theme) {
    if (['light', 'dark', 'focus'].includes(theme)) {
      this.data.theme = theme;
      document.documentElement.setAttribute('data-theme', theme);
      this.emit();
      if (this.isAuthenticated()) {
        this.persistPreferencesNow().catch(() => {});
      }
    }
  }

  async importLegacyLocalProfiles() {
    const u = getFirebase().auth?.currentUser;
    if (!u) return { ok: false, error: 'Sign in required.' };
    const legacy = this.getLegacyLocalProfiles();
    if (!legacy.length) return { ok: false, error: 'No previous local profiles found.' };
    for (const prof of legacy) {
      prof.id = buildUniqueProfileId(u.uid);
      this.data.profiles.push(prof);
      await this.persistProfileNow(prof);
    }
    this.data.activeProfileId = this.data.profiles[this.data.profiles.length - 1].id;
    this.data.onboarded = true;
    await this.persistPreferencesNow();
    this.clearLegacyLocalData();
    this.emit();
    return { ok: true, count: legacy.length };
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

  async importJSON(jsonText, mode = 'merge') {
    const u = getFirebase().auth?.currentUser;
    if (!u) return { ok: false, error: 'Please sign in with Google before importing.' };

    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      return { ok: false, error: 'That file is not valid JSON.' };
    }

    let incoming = [];
    if (parsed?.data && Array.isArray(parsed.data.profiles)) {
      incoming = parsed.data.profiles.map(sanitizeProfile).filter(Boolean);
    } else if (parsed?.profile && typeof parsed.profile === 'object') {
      const p = sanitizeProfile(parsed.profile);
      if (p) incoming = [p];
    } else if (Array.isArray(parsed?.profiles)) {
      incoming = parsed.profiles.map(sanitizeProfile).filter(Boolean);
    } else {
      return { ok: false, error: 'Unrecognized Productive Registry backup format.' };
    }

    if (!incoming.length) return { ok: false, error: 'Backup contains no profiles.' };

    if (mode === 'replace') {
      const oldIds = this.data.profiles.map((p) => p.id);
      const { db } = getFirebase();
      for (const oldId of oldIds) {
        try {
          await deleteDoc(doc(db, 'profiles', oldId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `profiles/${oldId}`);
        }
      }
      this.data.profiles = [];
    }

    for (const prof of incoming) {
      prof.id = buildUniqueProfileId(u.uid);
      this.data.profiles.push(prof);
      await this.persistProfileNow(prof);
    }

    this.data.activeProfileId = this.data.profiles[this.data.profiles.length - 1].id;
    this.data.onboarded = true;
    await this.persistPreferencesNow();
    this.emit();
    return { ok: true, count: incoming.length };
  }

  getStorageSizeKB() {
    try {
      return (new Blob([JSON.stringify(this.data.profiles)]).size / 1024).toFixed(1);
    } catch {
      return '0.0';
    }
  }
}

export const store = new Store();
