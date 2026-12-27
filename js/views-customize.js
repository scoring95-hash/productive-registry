// Customize Tab: Extreme modularity, preset switcher, multi-profile manager,
// custom labels, blocks/categories/habits/24h budget editors, notifications & JSON backup.

import {
  icon, esc, MODULE_META, DAY_NAMES_FULL, formatHours, hexWithAlpha,
} from './constants.js';
import { PRESET_LIST } from './presets.js';
import { computeBudgetTotals } from './engine.js';
import { notificationsSupported, getPermissionState } from './notifications.js';
import { getJarvisConfig } from './jarvis.js';

export function renderCustomizeView(profile, store) {
  const activeTheme = store.data.theme;
  const mods = profile.modules;
  const labels = profile.labels;
  const rules = profile.rules;
  const budWk = computeBudgetTotals(profile, 'weekday');
  const budWe = computeBudgetTotals(profile, 'weekend');
  const perm = getPermissionState();
  const user = store.user;
  const legacyCount = user ? store.getLegacyLocalProfiles().length : 0;
  const syncLabel =
    store.syncState === 'syncing' ? 'Syncing…'
    : store.syncState === 'loading' ? 'Loading…'
    : store.syncState === 'error' ? 'Sync issue'
    : store.syncState === 'synced' ? 'Synced across devices'
    : 'Not signed in';
  const syncChipCls =
    store.syncState === 'synced' ? 'chip-good'
    : store.syncState === 'error' ? 'chip-danger'
    : 'chip-info';

  return `
    <div class="stack view-enter" style="gap:16px;">

      <!-- 0. Account & Cross-Device Sync -->
      <section class="card stack">
        <div class="row-between" style="flex-wrap:wrap;gap:10px;">
          <div class="card-title-group">
            <h2 class="card-title">${icon('user', 'icon-sm')} Account &amp; Sync</h2>
            <p class="card-subtitle">
              ${user
                ? `${esc(user.displayName || 'Google Account')} · ${esc(user.email || '')}`
                : 'Sign in with Google to keep your profiles and routines synced across phone and laptop.'}
            </p>
          </div>
          <div class="row-wrap">
            ${user ? `
              <span class="chip ${syncChipCls}">${icon(store.syncState === 'synced' ? 'check' : 'info', 'icon-sm')} ${syncLabel}</span>
              <button type="button" class="btn btn-sm btn-secondary" data-action="sign-out-google">Sign out</button>
            ` : `
              <button type="button" class="btn btn-sm btn-primary" data-action="sign-in-google">Sign in with Google</button>
            `}
          </div>
        </div>
        ${legacyCount > 0 ? `
          <div class="advisor-item tone-good">
            <span class="small bold">${legacyCount} previous local profile${legacyCount === 1 ? '' : 's'} found in this browser.</span>
            <button type="button" class="btn btn-sm btn-primary" data-action="import-legacy-local">Import to Account</button>
          </div>
        ` : ''}
      </section>

      <!-- 1. Multi-Profile Manager -->
      <section class="card stack">
        <div class="card-head" style="margin-bottom:2px;">
          <div class="card-title-group">
            <h2 class="card-title">${icon('users', 'icon-sm')} Profiles (${store.data.profiles.length})</h2>
            <p class="card-subtitle">Switch 1-tap between Student, Personal Discipline, or family profiles.</p>
          </div>
          <button type="button" class="btn btn-sm btn-primary" data-action="open-new-profile">${icon('plus', 'icon-sm')} New Profile</button>
        </div>
        <div class="inline-list">
          ${store.data.profiles.map((p) => {
            const meta = PRESET_LIST.find((x) => x.id === p.presetId) || PRESET_LIST[4];
            const isActive = p.id === profile.id;
            return `
              <div class="inline-list-row">
                <button type="button" class="row-wrap" style="flex:1;text-align:left;min-height:44px;gap:10px;" data-action="switch-profile" data-profile-id="${p.id}">
                  <span class="cat-icon-box" style="width:34px;height:34px;background:${hexWithAlpha(meta.color, 0.14)};color:${meta.color};">
                    ${icon(meta.icon, 'icon-sm')}
                  </span>
                  <span class="stack-sm" style="gap:1px;">
                    <span class="small bold">${esc(p.name)} ${isActive ? '<span class="chip chip-accent" style="margin-left:6px;padding:1px 7px;font-size:10.5px;">Active</span>' : ''}</span>
                    <span class="xs muted">${esc(meta.shortName)}</span>
                  </span>
                </button>
                <div class="row-wrap" style="gap:4px;">
                  <button type="button" class="icon-btn icon-btn-sm" data-action="rename-profile" data-profile-id="${p.id}" aria-label="Rename profile">${icon('edit', 'icon-sm')}</button>
                  ${store.data.profiles.length > 1 ? `<button type="button" class="icon-btn icon-btn-sm muted" data-action="delete-profile" data-profile-id="${p.id}" aria-label="Delete profile">${icon('trash', 'icon-sm')}</button>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <!-- 3. Appearance (Light / Dark / Focus) -->
      <section class="card stack-sm">
        <h2 class="card-title" style="margin-bottom:6px;">${icon('sun', 'icon-sm')} Theme</h2>
        <div class="theme-pills" style="max-width:360px;">
          <button type="button" class="theme-pill ${activeTheme === 'light' ? 'active' : ''}" data-action="set-theme" data-theme="light">${icon('sun', 'icon-sm')} Light</button>
          <button type="button" class="theme-pill ${activeTheme === 'dark' ? 'active' : ''}" data-action="set-theme" data-theme="dark">${icon('moon', 'icon-sm')} Dark</button>
          <button type="button" class="theme-pill ${activeTheme === 'focus' ? 'active' : ''}" data-action="set-theme" data-theme="focus">${icon('eye', 'icon-sm')} Focus</button>
        </div>
      </section>

      <!-- 4. Module ON/OFF Switches -->
      <section class="card stack">
        <div class="card-head" style="margin-bottom:2px;">
          <div class="card-title-group">
            <h2 class="card-title">${icon('sliders', 'icon-sm')} Modules (ON / OFF)</h2>
            <p class="card-subtitle">Disabled modules disappear completely from your navigation bar and Today screen.</p>
          </div>
        </div>
        <div>
          ${MODULE_META.map((m) => `
            <div class="setting-row">
              <div class="setting-meta">
                <span class="cat-icon-box" style="width:34px;height:34px;background:var(--surface-subtle);color:var(--ink-secondary);">
                  ${icon(m.icon, 'icon-sm')}
                </span>
                <div class="stack-sm" style="gap:2px;">
                  <span class="setting-title">${esc(m.title)}</span>
                  <span class="setting-desc">${esc(m.desc)}</span>
                </div>
              </div>
              <label class="switch" aria-label="Toggle ${esc(m.title)}">
                <input type="checkbox" data-action="toggle-module" data-module="${m.key}" ${mods[m.key] ? 'checked' : ''}>
                <span class="switch-track"></span>
              </label>
            </div>
          `).join('')}
        </div>
      </section>

      <!-- 5. Safe Mode Preset Switcher -->
      <section class="card stack">
        <div class="card-title-group">
          <h2 class="card-title">${icon('compass', 'icon-sm')} Switch Mode Preset</h2>
          <p class="card-subtitle">Safely updates modules, labels, and rules without deleting your existing tasks, logs, or history.</p>
        </div>
        <div class="pill-toggle-group">
          ${PRESET_LIST.map((p) => `
            <button type="button" class="pill-toggle ${profile.presetId === p.id ? 'active' : ''}" data-action="apply-preset" data-preset="${p.id}">
              ${esc(p.shortName)}
            </button>
          `).join('')}
        </div>
      </section>

      <!-- 6. Custom Labels (Rename Everything!) -->
      <section class="card stack">
        <div class="card-title-group">
          <h2 class="card-title">${icon('edit', 'icon-sm')} Custom Labels</h2>
          <p class="card-subtitle">Rename tabs and terminology so everything fits your exact routine (changes save instantly).</p>
        </div>
        <div class="grid-2">
          ${labelInput('Trackers Tab Name', 'trackers', labels.trackers)}
          ${labelInput('Logs / Tests Tab Name', 'logs', labels.logs)}
          ${labelInput('Recall Tab Name', 'recall', labels.recall)}
          ${labelInput('Insights Tab Name', 'insights', labels.insights)}
          ${labelInput('Blocks Section Heading', 'blockSection', labels.blockSection)}
          ${labelInput('Habits Heading', 'habitSection', labels.habitSection)}
          ${labelInput('Consume / Input Label', 'consumeLabel', labels.consumeLabel)}
          ${labelInput('Practice / Action Label', 'produceLabel', labels.produceLabel)}
          ${labelInput('Primary Group Label', 'primaryGroup', labels.primaryGroup)}
          ${labelInput('Secondary Group Label', 'secondaryGroup', labels.secondaryGroup)}
        </div>
        <label class="field">
          <span class="field-label">Minimum Viable Day (MVD) Description</span>
          <input type="text" class="input" value="${esc(labels.mvdLabel)}" data-action="update-label" data-key="mvdLabel">
        </label>
      </section>

      <!-- 7. Adaptive Engine & Guardrail Rules -->
      <section class="card stack">
        <div class="card-title-group">
          <h2 class="card-title">${icon('bolt', 'icon-sm')} Adaptive Rules & Guardrails</h2>
          <p class="card-subtitle">Tune your MVD floor, weekly reset, recall intervals, and consumption caps.</p>
        </div>
        <div class="input-row stack-mobile">
          <label class="field">
            <span class="field-label">MVD Floor (minutes)</span>
            <input type="number" class="input" min="5" max="480" value="${Number(rules.mvdMinutes || 30)}" data-action="update-rule" data-key="mvdMinutes" data-type="number">
          </label>
          <label class="field">
            <span class="field-label">Weekly Reset Day</span>
            <select class="select" data-action="update-rule" data-key="weeklyResetDay" data-type="number">
              ${DAY_NAMES_FULL.map((d, i) => `<option value="${i}" ${Number(rules.weeklyResetDay) === i ? 'selected' : ''}>${d}</option>`).join('')}
            </select>
          </label>
        </div>
        <div class="input-row stack-mobile">
          <label class="field">
            <span class="field-label">Recall Intervals (days, comma-separated)</span>
            <input type="text" class="input" value="${esc((rules.recallIntervals || [1,3,7,21]).join(', '))}" data-action="update-recall-intervals">
          </label>
          <label class="field">
            <span class="field-label">Default Pomodoro (work min)</span>
            <input type="number" class="input" min="5" max="120" value="${Number(rules.defaultPomodoroWork || 25)}" data-action="update-rule" data-key="defaultPomodoroWork" data-type="number">
          </label>
        </div>
        <div class="divider"></div>
        <div class="input-row stack-mobile">
          <label class="field">
            <span class="field-label">Guardrail Unit</span>
            <select class="select" data-action="update-rule" data-key="guardrailUnit">
              <option value="count" ${rules.guardrailUnit === 'count' ? 'selected' : ''}>Count (e.g., lectures, classes)</option>
              <option value="minutes" ${rules.guardrailUnit === 'minutes' ? 'selected' : ''}>Minutes (e.g., podcasts, media)</option>
            </select>
          </label>
          <label class="field">
            <span class="field-label">Daily ${esc(labels.consumeLabel)} Cap</span>
            <input type="number" class="input" min="1" max="600" value="${Number(rules.guardrailMaxDailyConsume || 2)}" data-action="update-rule" data-key="guardrailMaxDailyConsume" data-type="number">
          </label>
        </div>
        <div class="input-row stack-mobile">
          <label class="field">
            <span class="field-label">Practice Ratio (output per 1 input)</span>
            <input type="number" class="input" step="0.25" min="0" max="5" value="${Number(rules.guardrailRatio || 1)}" data-action="update-rule" data-key="guardrailRatio" data-type="number">
          </label>
          <label class="field">
            <span class="field-label">Test-Lock Cycle (days)</span>
            <input type="number" class="input" min="7" max="45" value="${Number(rules.testLockCycleDays || 14)}" data-action="update-rule" data-key="testLockCycleDays" data-type="number">
          </label>
        </div>

        <div class="setting-row">
          <div class="setting-meta"><div class="stack-sm" style="gap:1px;"><span class="setting-title">Daily Energy Check-In</span><span class="setting-desc">Ask High / Normal / Low on Today for automatic MVD adaptation.</span></div></div>
          <label class="switch"><input type="checkbox" data-action="toggle-feature" data-feature="energyCheckIn" ${profile.features?.energyCheckIn ? 'checked' : ''}><span class="switch-track"></span></label>
        </div>
        <div class="setting-row">
          <div class="setting-meta"><div class="stack-sm" style="gap:1px;"><span class="setting-title">Smart Auto-Rollover</span><span class="setting-desc">Gently surface unfinished past tasks for Today or Weekly Reset Day.</span></div></div>
          <label class="switch"><input type="checkbox" data-action="toggle-feature" data-feature="autoRollover" ${profile.features?.autoRollover ? 'checked' : ''}><span class="switch-track"></span></label>
        </div>
        <div class="setting-row">
          <div class="setting-meta"><div class="stack-sm" style="gap:1px;"><span class="setting-title">“1 Key Takeaway / Action” Checkboxes</span><span class="setting-desc">Ideal for Podcasts, Books, Tech/AI & tutorials.</span></div></div>
          <label class="switch"><input type="checkbox" data-action="toggle-feature" data-feature="showTakeawayCheckbox" ${profile.features?.showTakeawayCheckbox ? 'checked' : ''}><span class="switch-track"></span></label>
        </div>
        <div class="setting-row">
          <div class="setting-meta"><div class="stack-sm" style="gap:1px;"><span class="setting-title">80 / 20 Bridge Split Meter</span><span class="setting-desc">Show dual ring progress for primary vs. secondary groups.</span></div></div>
          <label class="switch"><input type="checkbox" data-action="toggle-feature" data-feature="showBridgeSplit" ${profile.features?.showBridgeSplit ? 'checked' : ''}><span class="switch-track"></span></label>
        </div>
        <div class="setting-row">
          <div class="setting-meta"><div class="stack-sm" style="gap:1px;"><span class="setting-title">14-Day Flexible Test-Lock</span><span class="setting-desc">Show test countdown & revision lock banner inside Logs & Today.</span></div></div>
          <label class="switch"><input type="checkbox" data-action="toggle-feature" data-feature="showTestLock" ${profile.features?.showTestLock ? 'checked' : ''}><span class="switch-track"></span></label>
        </div>
        <div class="setting-row">
          <div class="setting-meta"><div class="stack-sm" style="gap:1px;"><span class="setting-title">Sample Papers & Answer Writing</span><span class="setting-desc">Board-style paper tracker inside your Trackers tab.</span></div></div>
          <label class="switch"><input type="checkbox" data-action="toggle-feature" data-feature="showSamplePapers" ${profile.features?.showSamplePapers ? 'checked' : ''}><span class="switch-track"></span></label>
        </div>
        <div class="setting-row">
          <div class="setting-meta"><div class="stack-sm" style="gap:1px;"><span class="setting-title">Exam / Milestone Countdowns</span><span class="setting-desc">Show target date countdown chips above your tracker list.</span></div></div>
          <label class="switch"><input type="checkbox" data-action="toggle-feature" data-feature="showExamCountdowns" ${profile.features?.showExamCountdowns ? 'checked' : ''}><span class="switch-track"></span></label>
        </div>
        <div class="setting-row">
          <div class="setting-meta"><div class="stack-sm" style="gap:1px;"><span class="setting-title">Multi-Phase Roadmap</span><span class="setting-desc">Show the 3-Phase year roadmap inside Trackers.</span></div></div>
          <label class="switch"><input type="checkbox" data-action="toggle-feature" data-feature="showRoadmap" ${profile.features?.showRoadmap ? 'checked' : ''}><span class="switch-track"></span></label>
        </div>
        <div class="setting-row">
          <div class="setting-meta"><div class="stack-sm" style="gap:1px;"><span class="setting-title">Friendly Badge Tone</span><span class="setting-desc">Encouraging star-badge copy (great for Class 5–9 learners).</span></div></div>
          <label class="switch"><input type="checkbox" data-action="toggle-feature" data-feature="friendlyBadges" ${profile.features?.friendlyBadges ? 'checked' : ''}><span class="switch-track"></span></label>
        </div>
      </section>

      ${profile.features?.showExamCountdowns ? `
      <section class="card stack">
        <div class="card-head" style="margin-bottom:2px;">
          <div class="card-title-group">
            <h2 class="card-title">${icon('calendar', 'icon-sm')} Exam / Milestone Countdowns</h2>
            <p class="card-subtitle">Edit dates for Board exams, entrance tests, or personal deadlines.</p>
          </div>
          <button type="button" class="btn btn-sm btn-secondary" data-action="open-edit-countdown">${icon('plus', 'icon-sm')} Add Date</button>
        </div>
        <div class="inline-list">
          ${(profile.examCountdowns || []).length ? profile.examCountdowns.map((ex) => `
            <div class="inline-list-row">
              <div class="row-wrap" style="gap:10px;">
                <span class="dot" style="background:${ex.color || '#0f6a56'};width:11px;height:11px;"></span>
                <div class="stack-sm" style="gap:1px;">
                  <span class="small bold">${esc(ex.title)}</span>
                  <span class="xs muted tabular">${esc(ex.date)}</span>
                </div>
              </div>
              <div class="row-wrap" style="gap:4px;">
                <button type="button" class="icon-btn icon-btn-sm" data-action="open-edit-countdown" data-countdown-id="${ex.id}" aria-label="Edit countdown">${icon('edit', 'icon-sm')}</button>
                <button type="button" class="icon-btn icon-btn-sm muted" data-action="delete-countdown" data-countdown-id="${ex.id}" aria-label="Delete countdown">${icon('trash', 'icon-sm')}</button>
              </div>
            </div>
          `).join('') : `<p class="small muted">No countdown dates added yet.</p>`}
        </div>
      </section>
      ` : ''}

      <!-- 8. Daily Blocks Editor (1 to 6) -->
      <section class="card stack">
        <div class="card-head" style="margin-bottom:2px;">
          <div class="card-title-group">
            <h2 class="card-title">${icon('layers', 'icon-sm')} Daily Blocks (${(profile.blocks || []).length}/6)</h2>
            <p class="card-subtitle">Add, rename, recolor, or remove flexible daily focus blocks.</p>
          </div>
          <button type="button" class="btn btn-sm btn-secondary" data-action="open-edit-block" ${(profile.blocks || []).length >= 6 ? 'disabled' : ''}>${icon('plus', 'icon-sm')} Add Block</button>
        </div>
        <div class="inline-list">
          ${(profile.blocks || []).map((b) => `
            <div class="inline-list-row">
              <div class="row-wrap" style="gap:10px;min-width:0;flex:1;">
                <span class="cat-icon-box" style="width:32px;height:32px;background:${hexWithAlpha(b.color, 0.14)};color:${b.color};">${icon(b.icon || 'layers', 'icon-sm')}</span>
                <div class="stack-sm" style="gap:1px;min-width:0;">
                  <span class="small bold">${esc(b.name)}</span>
                  <span class="xs muted">${b.targetMin}m${b.startTime ? ` · ${esc(b.startTime)}` : ''}${b.mvdEssential ? ' · MVD Essential' : ''}</span>
                </div>
              </div>
              <div class="row-wrap" style="gap:4px;">
                <button type="button" class="icon-btn icon-btn-sm" data-action="open-edit-block" data-block-id="${b.id}" aria-label="Edit block">${icon('edit', 'icon-sm')}</button>
                <button type="button" class="icon-btn icon-btn-sm muted" data-action="delete-block" data-block-id="${b.id}" aria-label="Delete block">${icon('trash', 'icon-sm')}</button>
              </div>
            </div>
          `).join('')}
        </div>
      </section>

      <!-- 9. Categories / Subjects / Skills Editor -->
      <section class="card stack">
        <div class="card-head" style="margin-bottom:2px;">
          <div class="card-title-group">
            <h2 class="card-title">${icon('target', 'icon-sm')} Categories / Subjects / Skills</h2>
            <p class="card-subtitle">Pick colors and icons for every subject, skill, or interest.</p>
          </div>
          <button type="button" class="btn btn-sm btn-secondary" data-action="open-edit-category">${icon('plus', 'icon-sm')} Add</button>
        </div>
        <div class="inline-list">
          ${(profile.categories || []).map((c) => `
            <div class="inline-list-row">
              <div class="row-wrap" style="gap:10px;">
                <span class="cat-icon-box" style="width:32px;height:32px;background:${hexWithAlpha(c.color, 0.14)};color:${c.color};">${icon(c.icon || 'target', 'icon-sm')}</span>
                <span class="small bold">${esc(c.name)}</span>
              </div>
              <div class="row-wrap" style="gap:4px;">
                <button type="button" class="icon-btn icon-btn-sm" data-action="open-edit-category" data-cat-id="${c.id}" aria-label="Edit category">${icon('edit', 'icon-sm')}</button>
                <button type="button" class="icon-btn icon-btn-sm muted" data-action="delete-category" data-cat-id="${c.id}" aria-label="Delete category">${icon('trash', 'icon-sm')}</button>
              </div>
            </div>
          `).join('')}
        </div>
      </section>

      <!-- 10. Habits / Non-Negotiables Editor -->
      <section class="card stack">
        <div class="card-head" style="margin-bottom:2px;">
          <div class="card-title-group">
            <h2 class="card-title">${icon('check', 'icon-sm')} ${esc(labels.habitSection)}</h2>
            <p class="card-subtitle">Daily check-ins like Gym, Reading, Sleep, or Practice.</p>
          </div>
          <button type="button" class="btn btn-sm btn-secondary" data-action="open-edit-habit">${icon('plus', 'icon-sm')} Add Habit</button>
        </div>
        <div class="inline-list">
          ${(profile.habits || []).length ? profile.habits.map((h) => `
            <div class="inline-list-row">
              <div class="row-wrap" style="gap:10px;">
                <span class="cat-icon-box" style="width:32px;height:32px;background:${hexWithAlpha(h.color, 0.14)};color:${h.color};">${icon(h.icon || 'check', 'icon-sm')}</span>
                <div class="stack-sm" style="gap:1px;">
                  <span class="small bold">${esc(h.name)}</span>
                  <span class="xs muted">${h.slot || 'Anytime'}${h.mvdEssential ? ' · MVD Essential' : ''}</span>
                </div>
              </div>
              <div class="row-wrap" style="gap:4px;">
                <button type="button" class="icon-btn icon-btn-sm" data-action="open-edit-habit" data-habit-id="${h.id}" aria-label="Edit habit">${icon('edit', 'icon-sm')}</button>
                <button type="button" class="icon-btn icon-btn-sm muted" data-action="delete-habit" data-habit-id="${h.id}" aria-label="Delete habit">${icon('trash', 'icon-sm')}</button>
              </div>
            </div>
          `).join('') : `<p class="small muted">No habits configured yet.</p>`}
        </div>
      </section>

      <!-- 11. 24-Hour Lifestyle & Time-Budget Editor -->
      <section class="card stack" id="section-budget-editor">
        <div class="card-head" style="margin-bottom:2px;">
          <div class="card-title-group">
            <h2 class="card-title">${icon('clock', 'icon-sm')} 24-Hour Time-Budget Items</h2>
            <p class="card-subtitle">Weekday: ${budWk.total}h (${budWk.over ? 'over' : `${budWk.remaining}h free`}) · Weekend: ${budWe.total}h (${budWe.over ? 'over' : `${budWe.remaining}h free`})</p>
          </div>
          <button type="button" class="btn btn-sm btn-secondary" data-action="open-edit-budget">${icon('plus', 'icon-sm')} Add Slot</button>
        </div>
        <div class="inline-list">
          ${(profile.budget || []).length ? profile.budget.map((b) => `
            <div class="inline-list-row">
              <div class="row-wrap" style="gap:10px;">
                <span class="dot" style="background:${b.color};width:11px;height:11px;"></span>
                <div class="stack-sm" style="gap:1px;">
                  <span class="small bold">${esc(b.name)} ${b.isCapped ? '<span class="chip chip-warm" style="font-size:10.5px;padding:1px 6px;">Cap Timer</span>' : ''}</span>
                  <span class="xs muted tabular">Wkday ${formatHours(b.weekdayHours)} · Wkend ${formatHours(b.weekendHours)}</span>
                </div>
              </div>
              <div class="row-wrap" style="gap:4px;">
                <button type="button" class="icon-btn icon-btn-sm" data-action="open-edit-budget" data-budget-id="${b.id}" aria-label="Edit budget slot">${icon('edit', 'icon-sm')}</button>
                <button type="button" class="icon-btn icon-btn-sm muted" data-action="delete-budget" data-budget-id="${b.id}" aria-label="Delete budget slot">${icon('trash', 'icon-sm')}</button>
              </div>
            </div>
          `).join('') : `<p class="small muted">Add Sleep, Gym, Podcasts, Tech/AI, Gaming, or Family Time slots.</p>`}
        </div>
      </section>

      <!-- 12. Optional Local Browser Notifications -->
      <section class="card stack">
        <div class="row-between" style="flex-wrap:wrap;gap:10px;">
          <div class="card-title-group">
            <h2 class="card-title">${icon('bell', 'icon-sm')} Local Notifications</h2>
            <p class="card-subtitle">
              ${!notificationsSupported()
                ? 'Browser notifications are unavailable in this context.'
                : `Permission: ${perm}. Nudges fire locally with zero server needed.`}
            </p>
          </div>
          ${notificationsSupported() ? `
            <div class="row-wrap">
              ${perm === 'granted' && store.data.notifications.enabled
                ? `<button type="button" class="btn btn-sm btn-secondary" data-action="test-notification">Test Ping</button>`
                : `<button type="button" class="btn btn-sm btn-primary" data-action="enable-notifications">Enable</button>`}
            </div>
          ` : ''}
        </div>
        ${notificationsSupported() ? `
          <div>
            <div class="setting-row">
              <span class="small bold">Block transition reminders</span>
              <label class="switch"><input type="checkbox" data-action="toggle-notif-pref" data-key="blockTransitions" ${store.data.notifications.blockTransitions ? 'checked' : ''}><span class="switch-track"></span></label>
            </div>
            <div class="setting-row">
              <span class="small bold">Habit slot reminders</span>
              <label class="switch"><input type="checkbox" data-action="toggle-notif-pref" data-key="habitSlots" ${store.data.notifications.habitSlots ? 'checked' : ''}><span class="switch-track"></span></label>
            </div>
            <div class="setting-row">
              <span class="small bold">Time-cap expiry alerts</span>
              <label class="switch"><input type="checkbox" data-action="toggle-notif-pref" data-key="timeCaps" ${store.data.notifications.timeCaps ? 'checked' : ''}><span class="switch-track"></span></label>
            </div>
          </div>
        ` : ''}
      </section>

      <!-- 12b. Optional OpenJarvis Local AI Coach -->
      ${(() => {
        const jCfg = getJarvisConfig();
        return `
      <section class="card stack">
        <div class="row-between" style="flex-wrap:wrap;gap:10px;">
          <div class="card-title-group">
            <h2 class="card-title">${icon('sparkles', 'icon-sm')} OpenJarvis Local AI Coach (Optional)</h2>
            <p class="card-subtitle">Connect your own OpenJarvis server for private, context-aware coaching. Saved on this device only.</p>
          </div>
          <label class="switch" aria-label="Toggle OpenJarvis AI Coach">
            <input type="checkbox" data-action="toggle-jarvis" ${jCfg.enabled ? 'checked' : ''}>
            <span class="switch-track"></span>
          </label>
        </div>
        ${jCfg.enabled ? `
          <div class="input-row stack-mobile">
            <label class="field">
              <span class="field-label">OpenJarvis Server URL</span>
              <input type="url" class="input" id="jv-endpoint" value="${esc(jCfg.endpoint)}" placeholder="http://localhost:8000" data-action="jarvis-field" data-key="endpoint">
            </label>
            <label class="field">
              <span class="field-label">Model (optional override)</span>
              <input type="text" class="input" id="jv-model" value="${esc(jCfg.model)}" placeholder="auto (server default)" data-action="jarvis-field" data-key="model">
            </label>
          </div>
          <label class="field">
            <span class="field-label">Bearer Token (optional, kept only on this browser)</span>
            <input type="password" class="input" id="jv-token" value="${esc(jCfg.apiKey)}" placeholder="Leave blank if local server has no auth" data-action="jarvis-field" data-key="apiKey">
          </label>
          <div class="row-wrap">
            <button type="button" class="btn btn-sm btn-secondary" data-action="test-jarvis">Test Connection</button>
            <button type="button" class="btn btn-sm btn-primary" data-action="open-jarvis-coach">${icon('sparkles', 'icon-sm')} Open AI Coach</button>
          </div>
          <p class="xs muted" style="margin:0;">Tip: On mobile over HTTPS, point this URL to an HTTPS tunnel (e.g. Cloudflare Tunnel or Tailscale) to your computer running OpenJarvis. You can also install the <code>skills/productive-registry</code> skill from the repository.</p>
        ` : ''}
      </section>
        `;
      })()}

      <!-- 13. Data & Backup -->
      <section class="card stack">
        <div class="card-title-group">
          <h2 class="card-title">${icon('download', 'icon-sm')} Data &amp; Backup</h2>
          <p class="card-subtitle">Profile size: ${store.getStorageSizeKB()} KB. Export JSON anytime to keep a personal copy or share a template layout.</p>
        </div>
        <div class="row-wrap">
          <button type="button" class="btn btn-sm btn-primary" data-action="export-json" data-scope="all">${icon('download', 'icon-sm')} Export Full Backup</button>
          <button type="button" class="btn btn-sm btn-secondary" data-action="export-json" data-scope="profile">${icon('download', 'icon-sm')} Export This Profile</button>
          <button type="button" class="btn btn-sm btn-secondary" data-action="open-import">${icon('upload', 'icon-sm')} Import JSON</button>
        </div>
        <div class="divider"></div>
        <div class="row-wrap">
          <button type="button" class="btn btn-sm btn-warm" data-action="reset-today">Reset Today’s Log</button>
          <button type="button" class="btn btn-sm btn-danger" data-action="reset-all-data">Reset All Data</button>
        </div>
      </section>
    </div>
  `;
}

function labelInput(title, key, value) {
  return `
    <label class="field">
      <span class="field-label">${esc(title)}</span>
      <input type="text" class="input" value="${esc(value)}" data-action="update-label" data-key="${key}">
    </label>
  `;
}
