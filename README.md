# Productive Registry

A universal, modular **website** for daily discipline, routines, and goal tracking—built so anyone can use it in any browser, from Class 5–9 learners and Board/JEE aspirants to non-students building daily habits and skills.

## Features

- **Website-First with Cross-Device Cloud Sync:** Sign in with **Google** to sync profiles, routines, habits, recall queues, logs, and theme preferences in real time across phone, tablet, and laptop—plus full **JSON Export / Import** (single profile or full multi-profile backup). Static shell assets are cached silently via Service Worker (`sw.js`) for reliable loads without intrusive install popups.
- **Zero-Friction Browser Experience:** Explore all 5 presets before signing in, then sign in with Google when you launch to save and sync your data.
- **5 Smart Onboarding Presets** (switchable anytime without losing data):
  1. **JEE / Competitive + Class 12 Boards** — PCM + English + PE, PW lecture cap (max 2/day) + Same-Day DPP gate, 3-Block routine, 80/20 Class 12 vs. Class 11 Bridge tracker, 3-Phase year roadmap, 14-day flexible Test-Lock, Error Log, Gym (4–6 PM), Sleep (8–9 hrs), and Tech/AI cap.
  2. **Boards Only (Class 10 or 11–12)** — NCERT chapter tracker, sample papers & answer-writing tracker, revision queue, and exam countdowns.
  3. **Junior Student (Class 5–9)** — Friendly homework checklist, reading/practice blocks, and encouraging streak badges.
  4. **Pure Discipline & Lifestyle (Non-Student)** — Zero school/exam jargon. Daily routine blocks, skills & projects, curated consumption & takeaway checkboxes (Podcasts, Books, Tech/AI, tutorials), habits & gym, and Minimum Viable Day (MVD) protection.
  5. **Blank / Build From Scratch** — Starts clean so you toggle on only what you need.
- **Extreme Modularity (`Customize` tab):** Toggle any module ON/OFF (disabled modules vanish from the navigation bar and Today screen), rename tabs/labels/blocks/categories, pick custom colors & icons, edit the 24-hour weekday/weekend time budget, and manage **multiple profiles** per account.
- **Adaptive Engine:** 1-tap Energy Check-In (`High / Normal / Low`) with MVD streak protection, Smart Auto-Rollover to Today or Weekly Reset Day, Spaced-Repetition Recall Queue (customizable intervals), persistent Pomodoro/Stopwatch/Cap countdown timers, and Adaptive Weekly Drift Advisor nudges.
- **Themes & Notifications:** Light, Dark, and Focus themes, responsive desktop sidebar + sticky mobile bottom bar, slide-up quick-log drawers, and optional local browser notifications.

## Optional OpenJarvis Integration

Productive Registry supports [OpenJarvis](https://github.com/open-jarvis/OpenJarvis) in two ways:

1. **In-App OpenJarvis Coach (Optional):** Enable **Customize → OpenJarvis Local AI Coach**, enter your running OpenJarvis server URL (default `http://localhost:8000`, or an HTTPS tunnel URL on mobile), optional model override, and optional bearer token (stored strictly in your local browser—never synced to the cloud). Click **Test Connection**, then launch **Open AI Coach** (also accessible from Quick Log).
2. **Installable OpenJarvis Skill (`skills/productive-registry/`):** Includes an `agentskills.io`-compliant `SKILL.md` and stdlib Python helper (`scripts/registry_helper.py`) so OpenJarvis can summarize exported JSON backups, list due recall cards, and append new tasks or recall cards into an importable copy:

```bash
python3 skills/productive-registry/scripts/registry_helper.py summary productive-registry-backup.json
python3 skills/productive-registry/scripts/registry_helper.py recall productive-registry-backup.json
```

## Local Development

```bash
npm start
# or
python3 -m http.server 8080
```

Then open `http://localhost:8080`.
