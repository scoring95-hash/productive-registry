# Productive Registry

A universal, modular **website** for daily discipline, routines, and goal tracking—built so anyone can use it in any browser, from Class 5–9 learners and Board/JEE aspirants to non-students building daily habits and skills.

## Features

- **Fast Website with Silent Offline Caching:** All data stays in browser `localStorage` with full **JSON Export / Import** (single profile or full multi-profile backup). Static assets are silently cached via Service Worker (`sw.js`) so the site still loads reliably on flaky or offline connections without intrusive install prompts.
- **Zero-Friction Browser Experience:** No install banners or Home Screen popups—just bookmark and open from any desktop or mobile browser.
- **5 Smart Onboarding Presets** (switchable anytime without losing data):
  1. **JEE / Competitive + Class 12 Boards** — PCM + English + PE, PW lecture cap (max 2/day) + Same-Day DPP gate, 3-Block routine, 80/20 Class 12 vs. Class 11 Bridge tracker, 3-Phase year roadmap, 14-day flexible Test-Lock, Error Log, Gym (4–6 PM), Sleep (8–9 hrs), and Tech/AI cap.
  2. **Boards Only (Class 10 or 11–12)** — NCERT chapter tracker, sample papers & answer-writing tracker, revision queue, and exam countdowns.
  3. **Junior Student (Class 5–9)** — Friendly homework checklist, reading/practice blocks, and encouraging streak badges.
  4. **Pure Discipline & Lifestyle (Non-Student)** — Zero school/exam jargon. Daily routine blocks, skills & projects, curated consumption & takeaway checkboxes (Podcasts, Books, Tech/AI, tutorials), habits & gym, and Minimum Viable Day (MVD) protection.
  5. **Blank / Build From Scratch** — Starts clean so you toggle on only what you need.
- **Extreme Modularity (`Customize` tab):** Toggle any module ON/OFF (disabled modules vanish from the navigation bar and Today screen), rename tabs/labels/blocks/categories, pick custom colors & icons, edit the 24-hour weekday/weekend time budget, and manage **multiple profiles** on one device.
- **Adaptive Engine:** 1-tap Energy Check-In (`High / Normal / Low`) with MVD streak protection, Smart Auto-Rollover to Today or Weekly Reset Day, Spaced-Repetition Recall Queue (customizable intervals), persistent Pomodoro/Stopwatch/Cap countdown timers, and Adaptive Weekly Drift Advisor nudges.
- **Themes & Notifications:** Light, Dark, and Focus themes, responsive desktop sidebar + sticky mobile bottom bar, slide-up quick-log drawers, and optional local browser notifications.

## Privacy & Sharing

Because there is no backend, anyone opening the hosted HTTPS URL gets their own private, fresh copy in their browser's `localStorage`. To share a custom layout template, export a clean profile via **Customize → Export This Profile** (`.json`) and load it via **Import Backup**.

## Hosting

Serve this folder over **HTTPS** so Service Worker offline caching and PWA installation work:

- **GitHub Pages:** Settings → Pages → Source: *Deploy from a branch (`main` / `/ (root)`)*
- **Netlify Drop:** Drag and drop the folder onto `https://app.netlify.com/drop`
- **Cloudflare Pages / Vercel:** Deploy as a static site with no build command and root output directory.

### Local Testing

```bash
python3 -m http.server 8090
```

Then open `http://localhost:8090`.
