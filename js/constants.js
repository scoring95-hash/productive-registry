// Core constants, date utilities, color palette, and crisp minimalist SVG icons

export const STORAGE_KEY = 'productive_registry_v2';
export const SCHEMA_VERSION = 2;

export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const DAY_NAMES_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const COLOR_PALETTE = [
  { id: 'emerald', hex: '#0f6a56', label: 'Emerald' },
  { id: 'teal', hex: '#147a87', label: 'Teal' },
  { id: 'slate', hex: '#3e5466', label: 'Slate Blue' },
  { id: 'cobalt', hex: '#2856a3', label: 'Cobalt' },
  { id: 'amber', hex: '#c77d19', label: 'Amber' },
  { id: 'terracotta', hex: '#b84c35', label: 'Terracotta' },
  { id: 'olive', hex: '#5f7430', label: 'Olive' },
  { id: 'plum', hex: '#7a4557', label: 'Berry' },
  { id: 'graphite', hex: '#4f5a57', label: 'Graphite' },
];

export const MODULE_META = [
  {
    key: 'blocks',
    title: 'Daily Block Planner',
    desc: '1 to 6 flexible daily focus blocks — no rigid hourly timetable.',
    icon: 'layers',
  },
  {
    key: 'trackers',
    title: 'Trackers',
    desc: 'Adapts label automatically (Syllabus, Homework, Skills & Projects, or Habits).',
    icon: 'target',
  },
  {
    key: 'guardrail',
    title: 'Consume-to-Practice Guardrail',
    desc: 'Ratio rule & daily cap linking input (lecture, class, podcast) to output.',
    icon: 'scale',
  },
  {
    key: 'logs',
    title: 'Tests & Error / Practice Log',
    desc: 'Score tracker, optional test-lock cycle, and mistake or reflection log.',
    icon: 'clipboard',
  },
  {
    key: 'recall',
    title: 'Spaced-Repetition Recall Queue',
    desc: 'Auto-scheduled quick review cards (+1, +3, +7, +21 days or custom).',
    icon: 'brain',
  },
  {
    key: 'budget',
    title: '24-Hour Lifestyle & Time-Budget',
    desc: 'Non-negotiables like Sleep, Gym, Podcasts, Tech/AI with weekday/weekend caps.',
    icon: 'clock',
  },
  {
    key: 'insights',
    title: 'Weekly Analytics & Drift Advisor',
    desc: 'Calm 7-day trends, streak stats, and 1–2 concise optimization nudges.',
    icon: 'chart',
  },
];

