// Optional OpenJarvis HTTP API connector (per-device config; tokens never leave this browser).
// Connects to the user's own OpenJarvis server (/health, /v1/models, /v1/chat/completions).

import { todayKey, formatMinutes } from './constants.js';
import {
  computeStreak,
  getBlockTotalMinutes,
  getTasksForDate,
  computeGuardrailStats,
  getDueRecallCards,
  computeDriftAdvisors,
} from './engine.js';

const JARVIS_CFG_KEY = 'productive_registry_jarvis_cfg';

export function getJarvisConfig() {
  const defaults = {
    enabled: false,
    endpoint: 'http://localhost:8000',
    model: '',
    apiKey: '',
  };
  try {
    const raw = localStorage.getItem(JARVIS_CFG_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return { ...defaults, ...(parsed && typeof parsed === 'object' ? parsed : {}) };
  } catch {
    return defaults;
  }
}

export function saveJarvisConfig(partial) {
  const next = { ...getJarvisConfig(), ...partial };
  next.endpoint = String(next.endpoint || 'http://localhost:8000').trim().replace(/\/+$/, '');
  try {
    localStorage.setItem(JARVIS_CFG_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

function authHeaders(cfg) {
  const headers = { 'Content-Type': 'application/json' };
  if (cfg.apiKey && cfg.apiKey.trim()) {
    headers.Authorization = `Bearer ${cfg.apiKey.trim()}`;
  }
  return headers;
}

function explainFetchError(err, endpoint) {
  const isHttpsPage = typeof window !== 'undefined' && window.location.protocol === 'https:';
  const isHttpEndpoint = /^http:\/\//i.test(endpoint || '');
  const isLocal = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(endpoint || '');
  if (isHttpsPage && isHttpEndpoint && !isLocal) {
    return 'Blocked by browser mixed-content rules: from an HTTPS site, use an HTTPS tunnel URL (e.g. Cloudflare Tunnel or Tailscale) for your OpenJarvis server.';
  }
  return `Could not reach ${endpoint}. Ensure OpenJarvis is running with CORS enabled for this site origin (or use an HTTPS tunnel on mobile).`;
}

export async function testJarvisConnection(overrideCfg = null) {
  const cfg = overrideCfg ? { ...getJarvisConfig(), ...overrideCfg } : getJarvisConfig();
  const base = String(cfg.endpoint || 'http://localhost:8000').trim().replace(/\/+$/, '');
  try {
    const healthRes = await fetch(`${base}/health`, { method: 'GET', headers: authHeaders(cfg) });
    if (!healthRes.ok) {
      return { ok: false, error: `Health check returned HTTP ${healthRes.status}.`, models: [] };
    }
    let models = [];
    try {
      const modRes = await fetch(`${base}/v1/models`, { method: 'GET', headers: authHeaders(cfg) });
      if (modRes.ok) {
        const data = await modRes.json();
        const list = Array.isArray(data?.data) ? data.data : Array.isArray(data?.models) ? data.models : [];
        models = list.map((m) => (typeof m === 'string' ? m : m?.id || m?.name)).filter(Boolean);
      }
    } catch {
      // models list is optional
    }
    return { ok: true, models, endpoint: base };
  } catch (err) {
    return { ok: false, error: explainFetchError(err, base), models: [] };
  }
}

export function buildProfileContextSummary(profile, store) {
  if (!profile) return 'No active profile.';
  const today = todayKey();
  const day = store.ensureDailyLog(profile, today);
  const streak = computeStreak(profile, today);
  const blockMin = getBlockTotalMinutes(profile, today);
  const tasks = getTasksForDate(profile, today);
  const doneTasks = tasks.filter((t) => t.done).length;
  const lines = [
    `Profile: ${profile.name} (${profile.presetId})`,
    `Date: ${today}`,
    `Streak: ${streak.current}d (best ${streak.longest}d, MVD active: ${day.mvdActive ? 'yes' : 'no'}, energy: ${day.energy || 'unset'})`,
    `Focus logged today: ${formatMinutes(blockMin)} (MVD floor: ${formatMinutes(profile.rules?.mvdMinutes || 20)})`,
    `Tasks today (${doneTasks}/${tasks.length} done): ${tasks.slice(0, 8).map((t) => `${t.done ? '[x]' : '[ ]'} ${t.title}`).join('; ') || 'none'}`,
  ];

  if (profile.modules?.guardrail) {
    const g = computeGuardrailStats(profile, today);
    lines.push(
      `Guardrail (${profile.labels.consumeLabel} -> ${profile.labels.produceLabel}): consumed ${g.todayConsumed}/${g.maxCap}, produced ${g.todayProduced}/${g.requiredProduce} required (unit: ${g.unit})`
    );
  }
  if (profile.modules?.recall) {
    const r = getDueRecallCards(profile, today);
    lines.push(`Recall queue: ${r.due.length} due today, ${r.total} total`);
  }
  if ((profile.habits || []).length) {
    const hDone = profile.habits.filter((h) => day.habitDone?.[h.id]).length;
    lines.push(`Habits: ${hDone}/${profile.habits.length} done (${profile.habits.map((h) => `${day.habitDone?.[h.id] ? '[x]' : '[ ]'} ${h.name}`).join(', ')})`);
  }
  const nudges = computeDriftAdvisors(profile, today);
  if (nudges.length) {
    lines.push(`Drift notes: ${nudges.map((n) => `${n.title}: ${n.body}`).join(' | ')}`);
  }
  return lines.join('\n');
}

export async function askJarvis(userPrompt, profile, store) {
  const cfg = getJarvisConfig();
  const base = String(cfg.endpoint || 'http://localhost:8000').trim().replace(/\/+$/, '');
  const context = buildProfileContextSummary(profile, store);
  const systemPrompt = [
    'You are a calm, concise personal coach integrated with Productive Registry.',
    'Adapt strictly to the user’s profile mode (never mention school/exam/JEE terms for non-student lifestyle profiles).',
    'Give concrete, practical, 2-4 sentence advice grounded in the user’s live snapshot below.',
    '',
    'LIVE SNAPSHOT:',
    context,
  ].join('\n');

  const body = {
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.4,
  };
  if (cfg.model && cfg.model.trim()) {
    body.model = cfg.model.trim();
  }

  try {
    const res = await fetch(`${base}/v1/chat/completions`, {
      method: 'POST',
      headers: authHeaders(cfg),
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      return { ok: false, error: `OpenJarvis returned HTTP ${res.status}. Check your endpoint, model name, or token.` };
    }
    const data = await res.json();
    const reply = data?.choices?.[0]?.message?.content || data?.message?.content || '';
    if (!reply) return { ok: false, error: 'OpenJarvis returned an empty reply.' };
    return { ok: true, reply };
  } catch (err) {
    return { ok: false, error: explainFetchError(err, base) };
  }
}
