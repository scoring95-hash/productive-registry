// Universal Adaptive & Optimization Engine:
// Energy check-in / MVD protection, Auto-Rollover, Spaced-Repetition Recall,
// Consume-to-Practice Guardrail, 24-Hr Budget, Streaks/Badges & Weekly Drift Advisor.

import { todayKey, addDays, daysBetween, parseDateKey, DAY_NAMES_FULL, isWeekend } from './constants.js';

export function getDayMinutes(profile, dateKey = todayKey()) {
  const log = profile.dailyLogs?.[dateKey];
  if (!log) return 0;
  const blockSum = Object.values(log.blockMinutes || {}).reduce((a, b) => a + (Number(b) || 0), 0);
  const produceMin = Number(log.guardrail?.producedMinutes || 0);
  return Math.max(blockSum, blockSum + 0, produceMin > blockSum ? produceMin : blockSum);
}

export function getBlockTotalMinutes(profile, dateKey = todayKey()) {
  const log = profile.dailyLogs?.[dateKey];
  if (!log) return 0;
  return Object.values(log.blockMinutes || {}).reduce((a, b) => a + (Number(b) || 0), 0);
}

export function getTasksForDate(profile, dateKey = todayKey()) {
  return (profile.tasks || []).filter((t) => t.dueDate === dateKey && !t.deferredToReset);
}

export function getDeferredTasks(profile) {
  return (profile.tasks || []).filter((t) => t.deferredToReset && !t.done);
}

export function getRolloverCandidates(profile, today = todayKey()) {
  if (!profile.features?.autoRollover) return [];
  return (profile.tasks || []).filter(
    (t) => !t.done && !t.deferredToReset && t.dueDate && t.dueDate < today
  );
}

export function isWeeklyResetDay(profile, dateKey = todayKey()) {
  const target = Number(profile.rules?.weeklyResetDay ?? 0);
  return parseDateKey(dateKey).getDay() === target;
}

export function getWeeklyResetLabel(profile) {
  const day = Number(profile.rules?.weeklyResetDay ?? 0);
  return DAY_NAMES_FULL[day] || 'Sunday';
}

export function isDayActive(profile, dateKey) {
  const log = profile.dailyLogs?.[dateKey];
  const blockMins = getBlockTotalMinutes(profile, dateKey);
  const tasksDone = (profile.tasks || []).filter((t) => t.done && t.doneDate === dateKey).length;
  const habitsDone = log ? Object.values(log.habitDone || {}).filter(Boolean).length : 0;
  const produced = Number(log?.guardrail?.produced || 0);
  const producedMins = Number(log?.guardrail?.producedMinutes || 0);
  const mvdThreshold = Number(profile.rules?.mvdMinutes || 20);

  if (log?.mvdCompleted) return { active: true, protected: true, score: 1 };
  if (log?.mvdActive) {
    const essentialHabitsDone = (profile.habits || []).some(
      (h) => h.mvdEssential && log?.habitDone?.[h.id]
    );
    const essentialTaskDone = (profile.tasks || []).some(
      (t) => t.mvd && t.done && t.doneDate === dateKey
    );
    if (blockMins >= mvdThreshold || producedMins >= mvdThreshold || (essentialHabitsDone && (blockMins >= 15 || essentialTaskDone || produced >= 1)) || essentialTaskDone) {
      return { active: true, protected: true, score: 1 };
    }
  }
  const hasRealActivity = blockMins >= 15 || tasksDone >= 1 || habitsDone >= 1 || produced >= 1 || producedMins >= 15;
  return { active: hasRealActivity, protected: false, score: hasRealActivity ? 2 : 0 };
}

