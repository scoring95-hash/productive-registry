// Main view renderers: Onboarding, Today, Trackers, Logs, Recall, Insights

import {
  icon, esc, todayKey, formatShortDate, formatFullDate, formatMinutes,
  formatHours, daysBetween, hexWithAlpha, isWeekend, DAY_NAMES_FULL,
} from './constants.js';
import { PRESET_LIST } from './presets.js';
import {
  getBlockTotalMinutes, getTasksForDate, getDeferredTasks, getRolloverCandidates,
  isWeeklyResetDay, getWeeklyResetLabel, computeStreak, computeGuardrailStats,
  computeBudgetTotals, getDueRecallCards, computeBridgeStats, getWeeklySeries,
  getTestLockStatus, computeDriftAdvisors, getEnergyCopy,
} from './engine.js';
import {
  renderWeeklyFocusChart, renderDonutMeter, renderStackedBudgetBar, renderSplitBar,
} from './charts.js';

export function renderOnboarding(selectedPresetId = 'jee-boards', customName = '', authState = {}) {
  const {
    user = null,
    syncState = 'signed-out',
    legacyCount = 0,
    signInError = '',
    needsStandalone = false,
  } = authState;

  const cards = PRESET_LIST.map((p, idx) => `
    <button type="button" class="preset-card ${idx === 4 ? 'wide' : ''} ${selectedPresetId === p.id ? 'selected' : ''}" data-action="pick-preset" data-preset="${p.id}">
      <div class="row-between" style="width:100%;">
        <div class="cat-icon-box" style="background:${hexWithAlpha(p.color, 0.14)};color:${p.color};">
          ${icon(p.icon, 'icon')}
        </div>
        <span class="chip" style="background:${hexWithAlpha(p.color, 0.12)};color:${p.color};">${esc(p.badge)}</span>
      </div>
      <div class="stack-sm" style="gap:4px;">
        <h2 class="preset-title">${esc(p.name)}</h2>
        <p class="preset-desc">${esc(p.tagline)}</p>
      </div>
    </button>
  `).join('');

  const standaloneUrl = typeof window !== 'undefined' ? window.location.href : './';

  return `
    <div class="onboarding-screen">
      <div class="onboarding-wrap">
        <div class="row-between" style="flex-wrap:wrap;gap:10px;">
          <div class="brand" style="padding:0;">
            <img src="./icons/icon-96.png" alt="" class="brand-mark" width="34" height="34">
            <div class="brand-text">
              <span class="brand-name">Productive Registry</span>
              <span class="brand-sub">Synced across devices</span>
            </div>
          </div>
          <div class="row-wrap">
            ${user ? `
              <span class="chip chip-good">${icon('check', 'icon-sm')} ${esc(user.email || user.displayName || 'Signed in')}</span>
              <button type="button" class="btn btn-secondary btn-sm" data-action="open-import">${icon('upload', 'icon-sm')} Import JSON</button>
              <button type="button" class="btn btn-ghost btn-sm" data-action="sign-out-google">Sign out</button>
            ` : `
              <button type="button" class="btn btn-secondary btn-sm" data-action="sign-in-google">
                ${icon('user', 'icon-sm')} Sign in with Google
              </button>
            `}
          </div>
        </div>

        ${syncState === 'loading' ? `
          <div class="card advisor-item tone-info">
            <span class="small bold">Loading your synced workspace…</span>
          </div>
        ` : ''}

        ${signInError ? `
          <div class="advisor-item tone-warn" role="alert">
            <div class="stack-sm" style="gap:2px;flex:1;min-width:200px;">
              <span class="small bold">Could not complete sign-in</span>
              <span class="xs muted">${esc(signInError)}</span>
            </div>
            ${needsStandalone ? `<a class="btn btn-sm btn-primary" href="${esc(standaloneUrl)}" target="_blank" rel="noopener noreferrer">Open in Browser to Sign In</a>` : ''}
          </div>
        ` : ''}

        ${user && legacyCount > 0 ? `
          <div class="card advisor-item tone-good">
            <div class="stack-sm" style="gap:2px;flex:1;min-width:200px;">
              <span class="small bold">Found ${legacyCount} previous local profile${legacyCount === 1 ? '' : 's'} on this browser</span>
              <span class="xs muted">Import them into your account so they sync to every device.</span>
            </div>
            <button type="button" class="btn btn-sm btn-primary" data-action="import-legacy-local">Import to Account</button>
          </div>
        ` : ''}

        <div class="onboarding-hero">
          <h1>Daily discipline, shaped to your life.</h1>
          <p>Explore the presets below. Sign in with Google when you launch to save and sync your routines across phone, tablet, and laptop.</p>
        </div>

        <div class="preset-grid">${cards}</div>

        <div class="card" style="display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:14px;">
          <label class="field" style="flex:1;min-width:220px;">
            <span class="field-label">Profile name (optional)</span>
            <input type="text" class="input" id="onboard-profile-name" maxlength="40"
              placeholder="e.g. Personal, Aarav, Class 12 Prep" value="${esc(customName)}">
          </label>
          <button type="button" class="btn btn-primary" style="min-width:220px;" data-action="finish-onboarding">
            ${user ? 'Launch Registry' : 'Sign in & Launch'} ${icon('arrowRight', 'icon-sm')}
          </button>
        </div>
      </div>
    </div>
  `;
}

