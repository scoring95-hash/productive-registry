// Productive Registry — Main App Orchestrator, Dynamic Navigation, Slide-Up Drawers & Event Delegation

import {
  icon, esc, uid, todayKey, addDays, formatFullDate, formatClock,
  COLOR_PALETTE, PICKER_ICONS,
} from './constants.js';
import { PRESET_LIST, applyPresetSafely } from './presets.js';
import { store } from './state.js';
import { signInWithGoogle, signOutUser } from './firebase.js';
import {
  getJarvisConfig, saveJarvisConfig, testJarvisConnection, askJarvis,
} from './jarvis.js';
import {
  getDueRecallCards, scheduleNextRecall, getRolloverCandidates, getDeferredTasks,
} from './engine.js';
import { timerEngine } from './timer.js';
import { pwaManager } from './pwa.js';
import {
  requestNotificationPermission, showLocalNotification, checkScheduledReminders,
} from './notifications.js';
import {
  renderOnboarding, renderTodayView, renderTrackersView,
  renderLogsView, renderRecallView, renderInsightsView,
} from './views-main.js';
import { renderCustomizeView } from './views-customize.js';

const ui = {
  tab: 'today',
  onboardPreset: 'jee-boards',
  onboardName: '',
  trackerTier: 'all',
  trackerCat: 'all',
  trackerStatus: 'all',
  recallFilter: 'due',
  recallFlipped: false,
  budgetViewDay: null,
  importMode: 'merge',
  sheetOnSubmit: null,
  signInError: '',
  needsStandalone: false,
};

const appEl = document.getElementById('app');
const dialogEl = document.getElementById('sheet-dialog');
const sheetTitleEl = document.getElementById('sheet-title');
const sheetBodyEl = document.getElementById('sheet-body');
const sheetFooterEl = document.getElementById('sheet-footer');
const sheetCloseBtn = document.getElementById('sheet-close-btn');
const importInputEl = document.getElementById('import-file-input');
const toastContainer = document.getElementById('toast-container');

function toast(msg, tone = 'default') {
  toastContainer.replaceChildren();
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `${tone === 'good' ? icon('check', 'icon-sm') : tone === 'warn' ? icon('info', 'icon-sm') : ''}${esc(msg)}`;
  toastContainer.appendChild(el);
  setTimeout(() => {
    if (!el.isConnected) return;
    el.style.opacity = '0';
    el.style.transform = 'translateY(-10px)';
    el.style.transition = 'opacity 180ms ease, transform 180ms ease';
    setTimeout(() => el.remove(), 200);
  }, 2400);
}

function shortTabLabel(label) {
  const clean = String(label || '').trim();
  if (clean.length <= 10) return clean;
  if (clean.includes('&')) return clean.split('&')[0].trim();
  if (clean.includes(' ')) return clean.split(' ')[0].trim();
  return clean.slice(0, 9) + '…';
}

function getEnabledTabs(profile) {
  const m = profile.modules;
  const l = profile.labels;
  const dueRecall = m.recall ? getDueRecallCards(profile, todayKey()).due.length : 0;
  const tabs = [
    { id: 'today', label: l.today || 'Today', icon: 'home', badge: 0 },
  ];
  if (m.trackers) tabs.push({ id: 'trackers', label: l.trackers || 'Trackers', icon: 'target', badge: 0 });
  if (m.logs) tabs.push({ id: 'logs', label: l.logs || 'Logs', icon: 'clipboard', badge: 0 });
  if (m.recall) tabs.push({ id: 'recall', label: l.recall || 'Recall', icon: 'brain', badge: dueRecall });
  if (m.insights) tabs.push({ id: 'insights', label: l.insights || 'Insights', icon: 'chart', badge: 0 });
  tabs.push({ id: 'customize', label: l.customize || 'Customize', icon: 'sliders', badge: 0 });
  return tabs;
}

async function ensureSignedIn() {
  if (store.isAuthenticated()) return true;
  const res = await signInWithGoogle();
  if (!res.ok) {
    ui.signInError = res.message || 'Sign-in cancelled or blocked.';
    ui.needsStandalone = Boolean(res.needsStandalone);
    renderShell();
    toast('Sign in with Google to save & sync', 'warn');
    return false;
  }
  ui.signInError = '';
  ui.needsStandalone = false;
  return true;
}