export function computeStreak(profile, today = todayKey()) {
  let current = 0;
  let protectedDays = 0;
  // Allow streak to continue from yesterday if user hasn't finished today yet
  const todayStatus = isDayActive(profile, today);
  let cursor = todayStatus.active ? today : addDays(today, -1);

  for (let i = 0; i < 365; i++) {
    const st = isDayActive(profile, cursor);
    if (st.active) {
      current++;
      if (st.protected) protectedDays++;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }

  // Longest streak across all recorded dates
  const keys = Object.keys(profile.dailyLogs || {});
  const taskKeys = (profile.tasks || []).filter((t) => t.doneDate).map((t) => t.doneDate);
  const allDates = [...new Set([...keys, ...taskKeys])].sort();
  let longest = current;
  if (allDates.length) {
    let run = 0;
    let prev = null;
    for (const d of allDates) {
      if (!isDayActive(profile, d).active) {
        run = 0;
        prev = null;
        continue;
      }
      if (prev && daysBetween(prev, d) === 1) {
        run++;
      } else {
        run = 1;
      }
      if (run > longest) longest = run;
      prev = d;
    }
  }

  const totalTasksDone = (profile.tasks || []).filter((t) => t.done).length;
  const totalRecallReviews = (profile.recallCards || []).reduce((a, c) => a + (Number(c.reviews) || 0), 0);
  const completedTrackers = (profile.trackerItems || []).filter((it) => {
    const doneLabel = profile.labels?.trackerStatuses?.[3] || 'Done';
    return it.status === doneLabel || it.progress >= 100;
  }).length;

  const isJunior = Boolean(profile.features?.friendlyBadges);
  const badges = [
    {
      id: 'first_step',
      label: isJunior ? 'First Star' : 'First Entry',
      desc: isJunior ? 'Completed your very first task or win!' : 'Logged your first active day.',
      earned: longest >= 1 || totalTasksDone >= 1,
      icon: 'star',
      color: '#c77d19',
    },
    {
      id: 'streak_3',
      label: isJunior ? '3-Day Spark' : '3-Day Rhythm',
      desc: isJunior ? '3 days in a row — awesome spark!' : 'Kept momentum for 3 consecutive days.',
      earned: longest >= 3,
      icon: 'flame',
      color: '#b84c35',
    },
    {
      id: 'streak_7',
      label: isJunior ? '7-Day Hero' : '7-Day Chain',
      desc: isJunior ? 'A full week of showing up!' : 'Completed a full 7-day consistency week.',
      earned: longest >= 7,
      icon: 'award',
      color: '#0f6a56',
    },
    {
      id: 'mvd_shield',
      label: isJunior ? 'Comeback Champ' : 'MVD Protected',
      desc: isJunior ? 'Kept going even on a low-energy day!' : 'Protected a streak using Minimum Viable Day.',
      earned: protectedDays >= 1 || Object.values(profile.dailyLogs || {}).some((l) => l.mvdActive && l.mvdCompleted),
      icon: 'shield',
      color: '#2856a3',
    },
    {
      id: 'builder',
      label: isJunior ? 'Goal Crusher' : 'Steady Closer',
      desc: isJunior ? 'Finished 3 or more items on your list!' : 'Completed 3+ tracked milestones.',
      earned: completedTrackers >= 3 || totalTasksDone >= 5,
      icon: 'target',
      color: '#147a87',
    },
    {
      id: 'recall_star',
      label: isJunior ? 'Memory Ace' : 'Recall Sharp',
      desc: 'Completed 5+ spaced-repetition reviews.',
      earned: totalRecallReviews >= 5,
      icon: 'brain',
      color: '#7a4557',
    },
  ];

  return {
    current,
    longest,
    protectedDays,
    todayActive: todayStatus.active,
    todayProtected: todayStatus.protected,
    badges,
    earnedCount: badges.filter((b) => b.earned).length,
  };
}

export function computeGuardrailStats(profile, dateKey = todayKey()) {
  const gRule = profile.rules || {};
  const unit = gRule.guardrailUnit === 'minutes' ? 'minutes' : 'count';
  const maxCap = Number(gRule.guardrailMaxDailyConsume || (unit === 'minutes' ? 60 : 2));
  const ratio = Number(gRule.guardrailRatio || (unit === 'minutes' ? 0.5 : 1));
  const log = profile.dailyLogs?.[dateKey]?.guardrail || {
    consumed: 0,
    produced: 0,
    consumedMinutes: 0,
    producedMinutes: 0,
    entries: [],
  };

  const todayConsumed = unit === 'minutes' ? Number(log.consumedMinutes || 0) : Number(log.consumed || 0);
  const todayProduced = unit === 'minutes' ? Number(log.producedMinutes || 0) : Number(log.produced || 0);
  const requiredProduce = unit === 'minutes'
    ? Math.ceil(todayConsumed * ratio)
    : Math.ceil(todayConsumed * ratio);

  const pendingGate = Math.max(0, requiredProduce - todayProduced);
  const atOrOverCap = maxCap > 0 && todayConsumed >= maxCap;
  const overCap = maxCap > 0 && todayConsumed > maxCap;

  // 7-day rolling totals
  let weekConsumed = 0;
  let weekProduced = 0;
  let weekConsumedMin = 0;
  let weekProducedMin = 0;
  let pendingTakeaways = 0;
  for (let i = 0; i < 7; i++) {
    const dk = addDays(dateKey, -i);
    const gl = profile.dailyLogs?.[dk]?.guardrail;
    if (!gl) continue;
    weekConsumed += Number(gl.consumed || 0);
    weekProduced += Number(gl.produced || 0);
    weekConsumedMin += Number(gl.consumedMinutes || 0);
    weekProducedMin += Number(gl.producedMinutes || 0);
    for (const e of gl.entries || []) {
      if (e.type === 'consume' && !e.takeawayDone) pendingTakeaways++;
    }
  }

  return {
    unit,
    maxCap,
    ratio,
    todayConsumed,
    todayProduced,
    requiredProduce,
    pendingGate,
    atOrOverCap,
    overCap,
    weekConsumed,
    weekProduced,
    weekConsumedMin,
    weekProducedMin,
    pendingTakeaways,
    entries: log.entries || [],
  };
}

export function computeBudgetTotals(profile, dayType = null) {
  const type = dayType || (isWeekend() ? 'weekend' : 'weekday');
  const items = profile.budget || [];
  const total = items.reduce(
    (sum, item) => sum + Number(type === 'weekend' ? item.weekendHours : item.weekdayHours || 0),
    0
  );
  return {
    type,
    total: Number(total.toFixed(1)),
    remaining: Number((24 - total).toFixed(1)),
    over: total > 24,
  };
}

export function getDueRecallCards(profile, dateKey = todayKey()) {
  const cards = profile.recallCards || [];
  const due = cards.filter((c) => !c.nextDue || c.nextDue <= dateKey);
  const upcoming = cards.filter((c) => c.nextDue && c.nextDue > dateKey);
  const mastered = cards.filter((c) => Number(c.stage || 0) >= (profile.rules?.recallIntervals?.length || 4));
  return { due, upcoming, mastered, total: cards.length };
}

export function scheduleNextRecall(profile, card, quality, today = todayKey()) {
  const intervals = Array.isArray(profile.rules?.recallIntervals) && profile.rules.recallIntervals.length
    ? [...profile.rules.recallIntervals].sort((a, b) => a - b)
    : [1, 3, 7, 21];

  let stage = Number(card.stage || 0);
  if (quality === 'missed') {
    stage = 0;
  } else if (quality === 'shaky') {
    stage = Math.max(0, stage); // repeat current interval
  } else {
    stage = Math.min(intervals.length, stage + 1);
  }
  const days = quality === 'missed'
    ? intervals[0]
    : intervals[Math.min(stage, intervals.length - 1)] || intervals[intervals.length - 1];

  card.stage = stage;
  card.reviews = Number(card.reviews || 0) + 1;
  card.lastResult = quality;
  card.lastReviewed = today;
  card.nextDue = addDays(today, days);
  return { days, nextDue: card.nextDue };
}

export function computeBridgeStats(profile) {
  const items = profile.trackerItems || [];
  const doneLabel = profile.labels?.trackerStatuses?.[3] || 'Done';
  const practiceLabel = profile.labels?.trackerStatuses?.[2] || 'Needs Practice';
  const progressLabel = profile.labels?.trackerStatuses?.[1] || 'In Progress';

  const primary = items.filter((i) => i.tier !== 'secondary');
  const secondary = items.filter((i) => i.tier === 'secondary');

  const countStatus = (list) => ({
    total: list.length,
    done: list.filter((i) => i.status === doneLabel || i.progress >= 100).length,
    needsPractice: list.filter((i) => i.status === practiceLabel).length,
    inProgress: list.filter((i) => i.status === progressLabel).length,
    pending: list.filter((i) => i.status !== doneLabel && i.status !== practiceLabel && i.status !== progressLabel && i.progress < 100).length,
    avgProgress: list.length
      ? Math.round(list.reduce((s, i) => s + Number(i.progress || (i.status === doneLabel ? 100 : 0)), 0) / list.length)
      : 0,
  });

  return {
    all: countStatus(items),
    primary: countStatus(primary),
    secondary: countStatus(secondary),
  };
}

export function getWeeklySeries(profile, today = todayKey()) {
  const series = [];
  for (let i = 6; i >= 0; i--) {
    const dk = addDays(today, -i);
    const log = profile.dailyLogs?.[dk];
    const focusMin = getBlockTotalMinutes(profile, dk);
    const tasksDone = (profile.tasks || []).filter((t) => t.done && t.doneDate === dk).length;
    const habitsDone = log ? Object.values(log.habitDone || {}).filter(Boolean).length : 0;
    const gl = log?.guardrail || {};
    series.push({
      dateKey: dk,
      label: parseDateKey(dk).toLocaleDateString(undefined, { weekday: 'short' }),
      focusMin,
      tasksDone,
      habitsDone,
      consumed: Number(gl.consumed || 0),
      produced: Number(gl.produced || 0),
      consumedMin: Number(gl.consumedMinutes || 0),
      producedMin: Number(gl.producedMinutes || 0),
      energy: log?.energy || null,
      mvdActive: Boolean(log?.mvdActive),
    });
  }
  return series;
}

export function getTestLockStatus(profile, today = todayKey()) {
  if (!profile.features?.showTestLock) return null;
  const next = profile.rules?.testLockNextDate;
  if (!next) return null;
  const daysLeft = daysBetween(today, next);
  const cycle = Number(profile.rules?.testLockCycleDays || 14);
  return {
    nextDate: next,
    daysLeft,
    cycle,
    inLockWindow: daysLeft >= 0 && daysLeft <= 3,
    overdue: daysLeft < 0,
  };
}

/**
 * Adaptive Weekly Drift Advisor:
 * Inspects ONLY enabled modules and emits 1–2 concise, mode-appropriate nudges.
 */
export function computeDriftAdvisors(profile, today = todayKey()) {
  const mods = profile.modules || {};
  const labels = profile.labels || {};
  const preset = profile.presetId;
  const isNonStudent = preset === 'discipline-lifestyle';
  const nudges = [];

  // 1. Guardrail / Consume-to-Practice imbalance
  if (mods.guardrail) {
    const g = computeGuardrailStats(profile, today);
    const weekInput = g.unit === 'minutes' ? g.weekConsumedMin : g.weekConsumed;
    const weekOutput = g.unit === 'minutes' ? g.weekProducedMin : g.weekProduced;
    const expectedOut = Math.round(weekInput * g.ratio);

    if (g.overCap) {
      nudges.push({
        tone: 'warn',
        title: `${labels.consumeLabel} cap exceeded today`,
        body: isNonStudent
          ? `Pause passive ${labels.consumeLabel.toLowerCase()} for today and convert 1 note into a quick practice rep.`
          : `You passed your daily ${labels.consumeLabel.toLowerCase()} cap (${g.maxCap}). Switch to active ${labels.produceLabel.toLowerCase()} now.`,
        actionLabel: `Log ${labels.produceLabel}`,
        action: 'open-guardrail-produce',
      });
    } else if (weekInput > 0 && weekOutput < expectedOut) {
      nudges.push({
        tone: 'warn',
        title: isNonStudent
          ? 'Passive input outpacing active practice'
          : `${labels.consumeLabel} → ${labels.produceLabel} imbalance`,
        body: isNonStudent
          ? `This week: ${g.weekConsumedMin}m consumed vs ${g.weekProducedMin}m practiced${g.pendingTakeaways ? ` (${g.pendingTakeaways} takeaway${g.pendingTakeaways === 1 ? '' : 's'} unchecked)` : ''}. Close 1 loop before starting another episode.`
          : `7-day balance is ${weekInput} ${g.unit === 'minutes' ? 'min' : ''} ${labels.consumeLabel.toLowerCase()} vs ${weekOutput} ${g.unit === 'minutes' ? 'min' : ''} ${labels.produceLabel.toLowerCase()}. Clear the backlog first.`,
        actionLabel: 'Open Guardrail',
        action: 'goto-today',
      });
    }
  }

  // 2. Recall backlog
  if (mods.recall && nudges.length < 2) {
    const r = getDueRecallCards(profile, today);
    if (r.due.length >= 4) {
      nudges.push({
        tone: 'info',
        title: `${r.due.length} ${labels.recall.toLowerCase()} cards waiting`,
        body: isNonStudent
          ? `A quick 5-minute drill keeps saved takeaways and skill cues usable instead of forgotten.`
          : `Knock out 3 quick reviews in under 5 minutes to keep retention sharp.`,
        actionLabel: `Open ${labels.recall}`,
        action: 'goto-recall',
      });
    }
  }

  // 3. Budget / Cap drift
  if (mods.budget && nudges.length < 2) {
    const bud = computeBudgetTotals(profile);
    if (bud.over) {
      nudges.push({
        tone: 'warn',
        title: `${bud.type === 'weekend' ? 'Weekend' : 'Weekday'} plan exceeds 24h`,
        body: `Your time-budget totals ${bud.total}h (+${Math.abs(bud.remaining)}h over). Trim one buffer in Customize to stay realistic.`,
        actionLabel: 'Tune Budget',
        action: 'goto-customize-budget',
      });
    }
  }

  // 4. Test-lock / Error log nudge (only when enabled!)
  if (mods.logs && profile.features?.showTestLock && nudges.length < 2) {
    const lock = getTestLockStatus(profile, today);
    if (lock && lock.inLockWindow) {
      nudges.push({
        tone: 'info',
        title: `Test-Lock window (${lock.daysLeft}d left)`,
        body: `Freeze new chapters. Focus on your ${labels.mistakeTitle}, quick recall cards, and timed solving.`,
        actionLabel: `Open ${labels.logs}`,
        action: 'goto-logs',
      });
    }
  }

  // 5. Rollover / Energy nudge
  if (mods.blocks && nudges.length < 2) {
    const rollover = getRolloverCandidates(profile, today);
    if (rollover.length >= 3) {
      nudges.push({
        tone: 'info',
        title: `${rollover.length} unfinished tasks ready to sort`,
        body: `Pull just 1 into Today or park the rest for ${getWeeklyResetLabel(profile)}'s reset — keep Today calm.`,
        actionLabel: 'Review Queue',
        action: 'goto-today',
      });
    }
  }

  // 6. Weekly blocks rhythm check
  if (mods.blocks && nudges.length < 2) {
    const series = getWeeklySeries(profile, today);
    const activeDays = series.filter((d) => d.focusMin >= 15 || d.tasksDone > 0 || d.habitsDone > 0).length;
    if (activeDays >= 4) {
      nudges.push({
        tone: 'good',
        title: `Strong ${activeDays}/7 day consistency`,
        body: isNonStudent
          ? `Solid weekly rhythm. Protect your floor on busy days and keep active reps ahead of passive scrolling.`
          : `You kept showing up across ${activeDays} of the last 7 days. Stay steady on your core blocks.`,
        actionLabel: 'View Today',
        action: 'goto-today',
      });
    } else if (nudges.length === 0) {
      nudges.push({
        tone: 'info',
        title: 'Start with your smallest win today',
        body: `Pick one ${labels.mvdLabel} target to spark your next streak — even 15 focused minutes counts.`,
        actionLabel: 'Start Timer',
        action: 'start-quick-timer',
      });
    }
  }

  return nudges.slice(0, 2);
}

export function getEnergyCopy(profile) {
  const isNonStudent = profile.presetId === 'discipline-lifestyle';
  const isJunior = Boolean(profile.features?.friendlyBadges);
  if (isJunior) {
    return {
      high: { label: 'High', hint: 'Ready for a great day & bonus reading!' },
      normal: { label: 'Normal', hint: 'Regular homework + play balance.' },
      low: { label: 'Low', hint: `Easy win day: ${profile.rules.mvdMinutes}m minimum keeps your star streak!` },
    };
  }
  if (isNonStudent) {
    return {
      high: { label: 'High', hint: 'Full routine blocks + deliberate skill stretch.' },
      normal: { label: 'Normal', hint: 'Standard habits, skill reps & capped input.' },
      low: { label: 'Low', hint: `MVD floor active: ${profile.labels.mvdLabel}.` },
    };
  }
  return {
    high: { label: 'High', hint: 'Full block plan + extra active practice.' },
    normal: { label: 'Normal', hint: 'Steady routine & balanced recovery.' },
    low: { label: 'Low', hint: `MVD mode active (${profile.rules.mvdMinutes}m floor) — streak protected.` },
  };
}
