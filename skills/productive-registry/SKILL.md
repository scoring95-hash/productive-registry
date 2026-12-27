---
name: productive-registry
description: Read, summarize, and extend Productive Registry JSON backups for daily briefings, MVD streak protection, guardrail checks, and spaced-repetition recall card generation.
---

# Productive Registry Skill for OpenJarvis

Use this skill when the user wants OpenJarvis to analyze their **Productive Registry** backup file (`productive-registry-*.json`), generate a **Morning Digest** briefing, check **Consume-to-Practice** balance, or create new tasks / spaced-repetition recall cards that can be imported straight back into Productive Registry.

## Helper Script

Run `scripts/registry_helper.py` against any JSON file exported from **Productive Registry → Customize → Export Full Backup / Export This Profile**:

```bash
# Summarize active profile(s), today's tasks, due recall cards, and guardrail status
python3 scripts/registry_helper.py summary ~/Downloads/productive-registry-backup.json

# List due spaced-repetition recall cards
python3 scripts/registry_helper.py recall ~/Downloads/productive-registry-backup.json

# Append a new task or recall card into a clean importable JSON copy
python3 scripts/registry_helper.py add-task ~/Downloads/productive-registry-backup.json \
  --title "25-min focused practice rep" --mvd --out /tmp/registry-updated.json

python3 scripts/registry_helper.py add-recall ~/Downloads/productive-registry-backup.json \
  --prompt "Key takeaway from today's session" \
  --answer "Apply it for 15 minutes tomorrow." \
  --out /tmp/registry-updated.json
```

## Coaching Rules

1. **Respect the profile mode (`presetId`):**
   - `discipline-lifestyle`: Never use school, syllabus, chapter, lecture, DPP, or exam language. Focus on routine blocks, skills, habits, and curated media takeaways.
   - `junior-student`: Keep tone warm, encouraging, and low-pressure.
   - `boards-only`: Focus on NCERT chapters, written answers, sample papers, and revision.
   - `jee-boards`: Respect the 2 PW lectures/day cap, Same-Day DPP gate, 80/20 Class 12 vs. Class 11 Bridge split, and 14-day Test-Lock.
2. **Protect streaks on low-energy days:** Highlight the user's Minimum Viable Day (MVD) floor (`rules.mvdMinutes`) instead of piling on overdue tasks.
3. **Import back cleanly:** Always write modifications to a new `--out` JSON file so the user can review and load it via **Productive Registry → Customize → Import JSON (Merge or Replace)**.