function renderShell() {
  document.documentElement.setAttribute('data-theme', store.data.theme || 'light');

  if (!store.data.onboarded || !store.getActiveProfile()) {
    const legacyCount = store.user ? store.getLegacyLocalProfiles().length : 0;
    appEl.innerHTML = renderOnboarding(ui.onboardPreset, ui.onboardName, {
      user: store.user,
      syncState: store.syncState,
      legacyCount,
      signInError: ui.signInError,
      needsStandalone: ui.needsStandalone,
    });
    return;
  }

  const profile = store.getActiveProfile();
  const tabs = getEnabledTabs(profile);
  if (!tabs.some((t) => t.id === ui.tab)) {
    ui.tab = 'today';
  }
  const activeTabMeta = tabs.find((t) => t.id === ui.tab) || tabs[0];
  const presetMeta = PRESET_LIST.find((p) => p.id === profile.presetId) || PRESET_LIST[4];
  const isOffline = pwaManager.isOffline();

  let viewHtml = '';
  if (ui.tab === 'today') viewHtml = renderTodayView(profile, store);
  else if (ui.tab === 'trackers') viewHtml = renderTrackersView(profile, ui);
  else if (ui.tab === 'logs') viewHtml = renderLogsView(profile);
  else if (ui.tab === 'recall') viewHtml = renderRecallView(profile, ui);
  else if (ui.tab === 'insights') viewHtml = renderInsightsView(profile, ui);
  else viewHtml = renderCustomizeView(profile, store);

  const sidebarNav = tabs.map((t) => `
    <button type="button" class="nav-item ${ui.tab === t.id ? 'active' : ''}" data-action="goto-tab" data-tab="${t.id}">
      ${icon(t.icon, 'icon')}
      <span>${esc(t.label)}</span>
      ${t.badge > 0 ? `<span class="nav-badge">${t.badge}</span>` : ''}
    </button>
  `).join('');

  const bottomNav = tabs.map((t) => `
    <button type="button" class="bottom-tab ${ui.tab === t.id ? 'active' : ''}" data-action="goto-tab" data-tab="${t.id}" aria-label="${esc(t.label)}">
      ${icon(t.icon, 'icon')}
      <span>${esc(tabs.length >= 6 ? shortTabLabel(t.label) : t.label)}</span>
      ${t.badge > 0 ? `<span class="bottom-tab-dot" aria-hidden="true"></span>` : ''}
    </button>
  `).join('');

  const timer = timerEngine.state;
  const timerPill = timer ? `
    <div class="timer-pill" id="floating-timer-pill">
      <div class="timer-pill-meta" data-action="open-timer-sheet">
        <span class="timer-pill-time" id="pill-clock">${formatClock(timerEngine.getDisplaySeconds())}</span>
        <span class="timer-pill-label">${esc(timer.label)}</span>
      </div>
      <button type="button" class="timer-pill-btn" data-action="timer-toggle-pause" aria-label="${timer.running ? 'Pause timer' : 'Resume timer'}">
        ${icon(timer.running ? 'pause' : 'play', 'icon-sm')}
      </button>
      <button type="button" class="timer-pill-btn" data-action="timer-finish-log" aria-label="Stop and log session">
        ${icon('stop', 'icon-sm')}
      </button>
    </div>
  ` : '';

  const updateBanner = pwaManager.waitingWorker ? `
    <div class="advisor-item tone-info" style="margin-bottom:4px;">
      <span class="small bold">An updated version of Productive Registry is ready.</span>
      <button type="button" class="btn btn-sm btn-primary" data-action="apply-sw-update">Reload Now</button>
    </div>
  ` : '';

  appEl.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar" aria-label="Main navigation">
        <div class="brand">
          <img src="./icons/icon-96.png" alt="" class="brand-mark" width="34" height="34">
          <div class="brand-text">
            <span class="brand-name">Productive Registry</span>
            <span class="brand-sub">${esc(presetMeta.shortName)}</span>
          </div>
        </div>

        <button type="button" class="sidebar-profile-btn" data-action="open-profile-switcher" aria-label="Switch profile">
          <span class="sidebar-profile-meta">
            <span class="profile-dot" style="background:${presetMeta.color};"></span>
            <span class="sidebar-profile-name">${esc(profile.name)}</span>
          </span>
          ${icon('chevronDown', 'icon-sm')}
        </button>

        <nav class="sidebar-nav">${sidebarNav}</nav>

        <div class="sidebar-footer">
          <div class="theme-pills" role="group" aria-label="Theme">
            <button type="button" class="theme-pill ${store.data.theme === 'light' ? 'active' : ''}" data-action="set-theme" data-theme="light" title="Light theme">${icon('sun', 'icon-sm')}</button>
            <button type="button" class="theme-pill ${store.data.theme === 'dark' ? 'active' : ''}" data-action="set-theme" data-theme="dark" title="Dark theme">${icon('moon', 'icon-sm')}</button>
            <button type="button" class="theme-pill ${store.data.theme === 'focus' ? 'active' : ''}" data-action="set-theme" data-theme="focus" title="Focus theme">${icon('eye', 'icon-sm')}</button>
          </div>
        </div>
      </aside>

      <div class="main-wrap">
        <header class="topbar">
          <div class="topbar-left">
            <img src="./icons/icon-96.png" alt="" class="brand-mark brand-mark-mobile" width="30" height="30" style="width:30px;height:30px;">
            <div class="topbar-title-group">
              <h1 class="topbar-title">${esc(activeTabMeta.label)}</h1>
              <span class="topbar-date">${esc(formatFullDate(todayKey()))} · ${esc(profile.name)}</span>
            </div>
          </div>

          <div class="topbar-actions">
            ${isOffline ? `<span class="offline-dot-chip">${icon('wifiOff', 'icon-sm')} Offline</span>` : ''}
            <button type="button" class="icon-btn mobile-profile-btn" data-action="open-profile-switcher" aria-label="Switch profile">
              ${icon('users', 'icon')}
            </button>
            <button type="button" class="icon-btn" data-action="cycle-theme" aria-label="Switch theme (current: ${store.data.theme})" title="Theme: ${store.data.theme}">
              ${icon(store.data.theme === 'dark' ? 'moon' : store.data.theme === 'focus' ? 'eye' : 'sun', 'icon')}
            </button>
          </div>
        </header>

        <main class="main-content" id="main-content">
          ${updateBanner}
          ${viewHtml}
        </main>
      </div>

      ${timerPill}

      <button type="button" class="fab" data-action="open-quick-log" aria-label="Quick Log">
        ${icon('plus', 'icon')}
        <span>Log</span>
      </button>

      <nav class="bottom-nav" aria-label="Mobile navigation">
        ${bottomNav}
      </nav>
    </div>
  `;
}

// =============================
// Slide-Up Drawer Helpers
// =============================
function openSheet(title, bodyHtml, footerHtml = '', onMount = null) {
  sheetTitleEl.textContent = title;
  sheetBodyEl.innerHTML = bodyHtml;
  if (footerHtml) {
    sheetFooterEl.innerHTML = footerHtml;
    sheetFooterEl.classList.remove('hidden');
  } else {
    sheetFooterEl.innerHTML = '';
    sheetFooterEl.classList.add('hidden');
  }
  if (!dialogEl.open) {
    if (typeof dialogEl.showModal === 'function') dialogEl.showModal();
    else dialogEl.setAttribute('open', '');
  }
  if (typeof onMount === 'function') onMount(sheetBodyEl, sheetFooterEl);
}

function closeSheet() {
  if (dialogEl.open) {
    if (typeof dialogEl.close === 'function') dialogEl.close();
    else dialogEl.removeAttribute('open');
  }
}

sheetCloseBtn.addEventListener('click', closeSheet);
dialogEl.addEventListener('click', (e) => {
  if (e.target === dialogEl) closeSheet();
});

function colorAndIconPickerHtml(selectedColor, selectedIcon) {
  return `
    <div class="field">
      <span class="field-label">Color</span>
      <div class="swatch-row" data-picker="color">
        ${COLOR_PALETTE.map((c) => `
          <button type="button" class="swatch ${c.hex === selectedColor ? 'selected' : ''}" data-pick-color="${c.hex}" style="background:${c.hex};" aria-label="${c.label}">
            ${c.hex === selectedColor ? icon('check', 'icon-sm') : ''}
          </button>
        `).join('')}
      </div>
      <input type="hidden" id="pick-color-val" value="${esc(selectedColor || COLOR_PALETTE[0].hex)}">
    </div>
    <div class="field">
      <span class="field-label">Icon</span>
      <div class="icon-picker-grid" data-picker="icon">
        ${PICKER_ICONS.map((ic) => `
          <button type="button" class="icon-pick-btn ${ic === selectedIcon ? 'selected' : ''}" data-pick-icon="${ic}" aria-label="${ic}">
            ${icon(ic, 'icon-sm')}
          </button>
        `).join('')}
      </div>
      <input type="hidden" id="pick-icon-val" value="${esc(selectedIcon || 'target')}">
    </div>
  `;
}

// =============================
// Specific Drawers
// =============================
function openQuickLogSheet() {
  const profile = store.getActiveProfile();
  if (!profile) return;
  const mods = profile.modules;
  const labels = profile.labels;

  const isNonStudent = profile.presetId === 'discipline-lifestyle';
  const actions = [];
  if (mods.blocks) actions.push({ label: 'Add Task to Today', sub: 'Line up inside a daily block', icon: 'check', fn: () => openAddTaskSheet() });
  if (mods.guardrail) actions.push({ label: `Log ${labels.consumeLabel}`, sub: isNonStudent ? 'Podcast, book, Tech/AI, or tutorial' : 'Reading, session, or media input', icon: 'headphones', fn: () => openGuardrailSheet('consume') });
  if (mods.guardrail) actions.push({ label: `Log ${labels.produceLabel}`, sub: isNonStudent ? 'Deliberate practice rep or takeaway note' : 'Practice set, answers, or active output', icon: 'bolt', fn: () => openGuardrailSheet('produce') });
  if (mods.trackers) actions.push({ label: `Add ${labels.trackerUnit}`, sub: `Add to ${labels.trackers}`, icon: 'target', fn: () => openTrackerEditorSheet(null) });
  if (mods.recall) actions.push({ label: `Add ${labels.recall} Card`, sub: 'Auto-scheduled spaced repetition', icon: 'brain', fn: () => openAddRecallSheet() });
  if (mods.logs) actions.push({ label: `Add ${labels.logTitle}`, sub: 'Record score or practice reflection', icon: 'clipboard', fn: () => openAddLogSheet() });
  actions.push({ label: 'Start Focus Timer', sub: 'Pomodoro or stopwatch session', icon: 'play', fn: () => openStartTimerSheet() });
  if (getJarvisConfig().enabled) {
    actions.push({ label: 'Ask OpenJarvis Coach', sub: 'Private check-in with your local server', icon: 'sparkles', fn: () => openJarvisCoachSheet() });
  }

  openSheet(
    'Quick Log',
    `<div class="stack-sm">
      ${actions.map((a, i) => `
        <button type="button" class="habit-tile" style="width:100%;" data-ql-idx="${i}">
          <span class="cat-icon-box" style="width:36px;height:36px;background:var(--accent-soft);color:var(--accent);">${icon(a.icon, 'icon-sm')}</span>
          <span class="habit-text">
            <span class="habit-name">${esc(a.label)}</span>
            <span class="habit-slot">${esc(a.sub)}</span>
          </span>
          ${icon('chevronRight', 'icon-sm')}
        </button>
      `).join('')}
    </div>`,
    '',
    (body) => {
      body.querySelectorAll('[data-ql-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          actions[Number(btn.dataset.qlIdx)].fn();
        });
      });
    }
  );
}

function openJarvisCoachSheet() {
  const profile = store.getActiveProfile();
  const cfg = getJarvisConfig();
  openSheet(
    'OpenJarvis Coach',
    `
      <div class="xs muted">Connected to <code>${esc(cfg.endpoint)}</code>${cfg.model ? ` · model: <code>${esc(cfg.model)}</code>` : ''}</div>
      <div class="pill-toggle-group">
        <button type="button" class="btn btn-xs btn-secondary" data-jv-quick="Give me a concise 3-bullet morning briefing for today based on my current snapshot.">Morning briefing</button>
        <button type="button" class="btn btn-xs btn-secondary" data-jv-quick="I feel low energy today. Give me a realistic Minimum Viable Day plan to protect my streak.">MVD rescue plan</button>
        <button type="button" class="btn btn-xs btn-secondary" data-jv-quick="Analyze my balance between input and active practice and suggest one immediate next step.">Check balance</button>
      </div>
      <label class="field">
        <span class="field-label">Ask your coach</span>
        <textarea class="textarea" id="jv-prompt" placeholder="What should I prioritize next?"></textarea>
      </label>
      <div id="jv-output" class="card-subtle small hidden" style="white-space:pre-wrap;line-height:1.5;"></div>
    `,
    `<button type="button" class="btn btn-secondary" id="jv-close">Close</button>
     <button type="button" class="btn btn-primary" id="jv-send">${icon('sparkles', 'icon-sm')} Ask Coach</button>`,
    (body, footer) => {
      const promptEl = body.querySelector('#jv-prompt');
      const outEl = body.querySelector('#jv-output');
      const sendBtn = footer.querySelector('#jv-send');
      footer.querySelector('#jv-close').addEventListener('click', closeSheet);
      body.querySelectorAll('[data-jv-quick]').forEach((b) => {
        b.addEventListener('click', () => { promptEl.value = b.dataset.jvQuick; });
      });
      sendBtn.addEventListener('click', async () => {
        const text = promptEl.value.trim();
        if (!text) return toast('Enter a question first', 'warn');
        sendBtn.disabled = true;
        outEl.classList.remove('hidden');
        outEl.textContent = 'Thinking with OpenJarvis…';
        const res = await askJarvis(text, profile, store);
        sendBtn.disabled = false;
        outEl.textContent = res.ok ? res.reply : `Error: ${res.error}`;
      });
    }
  );
}

function openProfileSwitcherSheet() {
  const active = store.getActiveProfile();
  openSheet(
    'Switch Profile',
    `<div class="stack-sm">
      ${store.data.profiles.map((p) => {
        const meta = PRESET_LIST.find((x) => x.id === p.presetId) || PRESET_LIST[4];
        const isCur = active && p.id === active.id;
        return `
          <button type="button" class="habit-tile ${isCur ? 'done' : ''}" style="width:100%;" data-sw-prof="${p.id}">
            <span class="cat-icon-box" style="width:36px;height:36px;background:${meta.color}22;color:${meta.color};">${icon(meta.icon, 'icon-sm')}</span>
            <span class="habit-text">
              <span class="habit-name">${esc(p.name)}</span>
              <span class="habit-slot">${esc(meta.shortName)}</span>
            </span>
            ${isCur ? icon('check', 'icon-sm') : ''}
          </button>
        `;
      }).join('')}
    </div>`,
    `<button type="button" class="btn btn-primary" id="sheet-new-prof-btn">${icon('plus', 'icon-sm')} New Profile from Preset</button>`,
    (body, footer) => {
      body.querySelectorAll('[data-sw-prof]').forEach((btn) => {
        btn.addEventListener('click', () => {
          store.switchProfile(btn.dataset.swProf);
          ui.tab = 'today';
          closeSheet();
          toast('Switched profile');
        });
      });
      footer.querySelector('#sheet-new-prof-btn').addEventListener('click', openNewProfileSheet);
    }
  );
}

function openNewProfileSheet() {
  openSheet(
    'Create New Profile',
    `
      <label class="field">
        <span class="field-label">Profile Name</span>
        <input type="text" class="input" id="np-name" placeholder="e.g. Personal Life, Sibling, Class 10" maxlength="40">
      </label>
      <label class="field">
        <span class="field-label">Mode Preset</span>
        <select class="select" id="np-preset">
          ${PRESET_LIST.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}
        </select>
      </label>
    `,
    `<button type="button" class="btn btn-secondary" id="np-cancel">Cancel</button>
     <button type="button" class="btn btn-primary" id="np-save">Create Profile</button>`,
    (body, footer) => {
      footer.querySelector('#np-cancel').addEventListener('click', closeSheet);
      footer.querySelector('#np-save').addEventListener('click', async () => {
        const name = body.querySelector('#np-name').value.trim();
        const preset = body.querySelector('#np-preset').value;
        if (!(await ensureSignedIn())) return;
        try {
          await store.createAndActivateProfile(preset, name);
          ui.tab = 'today';
          closeSheet();
          window.scrollTo(0, 0);
          toast('New profile ready & synced', 'good');
        } catch (err) {
          toast(err?.message || 'Could not create profile', 'warn');
        }
      });
    }
  );
}

function openAddTaskSheet(defaultBlockId = null) {
  const profile = store.getActiveProfile();
  const blocks = profile.blocks || [];
  const cats = profile.categories || [];
  openSheet(
    'Add Task to Today',
    `
      <label class="field">
        <span class="field-label">Task</span>
        <input type="text" class="input" id="tk-title" placeholder="What deserves your focus?" autofocus>
      </label>
      <div class="input-row stack-mobile">
        <label class="field">
          <span class="field-label">Daily Block</span>
          <select class="select" id="tk-block">
            <option value="">General Priority</option>
            ${blocks.map((b) => `<option value="${b.id}" ${b.id === (defaultBlockId || blocks[0]?.id) ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}
          </select>
        </label>
        <label class="field">
          <span class="field-label">Category</span>
          <select class="select" id="tk-cat">
            <option value="">None</option>
            ${cats.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}
          </select>
        </label>
      </div>
      <div class="setting-row" style="border:none;padding:4px 0;">
        <div class="stack-sm" style="gap:1px;">
          <span class="small bold">Mark as Minimum Viable Day (MVD)</span>
          <span class="xs muted">Highlighted on Low-energy days to protect your streak.</span>
        </div>
        <label class="switch"><input type="checkbox" id="tk-mvd"><span class="switch-track"></span></label>
      </div>
    `,
    `<button type="button" class="btn btn-secondary" id="tk-cancel">Cancel</button>
     <button type="button" class="btn btn-primary" id="tk-save">Add Task</button>`,
    (body, footer) => {
      footer.querySelector('#tk-cancel').addEventListener('click', closeSheet);
      const save = () => {
        const title = body.querySelector('#tk-title').value.trim();
        if (!title) return toast('Enter a task title', 'warn');
        profile.tasks.push({
          id: uid('tsk'),
          title,
          blockId: body.querySelector('#tk-block').value || null,
          categoryId: body.querySelector('#tk-cat').value || null,
          dueDate: todayKey(),
          done: false,
          doneDate: null,
          mvd: body.querySelector('#tk-mvd').checked,
          deferredToReset: false,
        });
        store.save();
        closeSheet();
        toast('Task added', 'good');
      };
      footer.querySelector('#tk-save').addEventListener('click', save);
      body.querySelector('#tk-title').addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
    }
  );
}

function openGuardrailSheet(kind = 'consume') {
  const profile = store.getActiveProfile();
  const labels = profile.labels;
  const isConsume = kind === 'consume';
  const defaultMins = isConsume ? (profile.rules.guardrailUnit === 'minutes' ? 30 : 45) : (profile.rules.guardrailActionMinutes || 30);
  const cats = profile.logCategories || ['Podcast', 'Book', 'Tech / AI', 'Lecture', 'Practice'];
  const showTakeaway = Boolean(profile.features?.showTakeawayCheckbox);
  const isNonStudent = profile.presetId === 'discipline-lifestyle';
  const consumePlaceholder = isNonStudent
    ? 'e.g. Podcast episode, book section, or AI tutorial'
    : 'e.g. Topic, reading section, or session';
  const producePlaceholder = isNonStudent
    ? 'e.g. 25m coding drill, music reps, or key note'
    : 'e.g. Practice set, solved questions, or written notes';

  openSheet(
    `Log ${isConsume ? labels.consumeLabel : labels.produceLabel}`,
    `
      <label class="field">
        <span class="field-label">Title / Session</span>
        <input type="text" class="input" id="gr-title" placeholder="${isConsume ? consumePlaceholder : producePlaceholder}" autofocus>
      </label>
      <div class="input-row stack-mobile">
        <label class="field">
          <span class="field-label">Minutes</span>
          <input type="number" class="input" id="gr-mins" min="1" max="360" value="${defaultMins}">
        </label>
        <label class="field">
          <span class="field-label">Type / Source</span>
          <select class="select" id="gr-cat">
            ${cats.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
          </select>
        </label>
      </div>
      ${isConsume && showTakeaway ? `
        <label class="field">
          <span class="field-label">1 Key Takeaway / Practice Action (optional now)</span>
          <textarea class="textarea" id="gr-note" placeholder="What one idea will you practice or test?"></textarea>
        </label>
        <div class="setting-row" style="border:none;padding:2px 0;">
          <span class="small bold">Takeaway action already done?</span>
          <label class="switch"><input type="checkbox" id="gr-tkdone"><span class="switch-track"></span></label>
        </div>
      ` : `
        <label class="field">
          <span class="field-label">Short Note (optional)</span>
          <input type="text" class="input" id="gr-note" placeholder="Quick reflection or result">
        </label>
      `}
      ${isConsume && profile.modules.recall ? `
        <div class="setting-row" style="border:none;padding:2px 0;">
          <span class="small bold">Also add note to ${esc(labels.recall)} queue</span>
          <label class="switch"><input type="checkbox" id="gr-add-recall"><span class="switch-track"></span></label>
        </div>
      ` : ''}
    `,
    `<button type="button" class="btn btn-secondary" id="gr-cancel">Cancel</button>
     <button type="button" class="btn btn-primary" id="gr-save">Save Entry</button>`,
    (body, footer) => {
      footer.querySelector('#gr-cancel').addEventListener('click', closeSheet);
      footer.querySelector('#gr-save').addEventListener('click', () => {
        const title = body.querySelector('#gr-title').value.trim();
        if (!title) return toast('Enter a title', 'warn');
        const mins = Math.max(1, Number(body.querySelector('#gr-mins').value) || defaultMins);
        const category = body.querySelector('#gr-cat').value;
        const note = body.querySelector('#gr-note')?.value.trim() || '';
        const tkDone = body.querySelector('#gr-tkdone')?.checked || false;
        const addRecall = body.querySelector('#gr-add-recall')?.checked || false;
        const dk = todayKey();
        const day = store.ensureDailyLog(profile, dk);

        if (isConsume) {
          day.guardrail.consumed = Number(day.guardrail.consumed || 0) + 1;
          day.guardrail.consumedMinutes = Number(day.guardrail.consumedMinutes || 0) + mins;
        } else {
          day.guardrail.produced = Number(day.guardrail.produced || 0) + 1;
          day.guardrail.producedMinutes = Number(day.guardrail.producedMinutes || 0) + mins;
        }
        day.guardrail.entries.push({
          id: uid('gr'),
          type: isConsume ? 'consume' : 'produce',
          title,
          minutes: mins,
          category,
          takeawayDone: isConsume ? tkDone : true,
          takeawayNote: note,
          ts: Date.now(),
        });
        if (addRecall && note) {
          profile.recallCards.push({
            id: uid('rc'),
            prompt: `Key takeaway: ${title}`,
            answer: note,
            categoryId: profile.categories?.[0]?.id || null,
            nextDue: addDays(dk, profile.rules?.recallIntervals?.[0] || 1),
            stage: 0,
            reviews: 0,
            lastResult: null,
          });
        }
        store.save();
        closeSheet();
        toast(isConsume ? `${labels.consumeLabel} logged` : `${labels.produceLabel} logged`, 'good');
      });
    }
  );
}

function openTrackerEditorSheet(itemId = null) {
  const profile = store.getActiveProfile();
  const labels = profile.labels;
  const statuses = labels.trackerStatuses || ['Not Started', 'In Progress', 'Needs Practice', 'Done'];
  const existing = itemId ? profile.trackerItems.find((i) => i.id === itemId) : null;
  const cats = profile.categories || [];

  openSheet(
    existing ? `Edit ${labels.trackerUnit}` : `Add ${labels.trackerUnit}`,
    `
      <label class="field">
        <span class="field-label">Title</span>
        <input type="text" class="input" id="tr-title" value="${esc(existing?.title || '')}" placeholder="Chapter, skill, homework, or project">
      </label>
      <div class="input-row stack-mobile">
        <label class="field">
          <span class="field-label">Category</span>
          <select class="select" id="tr-cat">
            ${cats.map((c) => `<option value="${c.id}" ${c.id === (existing?.categoryId || cats[0]?.id) ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
          </select>
        </label>
        <label class="field">
          <span class="field-label">Group</span>
          <select class="select" id="tr-tier">
            <option value="primary" ${existing?.tier !== 'secondary' ? 'selected' : ''}>${esc(labels.primaryGroup)}</option>
            <option value="secondary" ${existing?.tier === 'secondary' ? 'selected' : ''}>${esc(labels.secondaryGroup)}</option>
          </select>
        </label>
      </div>
      <div class="input-row stack-mobile">
        <label class="field">
          <span class="field-label">Status</span>
          <select class="select" id="tr-status">
            ${statuses.map((s) => `<option value="${esc(s)}" ${s === (existing?.status || statuses[0]) ? 'selected' : ''}>${esc(s)}</option>`).join('')}
          </select>
        </label>
        <label class="field">
          <span class="field-label">Progress (%)</span>
          <input type="number" class="input" id="tr-prog" min="0" max="100" value="${Number(existing?.progress ?? 0)}">
        </label>
      </div>
      <label class="field">
        <span class="field-label">Notes</span>
        <textarea class="textarea" id="tr-notes" placeholder="Key weak spots, resources, or next milestone">${esc(existing?.notes || '')}</textarea>
      </label>
      ${existing && profile.modules.recall ? `
        <button type="button" class="btn btn-sm btn-soft" id="tr-to-recall">${icon('brain', 'icon-sm')} Send to ${esc(labels.recall)} Queue</button>
      ` : ''}
    `,
    `${existing ? `<button type="button" class="btn btn-danger" id="tr-del">Delete</button>` : ''}
     <button type="button" class="btn btn-secondary" id="tr-cancel">Cancel</button>
     <button type="button" class="btn btn-primary" id="tr-save">Save</button>`,
    (body, footer) => {
      footer.querySelector('#tr-cancel').addEventListener('click', closeSheet);
      footer.querySelector('#tr-del')?.addEventListener('click', () => {
        profile.trackerItems = profile.trackerItems.filter((i) => i.id !== existing.id);
        store.save();
        closeSheet();
        toast('Item removed');
      });
      body.querySelector('#tr-to-recall')?.addEventListener('click', () => {
        profile.recallCards.push({
          id: uid('rc'),
          prompt: `Quick recall: ${existing.title}`,
          answer: existing.notes || 'Review key concepts, formulas, or execution cues.',
          categoryId: existing.categoryId,
          nextDue: addDays(todayKey(), profile.rules?.recallIntervals?.[0] || 1),
          stage: 0,
          reviews: 0,
          lastResult: null,
        });
        store.save();
        toast(`Added to ${labels.recall} queue`, 'good');
      });
      footer.querySelector('#tr-save').addEventListener('click', () => {
        const title = body.querySelector('#tr-title').value.trim();
        if (!title) return toast('Enter a title', 'warn');
        const status = body.querySelector('#tr-status').value;
        let prog = Math.max(0, Math.min(100, Number(body.querySelector('#tr-prog').value) || 0));
        if (status === statuses[3]) prog = 100;
        const payload = {
          title,
          categoryId: body.querySelector('#tr-cat').value,
          tier: body.querySelector('#tr-tier').value,
          status,
          progress: prog,
          notes: body.querySelector('#tr-notes').value.trim(),
          updatedAt: todayKey(),
        };
        if (existing) Object.assign(existing, payload);
        else profile.trackerItems.unshift({ id: uid('tr'), practiceMin: 0, ...payload });
        store.save();
        closeSheet();
        toast('Saved', 'good');
      });
    }
  );
}

function openAddLogSheet() {
  const profile = store.getActiveProfile();
  const labels = profile.labels;
  const cats = profile.categories || [];
  const tags = profile.mistakeTags || ['Concept Gap', 'Time Pressure', 'Focus'];
  openSheet(
    `Add ${labels.logTitle}`,
    `
      <label class="field">
        <span class="field-label">Title</span>
        <input type="text" class="input" id="lg-title" placeholder="e.g. Mock Test #2 or Practice Run">
      </label>
      <div class="input-row stack-mobile">
        <label class="field">
          <span class="field-label">Date</span>
          <input type="date" class="input" id="lg-date" value="${todayKey()}">
        </label>
        <label class="field">
          <span class="field-label">Category</span>
          <select class="select" id="lg-cat">
            <option value="">General</option>
            ${cats.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}
          </select>
        </label>
      </div>
      <div class="input-row">
        <label class="field"><span class="field-label">Score</span><input type="number" class="input" id="lg-score" min="0" placeholder="0"></label>
        <label class="field"><span class="field-label">Out of</span><input type="number" class="input" id="lg-total" min="0" placeholder="100"></label>
      </div>
      <div class="input-row stack-mobile">
        <label class="field"><span class="field-label">Accuracy %</span><input type="number" class="input" id="lg-acc" min="0" max="100" placeholder="80"></label>
        <label class="field">
          <span class="field-label">${esc(labels.mistakeTitle)} Tag</span>
          <select class="select" id="lg-tag">
            <option value="">None</option>
            ${tags.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join('')}
          </select>
        </label>
      </div>
      <label class="field">
        <span class="field-label">Reflection / Fix for Next Time</span>
        <textarea class="textarea" id="lg-note" placeholder="What specific change will prevent repeating this?"></textarea>
      </label>
    `,
    `<button type="button" class="btn btn-secondary" id="lg-cancel">Cancel</button>
     <button type="button" class="btn btn-primary" id="lg-save">Save Entry</button>`,
    (body, footer) => {
      footer.querySelector('#lg-cancel').addEventListener('click', closeSheet);
      footer.querySelector('#lg-save').addEventListener('click', () => {
        const title = body.querySelector('#lg-title').value.trim();
        if (!title) return toast('Enter a title', 'warn');
        profile.logs.push({
          id: uid('lg'),
          type: 'test',
          title,
          date: body.querySelector('#lg-date').value || todayKey(),
          categoryId: body.querySelector('#lg-cat').value || null,
          score: Number(body.querySelector('#lg-score').value) || 0,
          total: Number(body.querySelector('#lg-total').value) || 0,
          accuracy: Number(body.querySelector('#lg-acc').value) || 0,
          errorTag: body.querySelector('#lg-tag').value || '',
          note: body.querySelector('#lg-note').value.trim(),
        });
        store.save();
        closeSheet();
        toast('Log saved', 'good');
      });
    }
  );
}

function openAddPaperSheet() {
  const profile = store.getActiveProfile();
  const cats = profile.categories || [];
  openSheet(
    'Add Sample Paper',
    `
      <label class="field"><span class="field-label">Paper Title</span><input type="text" class="input" id="sp-title" placeholder="e.g. CBSE Sample Paper #2"></label>
      <div class="input-row stack-mobile">
        <label class="field"><span class="field-label">Subject</span><select class="select" id="sp-subj">${cats.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label>
        <label class="field"><span class="field-label">Status</span><select class="select" id="sp-status"><option>Planned</option><option>Attempted</option><option>Checked</option></select></label>
      </div>
      <div class="input-row">
        <label class="field"><span class="field-label">Score</span><input type="number" class="input" id="sp-score" min="0" value="0"></label>
        <label class="field"><span class="field-label">Total</span><input type="number" class="input" id="sp-total" min="1" value="80"></label>
      </div>
      <label class="field"><span class="field-label">Notes</span><input type="text" class="input" id="sp-notes" placeholder="Handwriting, diagrams, step marking"></label>
    `,
    `<button type="button" class="btn btn-secondary" id="sp-cancel">Cancel</button>
     <button type="button" class="btn btn-primary" id="sp-save">Save Paper</button>`,
    (body, footer) => {
      footer.querySelector('#sp-cancel').addEventListener('click', closeSheet);
      footer.querySelector('#sp-save').addEventListener('click', () => {
        const title = body.querySelector('#sp-title').value.trim();
        if (!title) return toast('Enter a title', 'warn');
        profile.samplePapers.push({
          id: uid('sp'),
          title,
          subjectId: body.querySelector('#sp-subj').value,
          status: body.querySelector('#sp-status').value,
          score: Number(body.querySelector('#sp-score').value) || 0,
          total: Number(body.querySelector('#sp-total').value) || 80,
          date: todayKey(),
          notes: body.querySelector('#sp-notes').value.trim(),
        });
        store.save();
        closeSheet();
        toast('Sample paper added', 'good');
      });
    }
  );
}

function openAddRecallSheet() {
  const profile = store.getActiveProfile();
  const cats = profile.categories || [];
  openSheet(
    `Add ${profile.labels.recall} Card`,
    `
      <label class="field"><span class="field-label">Prompt / Question / Cue</span><textarea class="textarea" id="rc-prompt" placeholder="What do you want to recall cleanly?"></textarea></label>
      <label class="field"><span class="field-label">Answer / Takeaway</span><textarea class="textarea" id="rc-answer" placeholder="Short, punchy answer or action step"></textarea></label>
      <div class="input-row stack-mobile">
        <label class="field"><span class="field-label">Category</span><select class="select" id="rc-cat">${cats.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label>
        <label class="field"><span class="field-label">First Review</span><select class="select" id="rc-when"><option value="0">Due Today</option><option value="1">Tomorrow (+1d)</option></select></label>
      </div>
    `,
    `<button type="button" class="btn btn-secondary" id="rc-cancel">Cancel</button>
     <button type="button" class="btn btn-primary" id="rc-save">Add Card</button>`,
    (body, footer) => {
      footer.querySelector('#rc-cancel').addEventListener('click', closeSheet);
      footer.querySelector('#rc-save').addEventListener('click', () => {
        const prompt = body.querySelector('#rc-prompt').value.trim();
        if (!prompt) return toast('Enter a prompt', 'warn');
        const offset = Number(body.querySelector('#rc-when').value) || 0;
        profile.recallCards.push({
          id: uid('rc'),
          prompt,
          answer: body.querySelector('#rc-answer').value.trim(),
          categoryId: body.querySelector('#rc-cat').value || null,
          nextDue: addDays(todayKey(), offset),
          stage: 0,
          reviews: 0,
          lastResult: null,
        });
        store.save();
        closeSheet();
        toast('Recall card added', 'good');
      });
    }
  );
}

function openStartTimerSheet({ targetType = 'block', targetId = null, label = 'Focus Session', suggestedMin = null, mode = 'pomodoro' } = {}) {
  const profile = store.getActiveProfile();
  const defaultMin = suggestedMin || Number(profile.rules?.defaultPomodoroWork || 25);
  openSheet(
    mode === 'cap' ? `Cap Timer · ${label}` : `Start Timer · ${label}`,
    `
      <div class="pill-toggle-group" id="tm-mode-group">
        <button type="button" class="pill-toggle ${mode === 'pomodoro' ? 'active' : ''}" data-tm-mode="pomodoro">Pomodoro</button>
        <button type="button" class="pill-toggle ${mode === 'stopwatch' ? 'active' : ''}" data-tm-mode="stopwatch">Stopwatch</button>
        <button type="button" class="pill-toggle ${mode === 'cap' ? 'active' : ''}" data-tm-mode="cap">Cap Countdown</button>
      </div>
      <div class="field" id="tm-dur-wrap" style="${mode === 'stopwatch' ? 'display:none;' : ''}">
        <span class="field-label">Duration (minutes)</span>
        <div class="pill-toggle-group" style="margin-bottom:6px;">
          ${[15, 25, 45, 50, 60].map((m) => `<button type="button" class="btn btn-xs btn-secondary" data-preset-min="${m}">${m}m</button>`).join('')}
        </div>
        <input type="number" class="input" id="tm-mins" min="1" max="240" value="${defaultMin}">
      </div>
    `,
    `<button type="button" class="btn btn-secondary" id="tm-cancel">Cancel</button>
     <button type="button" class="btn btn-primary" id="tm-start">${icon('play', 'icon-sm')} Start</button>`,
    (body, footer) => {
      let chosen = mode;
      body.querySelectorAll('[data-tm-mode]').forEach((b) => {
        b.addEventListener('click', () => {
          chosen = b.dataset.tmMode;
          body.querySelectorAll('[data-tm-mode]').forEach((x) => x.classList.toggle('active', x === b));
          body.querySelector('#tm-dur-wrap').style.display = chosen === 'stopwatch' ? 'none' : '';
        });
      });
      body.querySelectorAll('[data-preset-min]').forEach((b) => {
        b.addEventListener('click', () => { body.querySelector('#tm-mins').value = b.dataset.presetMin; });
      });
      footer.querySelector('#tm-cancel').addEventListener('click', closeSheet);
      footer.querySelector('#tm-start').addEventListener('click', () => {
        const mins = Math.max(1, Number(body.querySelector('#tm-mins').value) || defaultMin);
        timerEngine.start({
          mode: chosen,
          targetType,
          targetId,
          label,
          durationSec: mins * 60,
          breakSec: Number(profile.rules?.defaultPomodoroBreak || 5) * 60,
        });
        closeSheet();
        renderShell();
        toast(`Timer running: ${label}`);
      });
    }
  );
}

function openActiveTimerSheet() {
  const t = timerEngine.state;
  if (!t) return;
  openSheet(
    t.mode === 'cap' ? 'Cap Countdown' : t.mode === 'stopwatch' ? 'Stopwatch' : 'Focus Timer',
    `
      <div class="timer-display-ring">
        <span class="chip chip-accent">${esc(t.label)}</span>
        <div class="timer-clock-big" id="sheet-live-clock">${formatClock(timerEngine.getDisplaySeconds())}</div>
        <span class="xs muted">${t.running ? 'Session in progress · saved even if you reload' : t.completedFired ? 'Complete!' : 'Paused'}</span>
      </div>
      <div class="row-wrap" style="justify-content:center;">
        <button type="button" class="btn btn-primary" id="st-pause">${icon(t.running ? 'pause' : 'play', 'icon-sm')} ${t.running ? 'Pause' : 'Resume'}</button>
        <button type="button" class="btn btn-secondary" id="st-log">${icon('check', 'icon-sm')} Stop & Log</button>
        <button type="button" class="btn btn-danger" id="st-discard">Discard</button>
      </div>
    `,
    '',
    (body) => {
      body.querySelector('#st-pause').addEventListener('click', () => {
        timerEngine.togglePause();
        openActiveTimerSheet();
      });
      body.querySelector('#st-log').addEventListener('click', () => {
        const mins = timerEngine.stopAndLog(true);
        closeSheet();
        toast(mins > 0 ? `Logged ${mins}m to ${t.label}` : 'Timer stopped', 'good');
      });
      body.querySelector('#st-discard').addEventListener('click', () => {
        timerEngine.discard();
        closeSheet();
        toast('Timer discarded');
      });
    }
  );
}

function openBlockEditorSheet(blockId = null) {
  const profile = store.getActiveProfile();
  const existing = blockId ? profile.blocks.find((b) => b.id === blockId) : null;
  openSheet(
    existing ? 'Edit Daily Block' : 'Add Daily Block',
    `
      <label class="field"><span class="field-label">Block Name</span><input type="text" class="input" id="bl-name" value="${esc(existing?.name || '')}" placeholder="e.g. Deep Work, Homework Time"></label>
      <div class="input-row">
        <label class="field"><span class="field-label">Target Minutes</span><input type="number" class="input" id="bl-min" min="10" max="480" value="${Number(existing?.targetMin || 60)}"></label>
        <label class="field"><span class="field-label">Start Time (optional)</span><input type="time" class="input" id="bl-time" value="${esc(existing?.startTime || '')}"></label>
      </div>
      <div class="setting-row" style="border:none;padding:2px 0;">
        <span class="small bold">Keep active on Low-energy (MVD) days</span>
        <label class="switch"><input type="checkbox" id="bl-mvd" ${existing?.mvdEssential ? 'checked' : ''}><span class="switch-track"></span></label>
      </div>
      ${colorAndIconPickerHtml(existing?.color || '#0f6a56', existing?.icon || 'layers')}
    `,
    `<button type="button" class="btn btn-secondary" id="bl-cancel">Cancel</button>
     <button type="button" class="btn btn-primary" id="bl-save">Save Block</button>`,
    (body, footer) => {
      footer.querySelector('#bl-cancel').addEventListener('click', closeSheet);
      footer.querySelector('#bl-save').addEventListener('click', () => {
        const name = body.querySelector('#bl-name').value.trim();
        if (!name) return toast('Enter a block name', 'warn');
        const payload = {
          name,
          targetMin: Math.max(10, Number(body.querySelector('#bl-min').value) || 60),
          startTime: body.querySelector('#bl-time').value || '',
          mvdEssential: body.querySelector('#bl-mvd').checked,
          color: body.querySelector('#pick-color-val').value,
          icon: body.querySelector('#pick-icon-val').value,
        };
        if (existing) Object.assign(existing, payload);
        else profile.blocks.push({ id: uid('blk'), ...payload });
        store.save();
        closeSheet();
        toast('Block saved', 'good');
      });
    }
  );
}

function openCategoryEditorSheet(catId = null) {
  const profile = store.getActiveProfile();
  const existing = catId ? profile.categories.find((c) => c.id === catId) : null;
  openSheet(
    existing ? 'Edit Category' : 'Add Category / Subject / Skill',
    `
      <label class="field"><span class="field-label">Name</span><input type="text" class="input" id="ct-name" value="${esc(existing?.name || '')}" placeholder="e.g. Physics, Coding, Guitar"></label>
      ${colorAndIconPickerHtml(existing?.color || '#147a87', existing?.icon || 'target')}
    `,
    `<button type="button" class="btn btn-secondary" id="ct-cancel">Cancel</button>
     <button type="button" class="btn btn-primary" id="ct-save">Save</button>`,
    (body, footer) => {
      footer.querySelector('#ct-cancel').addEventListener('click', closeSheet);
      footer.querySelector('#ct-save').addEventListener('click', () => {
        const name = body.querySelector('#ct-name').value.trim();
        if (!name) return toast('Enter a name', 'warn');
        const payload = {
          name,
          color: body.querySelector('#pick-color-val').value,
          icon: body.querySelector('#pick-icon-val').value,
        };
        if (existing) Object.assign(existing, payload);
        else profile.categories.push({ id: uid('cat'), group: 'Custom', ...payload });
        store.save();
        closeSheet();
        toast('Category saved', 'good');
      });
    }
  );
}

function openHabitEditorSheet(habitId = null) {
  const profile = store.getActiveProfile();
  const existing = habitId ? profile.habits.find((h) => h.id === habitId) : null;
  openSheet(
    existing ? 'Edit Habit' : 'Add Habit / Non-Negotiable',
    `
      <label class="field"><span class="field-label">Habit Name</span><input type="text" class="input" id="hb-name" value="${esc(existing?.name || '')}" placeholder="e.g. Gym (4–6 PM), Read 20 pages"></label>
      <label class="field"><span class="field-label">Reminder Slot (optional)</span><input type="time" class="input" id="hb-slot" value="${esc(existing?.slot || '')}"></label>
      <div class="setting-row" style="border:none;padding:2px 0;">
        <span class="small bold">Essential for Minimum Viable Day (MVD)</span>
        <label class="switch"><input type="checkbox" id="hb-mvd" ${existing?.mvdEssential ? 'checked' : ''}><span class="switch-track"></span></label>
      </div>
      ${colorAndIconPickerHtml(existing?.color || '#5f7430', existing?.icon || 'dumbbell')}
    `,
    `<button type="button" class="btn btn-secondary" id="hb-cancel">Cancel</button>
     <button type="button" class="btn btn-primary" id="hb-save">Save Habit</button>`,
    (body, footer) => {
      footer.querySelector('#hb-cancel').addEventListener('click', closeSheet);
      footer.querySelector('#hb-save').addEventListener('click', () => {
        const name = body.querySelector('#hb-name').value.trim();
        if (!name) return toast('Enter a habit name', 'warn');
        const payload = {
          name,
          slot: body.querySelector('#hb-slot').value || '',
          mvdEssential: body.querySelector('#hb-mvd').checked,
          color: body.querySelector('#pick-color-val').value,
          icon: body.querySelector('#pick-icon-val').value,
        };
        if (existing) Object.assign(existing, payload);
        else profile.habits.push({ id: uid('hab'), ...payload });
        store.save();
        closeSheet();
        toast('Habit saved', 'good');
      });
    }
  );
}

function openBudgetEditorSheet(budgetId = null) {
  const profile = store.getActiveProfile();
  const existing = budgetId ? profile.budget.find((b) => b.id === budgetId) : null;
  openSheet(
    existing ? 'Edit Time-Budget Slot' : 'Add 24-Hr Time-Budget Slot',
    `
      <label class="field"><span class="field-label">Activity Name</span><input type="text" class="input" id="bg-name" value="${esc(existing?.name || '')}" placeholder="e.g. Sleep, Gym, Podcasts, Gaming, Family Time"></label>
      <div class="input-row">
        <label class="field"><span class="field-label">Weekday Hours</span><input type="number" class="input" id="bg-wk" step="0.5" min="0" max="24" value="${existing?.weekdayHours ?? 1}"></label>
        <label class="field"><span class="field-label">Weekend Hours</span><input type="number" class="input" id="bg-we" step="0.5" min="0" max="24" value="${existing?.weekendHours ?? 1.5}"></label>
      </div>
      <div class="setting-row" style="border:none;padding:2px 0;">
        <div class="stack-sm" style="gap:1px;">
          <span class="small bold">Show Countdown Cap Timer on Today</span>
          <span class="xs muted">Great for Tech/AI, Podcasts, Gaming, or Screen Time.</span>
        </div>
        <label class="switch"><input type="checkbox" id="bg-cap" ${existing?.isCapped ? 'checked' : ''}><span class="switch-track"></span></label>
      </div>
      ${colorAndIconPickerHtml(existing?.color || '#3e5466', existing?.icon || 'clock')}
    `,
    `<button type="button" class="btn btn-secondary" id="bg-cancel">Cancel</button>
     <button type="button" class="btn btn-primary" id="bg-save">Save Slot</button>`,
    (body, footer) => {
      footer.querySelector('#bg-cancel').addEventListener('click', closeSheet);
      footer.querySelector('#bg-save').addEventListener('click', () => {
        const name = body.querySelector('#bg-name').value.trim();
        if (!name) return toast('Enter an activity name', 'warn');
        const payload = {
          name,
          weekdayHours: Math.max(0, Number(body.querySelector('#bg-wk').value) || 0),
          weekendHours: Math.max(0, Number(body.querySelector('#bg-we').value) || 0),
          isCapped: body.querySelector('#bg-cap').checked,
          color: body.querySelector('#pick-color-val').value,
          icon: body.querySelector('#pick-icon-val').value,
        };
        if (existing) Object.assign(existing, payload);
        else profile.budget.push({ id: uid('bud'), ...payload });
        store.save();
        closeSheet();
        toast('Time slot saved', 'good');
      });
    }
  );
}

function openCountdownEditorSheet(countdownId = null) {
  const profile = store.getActiveProfile();
  const existing = countdownId ? (profile.examCountdowns || []).find((c) => c.id === countdownId) : null;
  openSheet(
    existing ? 'Edit Countdown' : 'Add Countdown Date',
    `
      <label class="field"><span class="field-label">Title</span><input type="text" class="input" id="cd-title" value="${esc(existing?.title || '')}" placeholder="e.g. Board Exams, Half Marathon, Launch"></label>
      <label class="field"><span class="field-label">Target Date</span><input type="date" class="input" id="cd-date" value="${esc(existing?.date || addDays(todayKey(), 30))}"></label>
      <div class="field">
        <span class="field-label">Color</span>
        <div class="swatch-row" data-picker="color">
          ${COLOR_PALETTE.map((c) => `
            <button type="button" class="swatch ${c.hex === (existing?.color || '#2856a3') ? 'selected' : ''}" data-pick-color="${c.hex}" style="background:${c.hex};" aria-label="${c.label}">
              ${c.hex === (existing?.color || '#2856a3') ? icon('check', 'icon-sm') : ''}
            </button>
          `).join('')}
        </div>
        <input type="hidden" id="pick-color-val" value="${esc(existing?.color || '#2856a3')}">
      </div>
    `,
    `<button type="button" class="btn btn-secondary" id="cd-cancel">Cancel</button>
     <button type="button" class="btn btn-primary" id="cd-save">Save</button>`,
    (body, footer) => {
      footer.querySelector('#cd-cancel').addEventListener('click', closeSheet);
      footer.querySelector('#cd-save').addEventListener('click', () => {
        const title = body.querySelector('#cd-title').value.trim();
        const date = body.querySelector('#cd-date').value;
        if (!title || !date) return toast('Enter title and date', 'warn');
        const payload = { title, date, color: body.querySelector('#pick-color-val').value };
        if (existing) Object.assign(existing, payload);
        else {
          if (!Array.isArray(profile.examCountdowns)) profile.examCountdowns = [];
          profile.examCountdowns.push({ id: uid('ex'), ...payload });
        }
        store.save();
        closeSheet();
        toast('Countdown saved', 'good');
      });
    }
  );
}

function openPhaseEditorSheet(phaseId) {
  const profile = store.getActiveProfile();
  const ph = (profile.roadmap || []).find((p) => p.id === phaseId);
  if (!ph) return;
  openSheet(
    'Update Roadmap Phase',
    `
      <label class="field"><span class="field-label">Title</span><input type="text" class="input" id="ph-title" value="${esc(ph.title)}"></label>
      <label class="field"><span class="field-label">Window</span><input type="text" class="input" id="ph-win" value="${esc(ph.window)}"></label>
      <label class="field"><span class="field-label">Goal</span><textarea class="textarea" id="ph-goal">${esc(ph.goal)}</textarea></label>
      <div class="input-row">
        <label class="field"><span class="field-label">Status</span><select class="select" id="ph-st"><option value="upcoming" ${ph.status === 'upcoming' ? 'selected' : ''}>upcoming</option><option value="active" ${ph.status === 'active' ? 'selected' : ''}>active</option><option value="done" ${ph.status === 'done' ? 'selected' : ''}>done</option></select></label>
        <label class="field"><span class="field-label">Progress %</span><input type="number" class="input" id="ph-prog" min="0" max="100" value="${Number(ph.progress || 0)}"></label>
      </div>
    `,
    `<button type="button" class="btn btn-secondary" id="ph-cancel">Cancel</button>
     <button type="button" class="btn btn-primary" id="ph-save">Update</button>`,
    (body, footer) => {
      footer.querySelector('#ph-cancel').addEventListener('click', closeSheet);
      footer.querySelector('#ph-save').addEventListener('click', () => {
        ph.title = body.querySelector('#ph-title').value.trim() || ph.title;
        ph.window = body.querySelector('#ph-win').value.trim();
        ph.goal = body.querySelector('#ph-goal').value.trim();
        ph.status = body.querySelector('#ph-st').value;
        ph.progress = Math.max(0, Math.min(100, Number(body.querySelector('#ph-prog').value) || 0));
        store.save();
        closeSheet();
        toast('Phase updated', 'good');
      });
    }
  );
}

function openImportSheet() {
  openSheet(
    'Import JSON Backup',
    `
      <p class="small muted" style="margin:0;">Restore a full backup or import a single profile file exported from Productive Registry.</p>
      <div class="pill-toggle-group">
        <button type="button" class="pill-toggle ${ui.importMode === 'replace' ? 'active' : ''}" data-im-mode="replace">Replace All Data</button>
        <button type="button" class="pill-toggle ${ui.importMode === 'merge' ? 'active' : ''}" data-im-mode="merge">Merge Profiles</button>
      </div>
      <button type="button" class="btn btn-primary" id="im-pick-file">${icon('upload', 'icon-sm')} Choose JSON File</button>
    `,
    '',
    (body) => {
      body.querySelectorAll('[data-im-mode]').forEach((b) => {
        b.addEventListener('click', () => {
          ui.importMode = b.dataset.imMode;
          body.querySelectorAll('[data-im-mode]').forEach((x) => x.classList.toggle('active', x === b));
        });
      });
      body.querySelector('#im-pick-file').addEventListener('click', () => importInputEl.click());
    }
  );
}

importInputEl.addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    if (!(await ensureSignedIn())) {
      importInputEl.value = '';
      return;
    }
    try {
      const res = await store.importJSON(String(reader.result || ''), ui.importMode);
      importInputEl.value = '';
      if (res.ok) {
        closeSheet();
        ui.tab = 'today';
        toast(`Imported & synced ${res.count} profile${res.count === 1 ? '' : 's'}`, 'good');
      } else {
        toast(res.error || 'Import failed', 'warn');
      }
    } catch (err) {
      importInputEl.value = '';
      toast(err?.message || 'Import failed', 'warn');
    }
  };
  reader.readAsText(file);
});

function downloadJSON(content, filename) {
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// =============================
// Global Delegated Event Handler
// =============================
document.addEventListener('click', async (e) => {
  // Swatch & Icon picker inside open drawers
  const swatchBtn = e.target.closest('[data-pick-color]');
  if (swatchBtn) {
    const group = swatchBtn.closest('[data-picker="color"]');
    group.querySelectorAll('.swatch').forEach((s) => { s.classList.remove('selected'); s.innerHTML = ''; });
    swatchBtn.classList.add('selected');
    swatchBtn.innerHTML = icon('check', 'icon-sm');
    const hidden = group.parentElement.querySelector('#pick-color-val');
    if (hidden) hidden.value = swatchBtn.dataset.pickColor;
    return;
  }
  const iconBtn = e.target.closest('[data-pick-icon]');
  if (iconBtn) {
    const group = iconBtn.closest('[data-picker="icon"]');
    group.querySelectorAll('.icon-pick-btn').forEach((b) => b.classList.remove('selected'));
    iconBtn.classList.add('selected');
    const hidden = group.parentElement.querySelector('#pick-icon-val');
    if (hidden) hidden.value = iconBtn.dataset.pickIcon;
    return;
  }

  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  const profile = store.getActiveProfile();

  switch (action) {
    // Auth & Legacy Import
    case 'sign-in-google': {
      const ok = await ensureSignedIn();
      if (ok) toast('Signed in with Google', 'good');
      break;
    }
    case 'sign-out-google': {
      if (window.confirm('Sign out of Google on this device? Your synced data stays safely in your account.')) {
        await signOutUser();
        ui.tab = 'today';
        toast('Signed out');
      }
      break;
    }
    case 'import-legacy-local': {
      if (!(await ensureSignedIn())) break;
      try {
        const res = await store.importLegacyLocalProfiles();
        if (res.ok) {
          ui.tab = 'today';
          window.scrollTo(0, 0);
          toast(`Imported ${res.count} profile${res.count === 1 ? '' : 's'} to your account`, 'good');
        } else {
          toast(res.error || 'No local profiles found', 'warn');
        }
      } catch (err) {
        toast(err?.message || 'Import failed', 'warn');
      }
      break;
    }

    // Onboarding
    case 'pick-preset':
      ui.onboardPreset = el.dataset.preset;
      renderShell();
      break;
    case 'finish-onboarding': {
      const inp = document.getElementById('onboard-profile-name');
      ui.onboardName = inp ? inp.value.trim() : '';
      if (!(await ensureSignedIn())) break;
      try {
        await store.createAndActivateProfile(ui.onboardPreset, ui.onboardName);
        ui.tab = 'today';
        window.scrollTo(0, 0);
        toast('Welcome to Productive Registry', 'good');
      } catch (err) {
        toast(err?.message || 'Could not create profile', 'warn');
      }
      break;
    }

    // Navigation & Theme
    case 'goto-tab':
      ui.tab = el.dataset.tab;
      ui.recallFlipped = false;
      renderShell();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      break;
    case 'set-theme':
      store.setTheme(el.dataset.theme);
      break;
    case 'cycle-theme': {
      const order = ['light', 'dark', 'focus'];
      const next = order[(order.indexOf(store.data.theme) + 1) % order.length];
      store.setTheme(next);
      toast(`Theme: ${next[0].toUpperCase() + next.slice(1)}`);
      break;
    }

    // Quick Log & Profiles
    case 'open-quick-log':
      openQuickLogSheet();
      break;
    case 'open-profile-switcher':
      openProfileSwitcherSheet();
      break;
    case 'open-new-profile':
      openNewProfileSheet();
      break;
    case 'switch-profile':
      store.switchProfile(el.dataset.profileId);
      ui.tab = 'today';
      window.scrollTo(0, 0);
      toast('Profile switched');
      break;
    case 'rename-profile': {
      const target = store.data.profiles.find((p) => p.id === el.dataset.profileId);
      if (!target) break;
      const next = window.prompt('Rename profile:', target.name);
      if (next && next.trim()) {
        target.name = next.trim();
        store.save(true, target);
        toast('Profile renamed');
      }
      break;
    }
    case 'delete-profile': {
      const target = store.data.profiles.find((p) => p.id === el.dataset.profileId);
      if (!target) break;
      if (window.confirm(`Delete profile "${target.name}" from your account?`)) {
        try {
          await store.deleteProfile(target.id);
          toast('Profile deleted');
        } catch (err) {
          toast(err?.message || 'Delete failed', 'warn');
        }
      }
      break;
    }

    // Energy & MVD
    case 'set-energy': {
      const day = store.ensureDailyLog(profile, todayKey());
      day.energy = el.dataset.energy;
      day.mvdActive = el.dataset.energy === 'low';
      store.save();
      if (day.mvdActive) toast('MVD mode active — streak protected at your floor');
      break;
    }
    case 'toggle-mvd-done': {
      const day = store.ensureDailyLog(profile, todayKey());
      day.mvdCompleted = !day.mvdCompleted;
      store.save();
      toast(day.mvdCompleted ? 'Streak protected for today' : 'MVD mark removed', day.mvdCompleted ? 'good' : 'default');
      break;
    }

    // Rollover
    case 'rollover-to-today': {
      const items = getRolloverCandidates(profile, todayKey());
      items.forEach((t) => { t.dueDate = todayKey(); t.deferredToReset = false; });
      store.save();
      toast(`Moved ${items.length} task${items.length === 1 ? '' : 's'} to Today`, 'good');
      break;
    }
    case 'rollover-to-reset': {
      const items = getRolloverCandidates(profile, todayKey());
      items.forEach((t) => { t.deferredToReset = true; });
      store.save();
      toast(`Parked ${items.length} task${items.length === 1 ? '' : 's'} for Weekly Reset`);
      break;
    }
    case 'pull-deferred': {
      const items = getDeferredTasks(profile);
      items.forEach((t) => { t.dueDate = todayKey(); t.deferredToReset = false; });
      store.save();
      ui.tab = 'today';
      toast(`Pulled ${items.length} item${items.length === 1 ? '' : 's'} to Today`, 'good');
      break;
    }

    // Tasks & Habits
    case 'open-add-task':
      openAddTaskSheet(el.dataset.blockId || null);
      break;
    case 'toggle-task': {
      const t = (profile.tasks || []).find((x) => x.id === el.dataset.taskId);
      if (!t) break;
      t.done = !t.done;
      t.doneDate = t.done ? todayKey() : null;
      store.save();
      break;
    }
    case 'delete-task':
      profile.tasks = profile.tasks.filter((x) => x.id !== el.dataset.taskId);
      store.save();
      break;
    case 'toggle-habit': {
      const day = store.ensureDailyLog(profile, todayKey());
      const id = el.dataset.habitId;
      day.habitDone[id] = !day.habitDone[id];
      store.save();
      break;
    }

    // Guardrail
    case 'open-guardrail-log':
      openGuardrailSheet(el.dataset.kind || 'consume');
      break;
    case 'toggle-takeaway': {
      const dk = el.dataset.date || todayKey();
      const day = store.ensureDailyLog(profile, dk);
      const entry = (day.guardrail.entries || []).find((x) => x.id === el.dataset.entryId);
      if (entry) {
        entry.takeawayDone = !entry.takeawayDone;
        store.save();
        toast(entry.takeawayDone ? 'Key takeaway action completed' : 'Takeaway unchecked', entry.takeawayDone ? 'good' : 'default');
      }
      break;
    }

    // Trackers & Filters
    case 'open-add-tracker':
      openTrackerEditorSheet(null);
      break;
    case 'edit-tracker':
      openTrackerEditorSheet(el.dataset.trackerId);
      break;
    case 'cycle-tracker-status': {
      const it = profile.trackerItems.find((x) => x.id === el.dataset.trackerId);
      if (!it) break;
      const statuses = profile.labels.trackerStatuses || ['Not Started', 'In Progress', 'Needs Practice', 'Done'];
      const nextIdx = (statuses.indexOf(it.status) + 1) % statuses.length;
      it.status = statuses[nextIdx];
      it.progress = [0, 45, 70, 100][nextIdx] ?? it.progress;
      it.updatedAt = todayKey();
      store.save();
      break;
    }
    case 'set-tracker-tier':
      ui.trackerTier = el.dataset.tier;
      renderShell();
      break;
    case 'set-tracker-cat':
      ui.trackerCat = el.dataset.cat;
      renderShell();
      break;
    case 'set-tracker-status':
      ui.trackerStatus = el.dataset.status;
      renderShell();
      break;
    case 'edit-phase':
      openPhaseEditorSheet(el.dataset.phaseId);
      break;
    case 'open-add-paper':
      openAddPaperSheet();
      break;
    case 'delete-paper':
      profile.samplePapers = profile.samplePapers.filter((p) => p.id !== el.dataset.paperId);
      store.save();
      break;

    // Logs & Test-Lock
    case 'open-add-log':
      openAddLogSheet();
      break;
    case 'delete-log':
      profile.logs = profile.logs.filter((l) => l.id !== el.dataset.logId);
      store.save();
      break;
    case 'roll-testlock':
      profile.rules.testLockNextDate = addDays(todayKey(), Number(profile.rules.testLockCycleDays || 14));
      store.save();
      toast('Test-Lock rolled forward');
      break;

    // Recall
    case 'open-add-recall':
      openAddRecallSheet();
      break;
    case 'flip-recall':
      ui.recallFlipped = true;
      renderShell();
      break;
    case 'rate-recall': {
      const card = profile.recallCards.find((c) => c.id === el.dataset.cardId);
      if (!card) break;
      const res = scheduleNextRecall(profile, card, el.dataset.quality, todayKey());
      ui.recallFlipped = false;
      store.save();
      toast(`Next review in +${res.days}d`);
      break;
    }
    case 'set-recall-filter':
      ui.recallFilter = el.dataset.filter;
      renderShell();
      break;
    case 'delete-recall':
      profile.recallCards = profile.recallCards.filter((c) => c.id !== el.dataset.cardId);
      store.save();
      break;

    // Insights & Drift Advisor actions
    case 'set-budget-view':
      ui.budgetViewDay = el.dataset.daytype;
      renderShell();
      break;
    case 'advisor-action': {
      const act = el.dataset.advisor;
      if (act === 'open-guardrail-produce') openGuardrailSheet('produce');
      else if (act === 'goto-recall') { ui.tab = 'recall'; renderShell(); }
      else if (act === 'goto-logs') { ui.tab = 'logs'; renderShell(); }
      else if (act === 'goto-customize-budget') {
        ui.tab = 'customize';
        renderShell();
        setTimeout(() => document.getElementById('section-budget-editor')?.scrollIntoView({ behavior: 'smooth' }), 80);
      } else if (act === 'start-quick-timer') {
        openStartTimerSheet({ targetType: 'free', label: 'Quick Focus' });
      } else {
        ui.tab = 'today';
        renderShell();
      }
      break;
    }

    // Timers
    case 'start-block-timer': {
      const blk = profile.blocks.find((b) => b.id === el.dataset.blockId);
      if (!blk) break;
      openStartTimerSheet({ targetType: 'block', targetId: blk.id, label: blk.name, suggestedMin: Math.min(blk.targetMin || 25, profile.rules.defaultPomodoroWork || 25) });
      break;
    }
    case 'start-tracker-timer': {
      const it = profile.trackerItems.find((i) => i.id === el.dataset.trackerId);
      if (!it) break;
      openStartTimerSheet({ targetType: 'tracker', targetId: it.id, label: it.title, suggestedMin: profile.rules.defaultPomodoroWork || 25 });
      break;
    }
    case 'start-cap-timer': {
      const bud = profile.budget.find((b) => b.id === el.dataset.budgetId);
      if (!bud) break;
      openStartTimerSheet({ targetType: 'budget', targetId: bud.id, label: bud.name, suggestedMin: Number(el.dataset.minutes) || 15, mode: 'cap' });
      break;
    }
    case 'open-timer-sheet':
      openActiveTimerSheet();
      break;
    case 'timer-toggle-pause':
      timerEngine.togglePause();
      break;
    case 'timer-finish-log': {
      const mins = timerEngine.stopAndLog(true);
      toast(mins > 0 ? `Session saved (+${mins}m)` : 'Timer stopped', 'good');
      break;
    }

    // Customize Editors
    case 'apply-preset': {
      const pid = el.dataset.preset;
      const meta = PRESET_LIST.find((p) => p.id === pid);
      if (!meta) break;
      if (window.confirm(`Switch layout, labels & rules to "${meta.name}"? Your existing tasks, logs, and history will be kept safely.`)) {
        applyPresetSafely(profile, pid);
        store.save();
        toast(`Applied ${meta.shortName} preset`, 'good');
      }
      break;
    }
    case 'open-edit-block':
      openBlockEditorSheet(el.dataset.blockId || null);
      break;
    case 'delete-block':
      profile.blocks = profile.blocks.filter((b) => b.id !== el.dataset.blockId);
      store.save();
      break;
    case 'open-edit-category':
      openCategoryEditorSheet(el.dataset.catId || null);
      break;
    case 'delete-category':
      profile.categories = profile.categories.filter((c) => c.id !== el.dataset.catId);
      store.save();
      break;
    case 'open-edit-habit':
      openHabitEditorSheet(el.dataset.habitId || null);
      break;
    case 'delete-habit':
      profile.habits = profile.habits.filter((h) => h.id !== el.dataset.habitId);
      store.save();
      break;
    case 'open-edit-budget':
      openBudgetEditorSheet(el.dataset.budgetId || null);
      break;
    case 'delete-budget':
      profile.budget = profile.budget.filter((b) => b.id !== el.dataset.budgetId);
      store.save();
      break;
    case 'open-edit-countdown':
      openCountdownEditorSheet(el.dataset.countdownId || null);
      break;
    case 'delete-countdown':
      profile.examCountdowns = (profile.examCountdowns || []).filter((c) => c.id !== el.dataset.countdownId);
      store.save();
      break;

    // Notifications
    case 'enable-notifications': {
      const res = await requestNotificationPermission();
      toast(res === 'granted' ? 'Local notifications enabled' : `Permission: ${res}`, res === 'granted' ? 'good' : 'warn');
      break;
    }
    case 'test-notification': {
      const ok = showLocalNotification('Productive Registry', 'Your local reminders are working cleanly — 100% offline.');
      toast(ok ? 'Test ping sent' : 'Notifications unavailable', ok ? 'good' : 'warn');
      break;
    }

    // OpenJarvis Local AI Coach
    case 'test-jarvis': {
      const endpoint = document.getElementById('jv-endpoint')?.value || getJarvisConfig().endpoint;
      const model = document.getElementById('jv-model')?.value ?? getJarvisConfig().model;
      const apiKey = document.getElementById('jv-token')?.value ?? getJarvisConfig().apiKey;
      saveJarvisConfig({ endpoint, model, apiKey });
      toast('Testing OpenJarvis…');
      const res = await testJarvisConnection({ endpoint, model, apiKey });
      if (res.ok) {
        toast(`Connected!${res.models.length ? ` (${res.models.length} model${res.models.length === 1 ? '' : 's'})` : ''}`, 'good');
      } else {
        toast(res.error || 'Connection failed', 'warn');
      }
      break;
    }
    case 'open-jarvis-coach':
      openJarvisCoachSheet();
      break;

    // Silent Service Worker Updates
    case 'apply-sw-update':
      pwaManager.applyUpdate();
      break;

    // Backup / Reset
    case 'export-json': {
      const scope = el.dataset.scope || 'all';
      const json = store.exportJSON(scope);
      const fname = scope === 'profile'
        ? `productive-registry-${profile.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${todayKey()}.json`
        : `productive-registry-backup-${todayKey()}.json`;
      downloadJSON(json, fname);
      toast('JSON backup downloaded', 'good');
      break;
    }
    case 'open-import':
      openImportSheet();
      break;
    case 'reset-today':
      if (window.confirm('Clear today’s logged minutes, habits, energy, and guardrail entries for this profile?')) {
        delete profile.dailyLogs[todayKey()];
        store.save();
        toast('Today’s log cleared');
      }
      break;
    case 'reset-all-data':
      if (window.confirm('Delete ALL profiles from your account? Consider exporting a JSON backup first.')) {
        try {
          await store.clearAllProfiles();
          ui.tab = 'today';
          toast('All profiles cleared');
        } catch (err) {
          toast(err?.message || 'Could not clear profiles', 'warn');
        }
      }
      break;
  }
});

document.addEventListener('change', (e) => {
  const el = e.target;
  const action = el.dataset?.action;
  if (!action) return;

  if (action === 'toggle-jarvis') {
    saveJarvisConfig({ enabled: el.checked });
    renderShell();
    toast(el.checked ? 'OpenJarvis Coach enabled' : 'OpenJarvis Coach hidden');
    return;
  }
  if (action === 'jarvis-field') {
    saveJarvisConfig({ [el.dataset.key]: el.value });
    return;
  }

  const profile = store.getActiveProfile();
  if (!profile) return;

  if (action === 'toggle-module') {
    profile.modules[el.dataset.module] = el.checked;
    store.save();
    toast(`${el.checked ? 'Enabled' : 'Hidden'} module`);
  } else if (action === 'toggle-feature') {
    profile.features[el.dataset.feature] = el.checked;
    store.save();
  } else if (action === 'update-label') {
    const val = el.value.trim();
    if (val) {
      profile.labels[el.dataset.key] = val;
      store.save();
    }
  } else if (action === 'update-rule') {
    const val = el.dataset.type === 'number' ? Number(el.value) : el.value;
    profile.rules[el.dataset.key] = val;
    store.save();
  } else if (action === 'update-recall-intervals') {
    const parsed = el.value
      .split(',')
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => Number.isFinite(n) && n >= 1 && n <= 365);
    if (parsed.length) {
      profile.rules.recallIntervals = [...new Set(parsed)].sort((a, b) => a - b);
      store.save();
      toast(`Recall intervals: +${profile.rules.recallIntervals.join(', +')}d`);
    }
  } else if (action === 'set-testlock-date') {
    profile.rules.testLockNextDate = el.value;
    store.save();
  } else if (action === 'toggle-notif-pref') {
    store.data.notifications[el.dataset.key] = el.checked;
    store.save();
  }
});

// Live timer tick updates ONLY the clock elements (no DOM thrash!)
timerEngine.onTick = () => {
  const str = formatClock(timerEngine.getDisplaySeconds());
  const pillClock = document.getElementById('pill-clock');
  if (pillClock) pillClock.textContent = str;
  const sheetClock = document.getElementById('sheet-live-clock');
  if (sheetClock) sheetClock.textContent = str;
};

timerEngine.onFinish = (t) => {
  const title = t.mode === 'cap' ? `Time Cap Reached: ${t.label}` : `Session Complete: ${t.label}`;
  toast(title, 'good');
  if (store.data.notifications.timeCaps || t.mode !== 'cap') {
    showLocalNotification(title, 'Tap Productive Registry to log your session or take a short break.', `timer_${t.id}`);
  }
  renderShell();
};

// Hash shortcut support
function handleHashShortcut() {
  const hash = (window.location.hash || '').replace('#', '');
  if (hash === 'quick-log' && store.data.onboarded) {
    setTimeout(() => openQuickLogSheet(), 80);
  } else if (['today', 'trackers', 'logs', 'recall', 'insights', 'customize'].includes(hash)) {
    ui.tab = hash;
  }
}

// Re-render on store or service worker state changes
store.subscribe(() => renderShell());
pwaManager.onChange = () => renderShell();

// Boot!
pwaManager.init();
handleHashShortcut();
window.addEventListener('hashchange', () => {
  handleHashShortcut();
  renderShell();
});
timerEngine.resumeIfActive();
renderShell();
store.initAuthSync();

// Minute-interval local notification scheduler
setInterval(checkScheduledReminders, 30000);
checkScheduledReminders();
