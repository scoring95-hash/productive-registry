// Lightweight crisp inline SVG data visualizations (zero external chart library needed)

import { esc, formatMinutes, formatHours } from './constants.js';

export function renderWeeklyFocusChart(series, mvdMinutes = 30) {
  const w = 520;
  const h = 190;
  const padL = 38;
  const padR = 14;
  const padT = 18;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const maxVal = Math.max(mvdMinutes * 1.4, ...series.map((d) => d.focusMin), 60);
  const niceMax = Math.ceil(maxVal / 30) * 30;
  const yFor = (val) => padT + plotH - (Math.min(val, niceMax) / niceMax) * plotH;
  const barSlot = plotW / Math.max(series.length, 1);
  const barW = Math.min(36, barSlot * 0.56);

  const mvdY = yFor(mvdMinutes);
  const ticks = [0, Math.round(niceMax / 2), niceMax];

  const grid = ticks
    .map((t) => {
      const y = yFor(t);
      return `
        <line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="var(--border)" stroke-width="1"/>
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="var(--ink-muted)" font-size="10.5" font-family="var(--font-sans)">${t}m</text>
      `;
    })
    .join('');

  const bars = series
    .map((d, i) => {
      const cx = padL + barSlot * i + barSlot / 2;
      const x = cx - barW / 2;
      const barH = d.focusMin > 0 ? Math.max(4, (Math.min(d.focusMin, niceMax) / niceMax) * plotH) : 3;
      const y = padT + plotH - barH;
      const fill = d.focusMin === 0 ? 'var(--surface-subtle)' : d.mvdActive ? 'var(--warm)' : 'var(--accent)';
      return `
        <g>
          <rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="6" fill="${fill}">
            <title>${esc(d.label)}: ${formatMinutes(d.focusMin)} · ${d.tasksDone} tasks done</title>
          </rect>
          ${d.focusMin > 0 ? `<text x="${cx}" y="${y - 5}" text-anchor="middle" fill="var(--ink-secondary)" font-size="10" font-weight="600" font-family="var(--font-sans)">${d.focusMin}</text>` : ''}
          <text x="${cx}" y="${h - 12}" text-anchor="middle" fill="var(--ink-muted)" font-size="11" font-weight="${i === series.length - 1 ? '700' : '500'}" font-family="var(--font-sans)">${esc(d.label)}</text>
        </g>
      `;
    })
    .join('');

  return `
    <div class="chart-box">
      <svg class="chart-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="7-day focus minutes bar chart">
        ${grid}
        <line x1="${padL}" y1="${mvdY}" x2="${w - padR}" y2="${mvdY}" stroke="var(--warm)" stroke-width="1.5" stroke-dasharray="4 4"/>
        <text x="${w - padR}" y="${Math.max(12, mvdY - 5)}" text-anchor="end" fill="var(--warm)" font-size="10" font-weight="600" font-family="var(--font-sans)">MVD ${mvdMinutes}m</text>
        ${bars}
      </svg>
    </div>
  `;
}

export function renderDonutMeter(percent, color = 'var(--accent)', label = '', sub = '') {
  const clamped = Math.max(0, Math.min(100, Math.round(percent || 0)));
  const r = 38;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;
  return `
    <div style="display:flex;align-items:center;gap:14px;">
      <svg width="92" height="92" viewBox="0 0 96 96" role="img" aria-label="${esc(label)} ${clamped} percent">
        <circle cx="48" cy="48" r="${r}" fill="none" stroke="var(--surface-subtle)" stroke-width="9"/>
        <circle cx="48" cy="48" r="${r}" fill="none" stroke="${esc(color)}" stroke-width="9" stroke-linecap="round"
          stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"
          transform="rotate(-90 48 48)"/>
        <text x="48" y="53" text-anchor="middle" fill="var(--ink)" font-size="18" font-weight="700" font-family="var(--font-display)">${clamped}%</text>
      </svg>
      <div class="stack-sm" style="gap:2px;">
        <div class="bold" style="font-size:14.5px;">${esc(label)}</div>
        <div class="small muted">${esc(sub)}</div>
      </div>
    </div>
  `;
}

export function renderStackedBudgetBar(items, dayType = 'weekday') {
  const total = Math.max(
    24,
    items.reduce((s, it) => s + Number(dayType === 'weekend' ? it.weekendHours : it.weekdayHours || 0), 0)
  );
  const segs = items
    .map((it) => {
      const hrs = Number(dayType === 'weekend' ? it.weekendHours : it.weekdayHours || 0);
      if (hrs <= 0) return '';
      const pct = (hrs / total) * 100;
      return `<div class="stacked-seg" style="width:${pct.toFixed(2)}%;background:${esc(it.color)};" title="${esc(it.name)}: ${formatHours(hrs)}"></div>`;
    })
    .join('');
  return `<div class="stacked-bar" role="img" aria-label="24-hour time budget allocation">${segs}</div>`;
}

export function renderSplitBar(leftVal, rightVal, leftLabel, rightLabel, leftColor = 'var(--warm)', rightColor = 'var(--accent)') {
  const total = Math.max(1, leftVal + rightVal);
  const lp = leftVal + rightVal === 0 ? 50 : Math.round((leftVal / total) * 100);
  const rp = 100 - lp;
  return `
    <div class="stack-sm">
      <div class="row-between xs bold">
        <span style="color:${leftColor};">${esc(leftLabel)}: ${leftVal}</span>
        <span style="color:${rightColor};">${esc(rightLabel)}: ${rightVal}</span>
      </div>
      <div class="stacked-bar" style="height:12px;">
        ${leftVal + rightVal === 0
          ? `<div class="stacked-seg" style="width:100%;background:var(--surface-subtle);"></div>`
          : `<div class="stacked-seg" style="width:${lp}%;background:${leftColor};"></div><div class="stacked-seg" style="width:${rp}%;background:${rightColor};"></div>`
        }
      </div>
    </div>
  `;
}