export const ICON_PATHS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M9.5 20v-6h5v6"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12.5 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/>',
  scale: '<path d="M12 3v18"/><path d="M5 7h14"/><path d="m5 7-3 7h6l-3-7Z"/><path d="m19 7-3 7h6l-3-7Z"/><path d="M8 21h8"/>',
  clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.8a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1V4"/><path d="M8.5 10h7"/><path d="M8.5 14h7"/><path d="M8.5 18h4"/>',
  brain: '<path d="M9.5 4A3.5 3.5 0 0 0 6 7.5c0 .3.04.6.11.88A3.5 3.5 0 0 0 4 11.6a3.5 3.5 0 0 0 1.4 2.8A3.5 3.5 0 0 0 8.5 20H12V4H9.5Z"/><path d="M14.5 4A3.5 3.5 0 0 1 18 7.5c0 .3-.04.6-.11.88A3.5 3.5 0 0 1 20 11.6a3.5 3.5 0 0 1-1.4 2.8A3.5 3.5 0 0 1 15.5 20H12V4h2.5Z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  chart: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/>',
  sliders: '<path d="M4 7h9"/><path d="M17 7h3"/><circle cx="15" cy="7" r="2"/><path d="M4 17h3"/><path d="M11 17h9"/><circle cx="9" cy="17" r="2"/><path d="M4 12h11"/><circle cx="17" cy="12" r="2"/><path d="M19 12h1"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  play: '<polygon points="7,5 19,12 7,19" fill="currentColor" stroke="none"/>',
  pause: '<rect x="6.5" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="13.5" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor" stroke="none"/>',
  rotate: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  flame: '<path d="M12 22c4 0 7-3 7-7 0-4.2-3.5-7.4-4.5-10.5-1.2 1.8-2 3.2-2.2 4.4C10.5 7 9.6 5.2 9.4 2.5 6.8 5.2 5 9 5 15c0 4 3 7 7 7Z"/>',
  bolt: '<path d="M13 2 4.5 13H11l-1 9 8.5-11H12l1-9Z"/>',
  leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  moon: '<path d="M12 3a6.5 6.5 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  eye: '<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="2.8"/>',
  download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/>',
  upload: '<path d="M12 15V3"/><path d="m7 8 5-5 5 5"/><path d="M5 20h14"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 8.5-3 8.5h18S18 15 18 8Z"/><path d="M13.73 20.5a2 2 0 0 1-3.46 0"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.7a3.2 3.2 0 0 1 0 6.3"/><path d="M18 14a5.5 5.5 0 0 1 3.5 5.5"/>',
  trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v6"/><path d="M14 11v6"/>',
  edit: '<path d="m14.5 5.5 4 4"/><path d="M4 20h4l10.5-10.5-4-4L4 16v4Z"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5Z"/><path d="M6.5 19H20"/>',
  headphones: '<path d="M3 14v-2a9 9 0 0 1 18 0v2"/><rect x="3" y="13" width="4" height="7" rx="1.5"/><rect x="17" y="13" width="4" height="7" rx="1.5"/>',
  dumbbell: '<path d="M6 8v8"/><path d="M18 8v8"/><path d="M3.5 10v4"/><path d="M20.5 10v4"/><path d="M6 12h12"/>',
  code: '<path d="m8 9-4 3 4 3"/><path d="m16 9 4 3-4 3"/><path d="m14 5-4 14"/>',
  star: '<path d="m12 3 2.8 5.6 6.2.9-4.5 4.4 1 6.1L12 17l-5.5 3 1-6.1L3 9.5l6.2-.9L12 3Z"/>',
  award: '<circle cx="12" cy="8.5" r="5.5"/><path d="M8.5 13.5 7 21l5-2.6L17 21l-1.5-7.5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M8 3v4"/><path d="M16 3v4"/><path d="M3.5 10h17"/>',
  chevronRight: '<path d="m9 6 6 6-6 6"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  arrowRight: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  shield: '<path d="M12 2.5 4.5 5.8v5.7c0 4.6 3.1 8.6 7.5 10 4.4-1.4 7.5-5.4 7.5-10V5.8L12 2.5Z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  sparkles: '<path d="M12 3v3"/><path d="M12 18v3"/><path d="M3 12h3"/><path d="M18 12h3"/><path d="m5.6 5.6 2.1 2.1"/><path d="m16.3 16.3 2.1 2.1"/><path d="m18.4 5.6-2.1 2.1"/><path d="m7.7 16.3-2.1 2.1"/><circle cx="12" cy="12" r="2.2"/>',
  smartphone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2"/><path d="M11 18.5h2"/>',
  share: '<path d="M12 14V3"/><path d="m8 7 4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
  wifiOff: '<path d="M2 8.5a15.5 15.5 0 0 1 20 0"/><path d="M5 12.5a10.5 10.5 0 0 1 14 0"/><path d="M8.5 16a5.5 5.5 0 0 1 7 0"/><path d="M3 3l18 18"/><circle cx="12" cy="19.2" r="1" fill="currentColor" stroke="none"/>',
  compass: '<circle cx="12" cy="12" r="9"/><polygon points="10,10 16,8 14,14 8,16"/>',
  music: '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3.5 12h17"/><path d="M12 3a13.5 13.5 0 0 1 0 18"/><path d="M12 3a13.5 13.5 0 0 0 0 18"/>',
  coffee: '<path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9Z"/><path d="M16 10h2a2.5 2.5 0 0 1 0 5h-2"/><path d="M8 3v3"/><path d="M12 3v3"/>',
  flag: '<path d="M5 21V4h11l-2 4.5L16 13H5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="7.8" r=".8" fill="currentColor" stroke="none"/>',
  menu: '<path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/>',
  more: '<circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
};

export const PICKER_ICONS = [
  'book', 'code', 'dumbbell', 'headphones', 'music', 'globe', 'target', 'layers',
  'brain', 'flame', 'leaf', 'star', 'coffee', 'clock', 'compass', 'flag', 'bolt', 'clipboard',
];

export function icon(name, cls = 'icon') {
  const body = ICON_PATHS[name] || ICON_PATHS.target;
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(key) {
  const [y, m, d] = String(key).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

export function addDays(key, delta) {
  const dt = parseDateKey(key);
  dt.setDate(dt.getDate() + Number(delta || 0));
  return todayKey(dt);
}

export function daysBetween(fromKey, toKey) {
  const a = parseDateKey(fromKey);
  const b = parseDateKey(toKey);
  return Math.round((b - a) / 86400000);
}

export function isWeekend(key = todayKey()) {
  const day = parseDateKey(key).getDay();
  return day === 0 || day === 6;
}

export function formatShortDate(key) {
  const dt = parseDateKey(key);
  return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatFullDate(key) {
  const dt = parseDateKey(key);
  return dt.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

export function formatMinutes(mins) {
  const n = Math.max(0, Math.round(Number(mins) || 0));
  if (n < 60) return `${n}m`;
  const h = Math.floor(n / 60);
  const m = n % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function formatHours(hrs) {
  const n = Number(hrs) || 0;
  return Number.isInteger(n) ? `${n}h` : `${n.toFixed(1).replace(/\.0$/, '')}h`;
}

export function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export function hexWithAlpha(hex, alpha = 0.14) {
  const clean = String(hex || '#0f6a56').replace('#', '');
  if (clean.length !== 6) return `rgba(15, 106, 86, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function safeColor(hex) {
  return /^#[0-9a-fA-F]{6}$/.test(hex || '') ? hex : '#0f6a56';
}