export function renderTodayView(profile, store) {
  const today = todayKey();
  const day = store.ensureDailyLog(profile, today);
  const mods = profile.modules;
  const labels = profile.labels;
  const streak = computeStreak(profile, today);
  const blockMins = getBlockTotalMinutes(profile, today);
  const todayTasks = getTasksForDate(profile, today);
  const doneTasks = todayTasks.filter((t) => t.done).length;
  const habitsDone = (profile.habits || []).filter((h) => day.habitDone[h.id]).length;
  const mvdMinutes = Number(profile.rules?.mvdMinutes || 20);
  const energyCopy = getEnergyCopy(profile);
  const rollover = getRolloverCandidates(profile, today);
  const deferred = getDeferredTasks(profile);
  const resetToday = isWeeklyResetDay(profile, today);
  const catMap = Object.fromEntries((profile.categories || []).map((c) => [c.id, c]));

  const isJunior = Boolean(profile.features?.friendlyBadges);
  const targetTotal = (profile.blocks || []).reduce((s, b) => s + Number(b.targetMin || 0), 0) || mvdMinutes;

  const metricsHtml = `
    <div class="hero-metrics">
      <div class="metric-tile">
        <span class="metric-label">${icon(streak.todayProtected ? 'shield' : 'flame', 'icon-sm')} ${isJunior ? 'Star Streak' : 'Streak'}</span>
        <span class="metric-value">${streak.current}d</span>
        <span class="metric-sub">${streak.todayProtected ? 'MVD safe' : streak.todayActive ? 'Active today' : `Best: ${streak.longest}d`}</span>
      </div>
      <div class="metric-tile">
        <span class="metric-label">${icon('clock', 'icon-sm')} ${day.mvdActive ? 'MVD Floor' : 'Logged Today'}</span>
        <span class="metric-value">${formatMinutes(blockMins)}</span>
        <span class="metric-sub">${day.mvdActive ? `Goal: ${formatMinutes(mvdMinutes)}` : mods.blocks ? `Target: ${formatMinutes(targetTotal)}` : 'Focus minutes'}</span>
      </div>
      <div class="metric-tile">
        <span class="metric-label">${icon('check', 'icon-sm')} ${isJunior ? 'Daily Wins' : 'Progress'}</span>
        <span class="metric-value">${doneTasks}/${todayTasks.length}</span>
        <span class="metric-sub">${profile.habits?.length ? `${habitsDone}/${profile.habits.length} habits done` : 'Tasks checked'}</span>
      </div>
    </div>
  `;

  // Energy check-in
  const energyHtml = profile.features?.energyCheckIn ? `
    <div class="energy-card">
      <div class="row-between" style="flex-wrap:wrap;gap:6px;">
        <span class="bold small" style="display:flex;align-items:center;gap:6px;">
          ${icon('sparkles', 'icon-sm')} Energy Today?
        </span>
        <span class="xs muted">${day.energy ? esc(energyCopy[day.energy].hint) : 'Pick one to adapt today’s load'}</span>
      </div>
      <div class="energy-buttons">
        <button type="button" class="energy-btn ${day.energy === 'high' ? 'active-high' : ''}" data-action="set-energy" data-energy="high">
          ${icon('bolt', 'icon-sm')} High
        </button>
        <button type="button" class="energy-btn ${day.energy === 'normal' ? 'active-normal' : ''}" data-action="set-energy" data-energy="normal">
          ${icon('sun', 'icon-sm')} Normal
        </button>
        <button type="button" class="energy-btn ${day.energy === 'low' ? 'active-low' : ''}" data-action="set-energy" data-energy="low">
          ${icon('leaf', 'icon-sm')} Low
        </button>
      </div>
      ${day.mvdActive ? `
        <div class="mvd-banner">
          <div class="mvd-banner-text">
            <span class="mvd-banner-icon">${icon('shield', 'icon')}</span>
            <div class="stack-sm" style="gap:2px;">
              <span class="bold small">${day.mvdCompleted ? 'Minimum Viable Day completed — streak protected' : 'Minimum Viable Day (MVD) active'}</span>
              <span class="xs muted">${esc(labels.mvdLabel)}</span>
            </div>
          </div>
          <button type="button" class="btn btn-sm ${day.mvdCompleted ? 'btn-soft' : 'btn-primary'}" data-action="toggle-mvd-done">
            ${icon('check', 'icon-sm')} ${day.mvdCompleted ? 'Completed' : 'Protect Streak'}
          </button>
        </div>
      ` : ''}
    </div>
  ` : '';

  // Gentle Smart Auto-Rollover banner
  let rolloverHtml = '';
  if (rollover.length > 0) {
    rolloverHtml = `
      <div class="advisor-item tone-info">
        <div class="stack-sm" style="gap:2px;flex:1;min-width:200px;">
          <span class="bold small">${rollover.length} unfinished task${rollover.length === 1 ? '' : 's'} from earlier</span>
          <span class="xs muted">No overdue clutter — pull into Today or park calmly for ${esc(getWeeklyResetLabel(profile))}’s reset.</span>
        </div>
        <div class="row-wrap">
          <button type="button" class="btn btn-sm btn-primary" data-action="rollover-to-today">Move to Today</button>
          <button type="button" class="btn btn-sm btn-secondary" data-action="rollover-to-reset">Park for ${esc(getWeeklyResetLabel(profile).slice(0, 3))}</button>
        </div>
      </div>
    `;
  } else if (resetToday && deferred.length > 0) {
    rolloverHtml = `
      <div class="advisor-item tone-warn">
        <div class="stack-sm" style="gap:2px;flex:1;min-width:200px;">
          <span class="bold small">Weekly Reset Day · ${deferred.length} parked item${deferred.length === 1 ? '' : 's'}</span>
          <span class="xs muted">Review what actually still matters and schedule only your top priorities.</span>
        </div>
        <button type="button" class="btn btn-sm btn-primary" data-action="pull-deferred">Pull to Today</button>
      </div>
    `;
  }

  // Test-lock subtle countdown on Today (only if enabled!)
  const lock = mods.logs ? getTestLockStatus(profile, today) : null;
  const testLockBanner = lock ? `
    <div class="advisor-item ${lock.inLockWindow ? 'tone-warn' : ''}">
      <div class="row-wrap" style="gap:10px;">
        <span class="chip ${lock.inLockWindow ? 'chip-warm' : 'chip-accent'}">${icon('calendar', 'icon-sm')} Test-Lock</span>
        <span class="small bold">${lock.daysLeft > 0 ? `${lock.daysLeft} day${lock.daysLeft === 1 ? '' : 's'} to next test` : lock.daysLeft === 0 ? 'Test Day Today' : `${Math.abs(lock.daysLeft)}d past scheduled test`}</span>
        <span class="xs muted">${lock.inLockWindow ? 'Lock window: freeze new topics & revise errors.' : `${lock.cycle}-day flexible cycle`}</span>
      </div>
      <button type="button" class="btn btn-sm btn-secondary" data-action="goto-tab" data-tab="logs">Open ${esc(labels.logs)}</button>
    </div>
  ` : '';

  // Daily Block Planner
  let blocksHtml = '';
  if (mods.blocks) {
    const visibleBlocks = profile.blocks || [];
    const blockCards = visibleBlocks.map((blk) => {
      const mins = Number(day.blockMinutes[blk.id] || 0);
      const goal = day.mvdActive ? Math.min(blk.targetMin, mvdMinutes) : Number(blk.targetMin || 60);
      const pct = goal > 0 ? Math.min(100, Math.round((mins / goal) * 100)) : 0;
      const bTasks = todayTasks.filter((t) => t.blockId === blk.id);
      const dimmed = day.mvdActive && !blk.mvdEssential && bTasks.every((t) => !t.mvd);

      return `
        <div class="block-card" style="${dimmed ? 'opacity:0.65;' : ''}">
          <div class="block-head">
            <div class="block-identity">
              <div class="cat-icon-box" style="background:${hexWithAlpha(blk.color, 0.14)};color:${blk.color};">
                ${icon(blk.icon || 'layers', 'icon')}
              </div>
              <div class="stack-sm" style="gap:1px;min-width:0;">
                <h3 class="block-name">${esc(blk.name)}</h3>
                <span class="block-meta">
                  ${formatMinutes(mins)} / ${formatMinutes(goal)}${blk.startTime ? ` · ${esc(blk.startTime)}` : ''}${blk.mvdEssential && day.mvdActive ? ' · MVD Core' : ''}
                </span>
              </div>
            </div>
            <div class="row-wrap" style="gap:6px;flex-shrink:0;">
              <button type="button" class="btn btn-sm btn-soft" data-action="start-block-timer" data-block-id="${blk.id}" title="Start focus timer">
                ${icon('play', 'icon-sm')} Focus
              </button>
              <button type="button" class="icon-btn icon-btn-sm" data-action="open-add-task" data-block-id="${blk.id}" aria-label="Add task to ${esc(blk.name)}">
                ${icon('plus', 'icon-sm')}
              </button>
            </div>
          </div>

          <div class="progress-track">
            <div class="progress-fill" style="width:${pct}%;background:${blk.color};"></div>
          </div>

          ${bTasks.length ? `
            <div class="task-list">
              ${bTasks.map((t) => renderTaskRow(t, catMap)).join('')}
            </div>
          ` : `
            <div class="row-between" style="padding-top:2px;">
              <span class="xs muted">No tasks lined up here yet.</span>
              <button type="button" class="btn btn-xs btn-ghost" data-action="open-add-task" data-block-id="${blk.id}">+ Add task</button>
            </div>
          `}
        </div>
      `;
    }).join('');

    const orphanTasks = todayTasks.filter((t) => !visibleBlocks.some((b) => b.id === t.blockId));
    const orphanCard = orphanTasks.length ? `
      <div class="block-card">
        <div class="block-head">
          <h3 class="block-name">General Priority Tasks</h3>
          <button type="button" class="btn btn-xs btn-ghost" data-action="open-add-task">+ Add</button>
        </div>
        <div class="task-list">${orphanTasks.map((t) => renderTaskRow(t, catMap)).join('')}</div>
      </div>
    ` : '';

    blocksHtml = `
      <section class="stack">
        <div class="row-between">
          <h2 class="section-heading">${esc(labels.blockSection)}</h2>
          <button type="button" class="btn btn-xs btn-secondary" data-action="open-add-task">${icon('plus', 'icon-sm')} Add Task</button>
        </div>
        ${blockCards || `<div class="card empty-state"><p>Add a daily focus block inside Customize.</p><button type="button" class="btn btn-sm btn-primary" data-action="goto-tab" data-tab="customize">Open Customize</button></div>`}
        ${orphanCard}
      </section>
    `;
  }

  // Consume-to-Practice Guardrail
  let guardrailHtml = '';
  if (mods.guardrail) {
    const g = computeGuardrailStats(profile, today);
    const isMin = g.unit === 'minutes';
    const unitSuffix = isMin ? 'm' : '';
    const capPct = g.maxCap > 0 ? Math.min(100, Math.round((g.todayConsumed / g.maxCap) * 100)) : 0;
    const gateStatus = g.overCap
      ? `<span class="chip chip-danger">Cap exceeded</span>`
      : g.pendingGate > 0
      ? `<span class="chip chip-warm">${g.pendingGate}${unitSuffix} ${esc(labels.produceLabel)} owed</span>`
      : g.todayConsumed > 0
      ? `<span class="chip chip-good">Gate balanced</span>`
      : `<span class="chip">Ready</span>`;

    const recentEntries = (g.entries || []).slice(-4).reverse();

    guardrailHtml = `
      <section class="card stack">
        <div class="card-head" style="margin-bottom:4px;">
          <div class="card-title-group">
            <h2 class="card-title">${icon('scale', 'icon-sm')} ${esc(labels.consumeLabel)} → ${esc(labels.produceLabel)}</h2>
            <p class="card-subtitle">${esc(labels.ratioHint)}</p>
          </div>
          ${gateStatus}
        </div>

        <div class="grid-2">
          <div class="card-subtle stack-sm">
            <div class="row-between">
              <span class="xs bold muted">${esc(labels.consumeLabel)} Today</span>
              <span class="small bold tabular">${g.todayConsumed}${unitSuffix} / ${g.maxCap}${unitSuffix} cap</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${capPct}%;background:${g.overCap ? 'var(--danger)' : g.atOrOverCap ? 'var(--warm)' : 'var(--accent)'};"></div>
            </div>
          </div>
          <div class="card-subtle stack-sm">
            <div class="row-between">
              <span class="xs bold muted">${esc(labels.produceLabel)} Today</span>
              <span class="small bold tabular">${g.todayProduced}${unitSuffix} / ${g.requiredProduce}${unitSuffix} req.</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${g.requiredProduce > 0 ? Math.min(100, Math.round((g.todayProduced / g.requiredProduce) * 100)) : g.todayProduced > 0 ? 100 : 0}%;background:var(--good);"></div>
            </div>
          </div>
        </div>

        <div class="row-wrap">
          <button type="button" class="btn btn-sm btn-secondary" data-action="open-guardrail-log" data-kind="consume" ${g.atOrOverCap && profile.rules.guardrailStrictCap ? 'title="Cap reached"' : ''}>
            ${icon('plus', 'icon-sm')} Log ${esc(labels.consumeLabel)}
          </button>
          <button type="button" class="btn btn-sm btn-primary" data-action="open-guardrail-log" data-kind="produce">
            ${icon('check', 'icon-sm')} Log ${esc(labels.produceLabel)}
          </button>
        </div>

        ${recentEntries.length ? `
          <div class="inline-list" style="border-top:1px solid var(--border);margin-top:2px;">
            ${recentEntries.map((e) => `
              <div class="inline-list-row">
                <div class="stack-sm" style="gap:2px;min-width:0;flex:1;">
                  <div class="row-wrap" style="gap:6px;">
                    <span class="chip ${e.type === 'produce' ? 'chip-good' : 'chip-info'}" style="padding:2px 8px;font-size:11px;">
                      ${e.type === 'produce' ? esc(labels.produceLabel) : esc(e.category || labels.consumeLabel)}
                    </span>
                    <span class="small bold" style="word-break:break-word;">${esc(e.title)}</span>
                  </div>
                  ${e.takeawayNote ? `<span class="xs muted">Takeaway: ${esc(e.takeawayNote)}</span>` : ''}
                </div>
                <div class="row-wrap" style="gap:6px;flex-shrink:0;">
                  <span class="xs muted tabular">${e.minutes ? formatMinutes(e.minutes) : '1×'}</span>
                  ${e.type === 'consume' && profile.features?.showTakeawayCheckbox ? `
                    <button type="button" class="btn btn-xs ${e.takeawayDone ? 'btn-soft' : 'btn-secondary'}" data-action="toggle-takeaway" data-entry-id="${e.id}" data-date="${today}">
                      ${icon('check', 'icon-sm')} ${e.takeawayDone ? 'Actioned' : '1 Takeaway'}
                    </button>
                  ` : ''}
                </div>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </section>
    `;
  }

  // Habits & Non-Negotiables
  const habitsHtml = (profile.habits || []).length ? `
    <section class="stack">
      <div class="row-between">
        <h2 class="section-heading">${esc(labels.habitSection)}</h2>
        <span class="xs muted tabular">${habitsDone} / ${profile.habits.length} done</span>
      </div>
      <div class="habit-grid">
        ${profile.habits.map((h) => {
          const done = Boolean(day.habitDone[h.id]);
          return `
            <button type="button" class="habit-tile ${done ? 'done' : ''}" data-action="toggle-habit" data-habit-id="${h.id}">
              <span class="check-btn ${done ? 'checked' : ''}" aria-hidden="true">${icon('check', 'icon-sm')}</span>
              <span class="habit-text">
                <span class="habit-name">${esc(h.name)}</span>
                <span class="habit-slot">${h.slot ? `${esc(h.slot)}` : 'Anytime'}${h.mvdEssential ? ' · MVD' : ''}</span>
              </span>
              <span style="color:${h.color || 'var(--accent)'};">${icon(h.icon || 'check', 'icon-sm')}</span>
            </button>
          `;
        }).join('')}
      </div>
    </section>
  ` : '';

  // Due Recall mini-strip
  let recallMini = '';
  if (mods.recall) {
    const due = getDueRecallCards(profile, today).due;
    if (due.length > 0) {
      recallMini = `
        <div class="advisor-item" style="flex-wrap:nowrap;align-items:center;gap:10px;">
          <div class="row-wrap" style="gap:8px;min-width:0;flex:1;">
            <span class="chip chip-accent">${icon('brain', 'icon-sm')} ${due.length} due</span>
            <span class="small bold" style="line-height:1.3;">${esc(labels.recall)} ready (2 min)</span>
          </div>
          <button type="button" class="btn btn-sm btn-soft" style="flex-shrink:0;" data-action="goto-tab" data-tab="recall">Review</button>
        </div>
      `;
    }
  }

  // Capped Activity Timers (Podcasts, Tech/AI, Screen Time, etc.)
  const cappedItems = mods.budget ? (profile.budget || []).filter((b) => b.isCapped) : [];
  const capDayType = isWeekend(today) ? 'weekend' : 'weekday';
  const capsHtml = cappedItems.length ? `
    <section class="card stack">
      <div class="card-head" style="margin-bottom:2px;">
        <div class="card-title-group">
          <h2 class="card-title">${icon('clock', 'icon-sm')} Activity Time Caps (${capDayType === 'weekend' ? 'Weekend' : 'Weekday'})</h2>
          <p class="card-subtitle">Start a live countdown timer to keep capped habits intentional.</p>
        </div>
      </div>
      <div class="grid-2">
        ${cappedItems.map((item) => {
          const capMin = Math.round(Number(capDayType === 'weekend' ? item.weekendHours : item.weekdayHours || 0) * 60);
          const usedMin = Number(day.capMinutes[item.id] || 0);
          const leftMin = Math.max(0, capMin - usedMin);
          const pct = capMin > 0 ? Math.min(100, Math.round((usedMin / capMin) * 100)) : 0;
          return `
            <div class="card-subtle stack-sm">
              <div class="row-between">
                <div class="row-wrap" style="gap:8px;min-width:0;">
                  <span style="color:${item.color};">${icon(item.icon || 'clock', 'icon-sm')}</span>
                  <span class="small bold">${esc(item.name)}</span>
                </div>
                <span class="xs bold tabular ${usedMin > capMin ? '' : 'muted'}" style="${usedMin > capMin ? 'color:var(--danger);' : ''}">
                  ${formatMinutes(usedMin)} / ${formatMinutes(capMin)}
                </span>
              </div>
              <div class="progress-track">
                <div class="progress-fill" style="width:${pct}%;background:${usedMin >= capMin ? 'var(--danger)' : item.color};"></div>
              </div>
              <div class="row-between">
                <span class="xs muted">${leftMin > 0 ? `${formatMinutes(leftMin)} left today` : 'Cap reached'}</span>
                <button type="button" class="btn btn-xs btn-secondary" data-action="start-cap-timer" data-budget-id="${item.id}" data-minutes="${Math.max(5, leftMin || 15)}">
                  ${icon('play', 'icon-sm')} Start Cap
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </section>
  ` : '';

  const allOff = !mods.blocks && !mods.guardrail && !mods.recall && !(profile.habits || []).length && !cappedItems.length;

  return `
    <div class="today-hero view-enter">
      ${metricsHtml}
      ${energyHtml}
      ${rolloverHtml}
      ${testLockBanner}
      ${recallMini}
      ${blocksHtml}
      ${guardrailHtml}
      ${habitsHtml}
      ${capsHtml}
      ${allOff ? `
        <div class="card empty-state">
          ${icon('sliders', 'icon-lg')}
          <h3>Your Today screen is completely blank</h3>
          <p>Toggle on Daily Blocks, Guardrails, Habits, or Time Caps inside Customize to build your ideal layout.</p>
          <button type="button" class="btn btn-primary" data-action="goto-tab" data-tab="customize">Open Customize</button>
        </div>
      ` : ''}
    </div>
  `;
}

function renderTaskRow(task, catMap) {
  const cat = catMap[task.categoryId];
  return `
    <div class="task-row">
      <button type="button" class="check-btn ${task.done ? 'checked' : ''}" data-action="toggle-task" data-task-id="${task.id}" aria-label="${task.done ? 'Mark incomplete' : 'Mark complete'}">
        ${icon('check', 'icon-sm')}
      </button>
      <div class="task-body">
        <span class="task-title ${task.done ? 'done' : ''}">${esc(task.title)}</span>
        <div class="row-wrap" style="gap:6px;">
          ${cat ? `<span class="xs muted" style="display:inline-flex;align-items:center;gap:4px;"><span class="dot" style="background:${cat.color};width:7px;height:7px;"></span>${esc(cat.name)}</span>` : ''}
          ${task.mvd ? `<span class="chip chip-warm" style="padding:1px 7px;font-size:10.5px;">MVD</span>` : ''}
        </div>
      </div>
      <button type="button" class="icon-btn icon-btn-sm muted" data-action="delete-task" data-task-id="${task.id}" aria-label="Delete task">
        ${icon('trash', 'icon-sm')}
      </button>
    </div>
  `;
}

export function renderTrackersView(profile, uiState) {
  const labels = profile.labels;
  const statuses = labels.trackerStatuses || ['Not Started', 'In Progress', 'Needs Practice', 'Done'];
  const catMap = Object.fromEntries((profile.categories || []).map((c) => [c.id, c]));
  const filterTier = uiState.trackerTier || 'all';
  const filterCat = uiState.trackerCat || 'all';
  const filterStatus = uiState.trackerStatus || 'all';
  const stats = computeBridgeStats(profile);
  const today = todayKey();

  // 80/20 Bridge split (for JEE + Boards or anyone with showBridgeSplit enabled)
  const bridgeHtml = profile.features?.showBridgeSplit ? `
    <div class="card stack">
      <div class="card-head" style="margin-bottom:4px;">
        <div class="card-title-group">
          <h2 class="card-title">80 / 20 Focus Split</h2>
          <p class="card-subtitle">Keep 80% effort on ${esc(labels.primaryGroup)} while steadily clearing ${esc(labels.secondaryGroup)}.</p>
        </div>
      </div>
      <div class="grid-2">
        ${renderDonutMeter(stats.primary.avgProgress, 'var(--accent)', labels.primaryGroup, `${stats.primary.done}/${stats.primary.total} done · ${stats.primary.pending} pending`)}
        ${renderDonutMeter(stats.secondary.avgProgress, 'var(--warm)', labels.secondaryGroup, `${stats.secondary.done} done · ${stats.secondary.needsPractice} needs practice · ${stats.secondary.pending} pending`)}
      </div>
    </div>
  ` : '';

  // Exam Countdowns (Boards / JEE when enabled)
  const countdownsHtml = profile.features?.showExamCountdowns && (profile.examCountdowns || []).length ? `
    <div class="grid-2">
      ${profile.examCountdowns.map((ex) => {
        const left = daysBetween(today, ex.date);
        return `
          <div class="card-subtle row-between">
            <div class="stack-sm" style="gap:2px;">
              <span class="bold small">${esc(ex.title)}</span>
              <span class="xs muted">${formatShortDate(ex.date)}</span>
            </div>
            <span class="chip" style="background:${hexWithAlpha(ex.color, 0.14)};color:${ex.color};font-size:13px;">
              ${left > 0 ? `${left}d left` : left === 0 ? 'Today' : 'Done'}
            </span>
          </div>
        `;
      }).join('')}
    </div>
  ` : '';

  // 3-Phase Roadmap (JEE / Custom)
  const roadmapHtml = profile.features?.showRoadmap && (profile.roadmap || []).length ? `
    <section class="card stack">
      <div class="card-head" style="margin-bottom:4px;">
        <div class="card-title-group">
          <h2 class="card-title">${icon('flag', 'icon-sm')} ${esc(labels.roadmapTitle)}</h2>
          <p class="card-subtitle">Tap any phase to update progress.</p>
        </div>
      </div>
      <div class="grid-3">
        ${profile.roadmap.map((ph) => `
          <button type="button" class="card-subtle stack-sm" style="text-align:left;" data-action="edit-phase" data-phase-id="${ph.id}">
            <div class="row-between" style="width:100%;">
              <span class="xs bold muted">${esc(ph.window)}</span>
              <span class="chip ${ph.status === 'active' ? 'chip-accent' : ph.status === 'done' ? 'chip-good' : ''}" style="font-size:11px;padding:2px 8px;">${esc(ph.status)}</span>
            </div>
            <span class="bold small">${esc(ph.title)}</span>
            <span class="xs muted" style="line-height:1.35;">${esc(ph.goal)}</span>
            <div class="progress-track" style="margin-top:4px;">
              <div class="progress-fill" style="width:${Number(ph.progress || 0)}%;"></div>
            </div>
            <span class="xs muted tabular">${Number(ph.progress || 0)}% complete</span>
          </button>
        `).join('')}
      </div>
    </section>
  ` : '';

  // Filter items
  let items = [...(profile.trackerItems || [])];
  if (filterTier !== 'all') items = items.filter((i) => (filterTier === 'secondary' ? i.tier === 'secondary' : i.tier !== 'secondary'));
  if (filterCat !== 'all') items = items.filter((i) => i.categoryId === filterCat);
  if (filterStatus !== 'all') items = items.filter((i) => i.status === filterStatus);

  const listHtml = `
    <section class="card stack">
      <div class="card-head" style="margin-bottom:2px;">
        <div class="card-title-group">
          <h2 class="card-title">${esc(labels.trackers)} (${items.length})</h2>
          <p class="card-subtitle">Tap status to cycle, or edit details and start a practice timer.</p>
        </div>
        <button type="button" class="btn btn-sm btn-primary" data-action="open-add-tracker">
          ${icon('plus', 'icon-sm')} Add ${esc(labels.trackerUnit)}
        </button>
      </div>

      <div class="filter-bar">
        <button type="button" class="filter-chip ${filterTier === 'all' ? 'active' : ''}" data-action="set-tracker-tier" data-tier="all">All</button>
        <button type="button" class="filter-chip ${filterTier === 'primary' ? 'active' : ''}" data-action="set-tracker-tier" data-tier="primary">${esc(labels.primaryGroup)}</button>
        <button type="button" class="filter-chip ${filterTier === 'secondary' ? 'active' : ''}" data-action="set-tracker-tier" data-tier="secondary">${esc(labels.secondaryGroup)}</button>
      </div>

      <div class="filter-bar">
        <button type="button" class="filter-chip ${filterStatus === 'all' ? 'active' : ''}" data-action="set-tracker-status" data-status="all">All Status</button>
        ${statuses.map((st) => `
          <button type="button" class="filter-chip ${filterStatus === st ? 'active' : ''}" data-action="set-tracker-status" data-status="${esc(st)}">${esc(st)}</button>
        `).join('')}
      </div>

      ${(profile.categories || []).length > 1 ? `
        <div class="filter-bar">
          <button type="button" class="filter-chip ${filterCat === 'all' ? 'active' : ''}" data-action="set-tracker-cat" data-cat="all">All Categories</button>
          ${profile.categories.map((c) => `
            <button type="button" class="filter-chip ${filterCat === c.id ? 'active' : ''}" data-action="set-tracker-cat" data-cat="${c.id}">
              ${esc(c.name)}
            </button>
          `).join('')}
        </div>
      ` : ''}

      <div class="stack-sm">
        ${items.length ? items.map((it) => {
          const cat = catMap[it.categoryId];
          const statusIdx = statuses.indexOf(it.status);
          const chipCls = statusIdx === 3 ? 'chip-good' : statusIdx === 2 ? 'chip-warm' : statusIdx === 1 ? 'chip-info' : '';
          return `
            <div class="tracker-row">
              <div class="row-between" style="flex-wrap:wrap;gap:8px;">
                <div class="stack-sm" style="gap:3px;min-width:0;flex:1;">
                  <div class="row-wrap" style="gap:7px;">
                    ${cat ? `<span class="dot" style="background:${cat.color};"></span>` : ''}
                    <span class="bold" style="font-size:14.5px;">${esc(it.title)}</span>
                  </div>
                  <div class="row-wrap" style="gap:8px;">
                    ${cat ? `<span class="xs muted">${esc(cat.name)}</span>` : ''}
                    <span class="xs muted">${it.tier === 'secondary' ? esc(labels.secondaryGroup) : esc(labels.primaryGroup)}</span>
                    ${it.practiceMin ? `<span class="xs muted tabular">${formatMinutes(it.practiceMin)} logged</span>` : ''}
                  </div>
                </div>
                <div class="row-wrap" style="gap:6px;">
                  <button type="button" class="chip ${chipCls}" style="min-height:34px;cursor:pointer;" data-action="cycle-tracker-status" data-tracker-id="${it.id}" title="Tap to cycle status">
                    ${esc(it.status)}
                  </button>
                  <button type="button" class="icon-btn icon-btn-sm" data-action="start-tracker-timer" data-tracker-id="${it.id}" aria-label="Start practice timer">
                    ${icon('play', 'icon-sm')}
                  </button>
                  <button type="button" class="icon-btn icon-btn-sm" data-action="edit-tracker" data-tracker-id="${it.id}" aria-label="Edit item">
                    ${icon('edit', 'icon-sm')}
                  </button>
                </div>
              </div>
              <div class="progress-track">
                <div class="progress-fill" style="width:${Number(it.progress || 0)}%;background:${cat?.color || 'var(--accent)'};"></div>
              </div>
              ${it.notes ? `<span class="xs muted">${esc(it.notes)}</span>` : ''}
            </div>
          `;
        }).join('') : `
          <div class="empty-state">
            ${icon('target', 'icon-lg')}
            <h3>Nothing matches this view</h3>
            <p>Add your first ${esc(labels.trackerUnit.toLowerCase())} or clear your filters.</p>
            <button type="button" class="btn btn-sm btn-primary" data-action="open-add-tracker">+ Add ${esc(labels.trackerUnit)}</button>
          </div>
        `}
      </div>
    </section>
  `;

  // Sample Paper & Answer-Writing Tracker (Boards Only or enabled)
  let samplePapersHtml = '';
  if (profile.features?.showSamplePapers) {
    const papers = profile.samplePapers || [];
    samplePapersHtml = `
      <section class="card stack">
        <div class="card-head" style="margin-bottom:2px;">
          <div class="card-title-group">
            <h2 class="card-title">${icon('clipboard', 'icon-sm')} Sample Papers & Answer Writing</h2>
            <p class="card-subtitle">Track timed full papers and marking-scheme presentation checks.</p>
          </div>
          <button type="button" class="btn btn-sm btn-secondary" data-action="open-add-paper">${icon('plus', 'icon-sm')} Add Paper</button>
        </div>
        <div class="inline-list">
          ${papers.length ? papers.map((sp) => {
            const subj = catMap[sp.subjectId];
            return `
              <div class="inline-list-row">
                <div class="stack-sm" style="gap:2px;flex:1;min-width:0;">
                  <span class="bold small">${esc(sp.title)}</span>
                  <span class="xs muted">${subj ? `${esc(subj.name)} · ` : ''}${sp.date ? formatShortDate(sp.date) : ''}${sp.notes ? ` · ${esc(sp.notes)}` : ''}</span>
                </div>
                <div class="row-wrap" style="gap:6px;">
                  <span class="chip ${sp.status === 'Checked' ? 'chip-good' : 'chip-info'}">${sp.score ? `${sp.score}/${sp.total}` : esc(sp.status)}</span>
                  <button type="button" class="icon-btn icon-btn-sm muted" data-action="delete-paper" data-paper-id="${sp.id}" aria-label="Delete paper">${icon('trash', 'icon-sm')}</button>
                </div>
              </div>
            `;
          }).join('') : `<p class="small muted">No sample papers added yet.</p>`}
        </div>
      </section>
    `;
  }

  // Curated Consumption & Takeaway Log (Non-Student Lifestyle or any profile with takeaway checkboxes!)
  let consumptionHtml = '';
  if (profile.features?.showTakeawayCheckbox && profile.modules.guardrail) {
    const allEntries = [];
    for (const [dk, dl] of Object.entries(profile.dailyLogs || {})) {
      for (const e of dl.guardrail?.entries || []) {
        allEntries.push({ ...e, dateKey: dk });
      }
    }
    allEntries.sort((a, b) => (b.ts || 0) - (a.ts || 0));

    consumptionHtml = `
      <section class="card stack">
        <div class="card-head" style="margin-bottom:2px;">
          <div class="card-title-group">
            <h2 class="card-title">${icon('headphones', 'icon-sm')} Curated Consumption & Takeaways</h2>
            <p class="card-subtitle">Podcasts, books, Tech/AI & tutorials paired with 1 concrete action checkbox.</p>
          </div>
          <button type="button" class="btn btn-sm btn-secondary" data-action="open-guardrail-log" data-kind="consume">${icon('plus', 'icon-sm')} Log Media</button>
        </div>
        <div class="inline-list">
          ${allEntries.length ? allEntries.slice(0, 12).map((e) => `
            <div class="inline-list-row">
              <div class="stack-sm" style="gap:3px;flex:1;min-width:0;">
                <div class="row-wrap" style="gap:6px;">
                  <span class="chip ${e.type === 'produce' ? 'chip-good' : 'chip-info'}" style="font-size:11px;padding:2px 8px;">${esc(e.category || (e.type === 'produce' ? labels.produceLabel : labels.consumeLabel))}</span>
                  <span class="small bold">${esc(e.title)}</span>
                </div>
                <span class="xs muted">${formatShortDate(e.dateKey)}${e.minutes ? ` · ${formatMinutes(e.minutes)}` : ''}${e.takeawayNote ? ` · ${esc(e.takeawayNote)}` : ''}</span>
              </div>
              ${e.type === 'consume' ? `
                <button type="button" class="btn btn-xs ${e.takeawayDone ? 'btn-soft' : 'btn-secondary'}" data-action="toggle-takeaway" data-entry-id="${e.id}" data-date="${e.dateKey}">
                  ${icon('check', 'icon-sm')} ${e.takeawayDone ? 'Done' : '1 Takeaway'}
                </button>
              ` : `<span class="chip chip-good" style="font-size:11px;">Action</span>`}
            </div>
          `).join('') : `<p class="small muted">Log a podcast, book, or tutorial to attach a 1-sentence action takeaway.</p>`}
        </div>
      </section>
    `;
  }

  return `
    <div class="stack view-enter" style="gap:16px;">
      ${countdownsHtml}
      ${bridgeHtml}
      ${listHtml}
      ${consumptionHtml}
      ${samplePapersHtml}
      ${roadmapHtml}
    </div>
  `;
}

export function renderLogsView(profile) {
  const labels = profile.labels;
  const catMap = Object.fromEntries((profile.categories || []).map((c) => [c.id, c]));
  const today = todayKey();
  const lock = getTestLockStatus(profile, today);
  const logs = [...(profile.logs || [])].sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const avgScorePct = logs.filter((l) => l.total > 0).length
    ? Math.round(
        logs.filter((l) => l.total > 0).reduce((s, l) => s + (Number(l.score || 0) / Number(l.total || 1)) * 100, 0) /
        logs.filter((l) => l.total > 0).length
      )
    : 0;

  // Tag breakdown
  const tagCounts = {};
  for (const l of logs) {
    if (l.errorTag) tagCounts[l.errorTag] = (tagCounts[l.errorTag] || 0) + 1;
  }
  const tagEntries = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]);

  return `
    <div class="stack view-enter" style="gap:16px;">
      ${lock ? `
        <div class="card row-between" style="flex-wrap:wrap;gap:12px;">
          <div class="stack-sm" style="gap:2px;">
            <span class="chip ${lock.inLockWindow ? 'chip-warm' : 'chip-accent'}">${icon('calendar', 'icon-sm')} ${lock.cycle}-Day Flexible Test-Lock</span>
            <span class="bold" style="font-size:17px;">${lock.daysLeft > 0 ? `${lock.daysLeft} days until next test (${formatShortDate(lock.nextDate)})` : lock.daysLeft === 0 ? 'Test day is today' : `Past due (${formatShortDate(lock.nextDate)})`}</span>
            <span class="xs muted">${lock.inLockWindow ? 'Focus on revision, recall queue & error log zeroing.' : 'Tap to shift date anytime without breaking your cycle.'}</span>
          </div>
          <div class="row-wrap">
            <input type="date" class="input" style="min-height:40px;width:auto;" value="${esc(lock.nextDate)}" data-action="set-testlock-date" aria-label="Next Test-Lock date">
            <button type="button" class="btn btn-sm btn-secondary" data-action="roll-testlock">+${lock.cycle}d</button>
          </div>
        </div>
      ` : ''}

      <div class="hero-metrics">
        <div class="metric-tile">
          <span class="metric-label">${icon('clipboard', 'icon-sm')} Entries</span>
          <span class="metric-value">${logs.length}</span>
          <span class="metric-sub">${esc(labels.logTitle)}</span>
        </div>
        <div class="metric-tile">
          <span class="metric-label">${icon('target', 'icon-sm')} Avg Score</span>
          <span class="metric-value">${logs.some((l) => l.total > 0) ? `${avgScorePct}%` : '—'}</span>
          <span class="metric-sub">Across scored logs</span>
        </div>
        <div class="metric-tile">
          <span class="metric-label">${icon('info', 'icon-sm')} Top Tag</span>
          <span class="metric-value" style="font-size:15px;">${tagEntries[0] ? esc(tagEntries[0][0]) : 'None yet'}</span>
          <span class="metric-sub">${esc(labels.mistakeTitle)}</span>
        </div>
      </div>

      ${tagEntries.length ? `
        <div class="card stack-sm">
          <h2 class="card-title">${esc(labels.mistakeTitle)} Breakdown</h2>
          <div class="row-wrap" style="margin-top:6px;">
            ${tagEntries.map(([tag, count]) => `<span class="chip chip-warm">${esc(tag)}: ${count}</span>`).join('')}
          </div>
        </div>
      ` : ''}

      <section class="card stack">
        <div class="card-head" style="margin-bottom:2px;">
          <div class="card-title-group">
            <h2 class="card-title">${esc(labels.logs)}</h2>
            <p class="card-subtitle">Track scores, accuracy, and key ${esc(labels.mistakeTitle.toLowerCase())}.</p>
          </div>
          <button type="button" class="btn btn-sm btn-primary" data-action="open-add-log">${icon('plus', 'icon-sm')} Add Entry</button>
        </div>
        <div class="inline-list">
          ${logs.length ? logs.map((l) => {
            const cat = catMap[l.categoryId];
            return `
              <div class="tracker-row">
                <div class="row-between" style="flex-wrap:wrap;gap:8px;">
                  <div class="stack-sm" style="gap:2px;">
                    <span class="bold" style="font-size:14.5px;">${esc(l.title)}</span>
                    <span class="xs muted">${formatShortDate(l.date)}${cat ? ` · ${esc(cat.name)}` : ''}${l.accuracy ? ` · ${l.accuracy}% accuracy` : ''}</span>
                  </div>
                  <div class="row-wrap" style="gap:6px;">
                    ${l.total > 0 ? `<span class="chip chip-accent tabular">${l.score}/${l.total}</span>` : ''}
                    ${l.errorTag ? `<span class="chip chip-warm">${esc(l.errorTag)}</span>` : ''}
                    <button type="button" class="icon-btn icon-btn-sm muted" data-action="delete-log" data-log-id="${l.id}" aria-label="Delete log">${icon('trash', 'icon-sm')}</button>
                  </div>
                </div>
                ${l.note ? `<p class="small muted" style="margin:0;">${esc(l.note)}</p>` : ''}
              </div>
            `;
          }).join('') : `
            <div class="empty-state">
              ${icon('clipboard', 'icon-lg')}
              <h3>No entries logged yet</h3>
              <p>Record a test, drill, or reflection to spot recurring friction points.</p>
              <button type="button" class="btn btn-sm btn-primary" data-action="open-add-log">+ Log First Entry</button>
            </div>
          `}
        </div>
      </section>
    </div>
  `;
}

export function renderRecallView(profile, uiState) {
  const today = todayKey();
  const labels = profile.labels;
  const intervals = profile.rules?.recallIntervals || [1, 3, 7, 21];
  const queue = getDueRecallCards(profile, today);
  const tab = uiState.recallFilter || 'due';
  const catMap = Object.fromEntries((profile.categories || []).map((c) => [c.id, c]));
  const activeCard = queue.due[0] || null;
  const showAnswer = Boolean(uiState.recallFlipped);

  const listCards = tab === 'due' ? queue.due : tab === 'upcoming' ? queue.upcoming : (profile.recallCards || []);
  const nextMissed = intervals[0] || 1;
  const nextShaky = intervals[Math.min(activeCard?.stage || 0, intervals.length - 1)] || 1;
  const nextGood = intervals[Math.min((activeCard?.stage || 0) + 1, intervals.length - 1)] || 21;

  return `
    <div class="stack view-enter" style="gap:16px;">
      <div class="row-between" style="flex-wrap:wrap;gap:10px;">
        <div class="row-wrap">
          <span class="chip chip-accent">${queue.due.length} due today</span>
          <span class="chip">${queue.upcoming.length} upcoming</span>
          <span class="chip chip-good">${queue.mastered.length} mastered</span>
        </div>
        <button type="button" class="btn btn-sm btn-primary" data-action="open-add-recall">${icon('plus', 'icon-sm')} Add Card</button>
      </div>

      ${activeCard ? `
        <div class="recall-stage">
          <div class="row-between">
            <span class="chip">${catMap[activeCard.categoryId] ? esc(catMap[activeCard.categoryId].name) : esc(labels.recall)}</span>
            <span class="xs muted tabular">Stage ${(activeCard.stage || 0) + 1} · Intervals: +${intervals.join(', +')}d</span>
          </div>
          <h2 class="recall-prompt">${esc(activeCard.prompt)}</h2>
          ${showAnswer ? `
            <div class="recall-answer">${esc(activeCard.answer || 'No note added — mark how confidently you recalled it.')}</div>
            <div class="recall-rating-grid">
              <button type="button" class="btn btn-danger" data-action="rate-recall" data-card-id="${activeCard.id}" data-quality="missed">Missed (+${nextMissed}d)</button>
              <button type="button" class="btn btn-warm" data-action="rate-recall" data-card-id="${activeCard.id}" data-quality="shaky">Shaky (+${nextShaky}d)</button>
              <button type="button" class="btn btn-primary" data-action="rate-recall" data-card-id="${activeCard.id}" data-quality="good">Got It (+${nextGood}d)</button>
            </div>
          ` : `
            <button type="button" class="btn btn-primary" style="width:100%;" data-action="flip-recall">Reveal Answer / Cue</button>
          `}
        </div>
      ` : `
        <div class="card empty-state">
          ${icon('brain', 'icon-lg')}
          <h3>Queue is clear for today</h3>
          <p>Review intervals are set to +${intervals.join(', +')} days. Customize them anytime in Customize.</p>
          <button type="button" class="btn btn-sm btn-secondary" data-action="open-add-recall">+ Add Recall Card</button>
        </div>
      `}

      <section class="card stack">
        <div class="filter-bar">
          <button type="button" class="filter-chip ${tab === 'due' ? 'active' : ''}" data-action="set-recall-filter" data-filter="due">Due (${queue.due.length})</button>
          <button type="button" class="filter-chip ${tab === 'upcoming' ? 'active' : ''}" data-action="set-recall-filter" data-filter="upcoming">Upcoming (${queue.upcoming.length})</button>
          <button type="button" class="filter-chip ${tab === 'all' ? 'active' : ''}" data-action="set-recall-filter" data-filter="all">All (${queue.total})</button>
        </div>
        <div class="inline-list">
          ${listCards.length ? listCards.map((c) => `
            <div class="inline-list-row">
              <div class="stack-sm" style="gap:2px;flex:1;min-width:0;">
                <span class="small bold">${esc(c.prompt)}</span>
                <span class="xs muted">${c.nextDue <= today ? 'Due now' : `Next: ${formatShortDate(c.nextDue)}`} · ${c.reviews || 0} reviews</span>
              </div>
              <button type="button" class="icon-btn icon-btn-sm muted" data-action="delete-recall" data-card-id="${c.id}" aria-label="Delete card">${icon('trash', 'icon-sm')}</button>
            </div>
          `).join('') : `<p class="small muted">No cards in this list.</p>`}
        </div>
      </section>
    </div>
  `;
}

export function renderInsightsView(profile, uiState) {
  const today = todayKey();
  const mods = profile.modules;
  const labels = profile.labels;
  const streak = computeStreak(profile, today);
  const series = getWeeklySeries(profile, today);
  const advisors = computeDriftAdvisors(profile, today);
  const weekFocusTotal = series.reduce((s, d) => s + d.focusMin, 0);
  const weekTasksTotal = series.reduce((s, d) => s + d.tasksDone, 0);
  const budgetType = uiState.budgetViewDay || (isWeekend(today) ? 'weekend' : 'weekday');
  const budgetTotals = computeBudgetTotals(profile, budgetType);
  const deferred = getDeferredTasks(profile);

  const advisorHtml = `
    <section class="card stack">
      <div class="card-head" style="margin-bottom:2px;">
        <div class="card-title-group">
          <h2 class="card-title">${icon('sparkles', 'icon-sm')} Adaptive Weekly Drift Advisor</h2>
          <p class="card-subtitle">1–2 focused nudges based only on your enabled modules.</p>
        </div>
      </div>
      <div class="stack-sm">
        ${advisors.map((n) => `
          <div class="advisor-item tone-${n.tone}">
            <div class="stack-sm" style="gap:2px;flex:1;min-width:200px;">
              <span class="bold small">${esc(n.title)}</span>
              <span class="xs" style="color:var(--ink-secondary);line-height:1.4;">${esc(n.body)}</span>
            </div>
            <button type="button" class="btn btn-sm btn-secondary" data-action="advisor-action" data-advisor="${n.action}">${esc(n.actionLabel)}</button>
          </div>
        `).join('')}
      </div>
    </section>
  `;

  const weeklyChartHtml = `
    <section class="card stack">
      <div class="row-between" style="flex-wrap:wrap;gap:8px;">
        <div class="card-title-group">
          <h2 class="card-title">${icon('chart', 'icon-sm')} 7-Day Rhythm</h2>
          <p class="card-subtitle">${formatMinutes(weekFocusTotal)} focused · ${weekTasksTotal} tasks completed</p>
        </div>
        <span class="chip chip-warm">MVD ${profile.rules.mvdMinutes}m line</span>
      </div>
      ${renderWeeklyFocusChart(series, profile.rules.mvdMinutes || 30)}
    </section>
  `;

  let guardrailSplitHtml = '';
  if (mods.guardrail) {
    const g = computeGuardrailStats(profile, today);
    const isMin = g.unit === 'minutes';
    guardrailSplitHtml = `
      <section class="card stack-sm">
        <h2 class="card-title">${icon('scale', 'icon-sm')} 7-Day Input vs. Action Balance</h2>
        <p class="card-subtitle">Keep active ${esc(labels.produceLabel.toLowerCase())} ahead of passive ${esc(labels.consumeLabel.toLowerCase())}.</p>
        <div style="margin-top:8px;">
          ${renderSplitBar(
            isMin ? g.weekConsumedMin : g.weekConsumed,
            isMin ? g.weekProducedMin : g.weekProduced,
            `${labels.consumeLabel}${isMin ? ' (m)' : ''}`,
            `${labels.produceLabel}${isMin ? ' (m)' : ''}`
          )}
        </div>
      </section>
    `;
  }

  let budgetHtml = '';
  if (mods.budget && (profile.budget || []).length) {
    budgetHtml = `
      <section class="card stack">
        <div class="row-between" style="flex-wrap:wrap;gap:8px;">
          <div class="card-title-group">
            <h2 class="card-title">${icon('clock', 'icon-sm')} 24-Hour Lifestyle Budget</h2>
            <p class="card-subtitle">${budgetTotals.over ? `${Math.abs(budgetTotals.remaining)}h over 24h` : `${budgetTotals.remaining}h unallocated buffer`} · Total ${budgetTotals.total}h</p>
          </div>
          <div class="filter-bar">
            <button type="button" class="filter-chip ${budgetType === 'weekday' ? 'active' : ''}" data-action="set-budget-view" data-daytype="weekday">Weekday</button>
            <button type="button" class="filter-chip ${budgetType === 'weekend' ? 'active' : ''}" data-action="set-budget-view" data-daytype="weekend">Weekend</button>
          </div>
        </div>
        ${renderStackedBudgetBar(profile.budget, budgetType)}
        <div class="legend-grid">
          ${profile.budget.map((it) => `
            <div class="legend-item">
              <span class="legend-left"><span class="dot" style="background:${it.color};"></span><span class="small">${esc(it.name)}${it.isCapped ? ' · Cap' : ''}</span></span>
              <span class="xs bold tabular">${formatHours(budgetType === 'weekend' ? it.weekendHours : it.weekdayHours)}</span>
            </div>
          `).join('')}
        </div>
      </section>
    `;
  }

  const badgesHtml = `
    <section class="card stack">
      <div class="row-between">
        <div class="card-title-group">
          <h2 class="card-title">${icon('award', 'icon-sm')} Streaks & Milestones</h2>
          <p class="card-subtitle">Current: ${streak.current}d · Best: ${streak.longest}d · ${streak.earnedCount}/${streak.badges.length} unlocked</p>
        </div>
      </div>
      <div class="badge-grid">
        ${streak.badges.map((b) => `
          <div class="badge-tile ${b.earned ? 'earned' : ''}">
            <div class="cat-icon-box" style="width:32px;height:32px;background:${hexWithAlpha(b.color, 0.14)};color:${b.color};">
              ${icon(b.icon, 'icon-sm')}
            </div>
            <span class="small bold">${esc(b.label)}</span>
            <span class="xs muted" style="line-height:1.3;">${esc(b.desc)}</span>
          </div>
        `).join('')}
      </div>
    </section>
  `;

  const resetDayName = DAY_NAMES_FULL[Number(profile.rules?.weeklyResetDay ?? 0)] || 'Sunday';
  const resetHtml = `
    <div class="card-subtle row-between" style="flex-wrap:wrap;gap:10px;">
      <div class="stack-sm" style="gap:2px;">
        <span class="bold small">Weekly Reset Day: ${esc(resetDayName)}</span>
        <span class="xs muted">${deferred.length} deferred task${deferred.length === 1 ? '' : 's'} waiting for reset review.</span>
      </div>
      ${deferred.length ? `<button type="button" class="btn btn-sm btn-secondary" data-action="pull-deferred">Pull to Today</button>` : `<span class="chip chip-good">Reset Queue Clean</span>`}
    </div>
  `;

  return `
    <div class="stack view-enter" style="gap:16px;">
      ${advisorHtml}
      ${weeklyChartHtml}
      ${guardrailSplitHtml}
      ${budgetHtml}
      ${badgesHtml}
      ${resetHtml}
    </div>
  `;
}
