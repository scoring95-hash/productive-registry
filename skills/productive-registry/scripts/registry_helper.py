#!/usr/bin/env python3
"""Stdlib helper for OpenJarvis to summarize and extend Productive Registry JSON backups."""

import argparse
import datetime as dt
import json
import secrets
import sys
from pathlib import Path


def today_key() -> str:
    return dt.date.today().isoformat()


def load_backup(path: Path) -> tuple[dict, str]:
    raw = json.loads(path.read_text(encoding="utf-8"))
    if isinstance(raw.get("profile"), dict):
        return raw, "profile"
    if isinstance(raw.get("data"), dict) and isinstance(raw["data"].get("profiles"), list):
        return raw, "full_backup"
    if isinstance(raw.get("profiles"), list):
        return raw, "raw"
    raise ValueError("Unrecognized Productive Registry JSON backup format.")


def get_profiles(doc: dict, kind: str) -> list[dict]:
    if kind == "profile":
        return [doc["profile"]]
    if kind == "full_backup":
        return doc["data"]["profiles"]
    return doc["profiles"]


def uid(prefix: str) -> str:
    return f"{prefix}_{secrets.token_hex(4)}"


def cmd_summary(args: argparse.Namespace) -> None:
    doc, kind = load_backup(Path(args.file))
    today = today_key()
    for p in get_profiles(doc, kind):
        tasks = [t for t in p.get("tasks", []) if t.get("dueDate") == today and not t.get("deferredToReset")]
        done = sum(1 for t in tasks if t.get("done"))
        day_log = (p.get("dailyLogs") or {}).get(today, {})
        mins = sum(int(v or 0) for v in (day_log.get("blockMinutes") or {}).values())
        due_recall = [c for c in p.get("recallCards", []) if (c.get("nextDue") or "") <= today]
        print(f"=== {p.get('name', 'Profile')} ({p.get('presetId', 'blank')}) ===")
        print(f"Date: {today} | Logged: {mins}m | MVD Floor: {p.get('rules', {}).get('mvdMinutes', 20)}m")
        print(f"Tasks today: {done}/{len(tasks)} done")
        for t in tasks:
            mark = "x" if t.get("done") else " "
            mvd = " [MVD]" if t.get("mvd") else ""
            print(f"  [{mark}] {t.get('title', '')}{mvd}")
        if (p.get("modules") or {}).get("guardrail"):
            g = day_log.get("guardrail") or {}
            lbl = p.get("labels") or {}
            print(
                f"Guardrail ({lbl.get('consumeLabel', 'Input')} -> {lbl.get('produceLabel', 'Action')}): "
                f"consumed={g.get('consumed', 0)} ({g.get('consumedMinutes', 0)}m), "
                f"produced={g.get('produced', 0)} ({g.get('producedMinutes', 0)}m)"
            )
        if (p.get("modules") or {}).get("recall"):
            print(f"Recall due today: {len(due_recall)}")
        print()


def cmd_recall(args: argparse.Namespace) -> None:
    doc, kind = load_backup(Path(args.file))
    today = today_key()
    for p in get_profiles(doc, kind):
        due = [c for c in p.get("recallCards", []) if (c.get("nextDue") or "") <= today]
        print(f"=== {p.get('name', 'Profile')} — Due Recall ({len(due)}) ===")
        for c in due:
            print(f"- Q: {c.get('prompt', '')}")
            if c.get("answer"):
                print(f"  A: {c.get('answer', '')}")


def select_profile(doc: dict, kind: str, name: str | None) -> dict:
    profiles = get_profiles(doc, kind)
    if not profiles:
        raise ValueError("No profiles found in backup.")
    if name:
        for p in profiles:
            if p.get("name", "").lower() == name.lower():
                return p
        raise ValueError(f"Profile '{name}' not found.")
    return profiles[0]


def cmd_add_task(args: argparse.Namespace) -> None:
    doc, kind = load_backup(Path(args.file))
    prof = select_profile(doc, kind, args.profile)
    blocks = prof.get("blocks") or []
    cats = prof.get("categories") or []
    prof.setdefault("tasks", []).append({
        "id": uid("tsk"),
        "title": args.title,
        "blockId": blocks[0]["id"] if blocks else None,
        "categoryId": cats[0]["id"] if cats else None,
        "dueDate": args.date or today_key(),
        "done": False,
        "doneDate": None,
        "mvd": bool(args.mvd),
        "deferredToReset": False,
    })
    out_path = Path(args.out)
    out_path.write_text(json.dumps(doc, indent=2), encoding="utf-8")
    print(f"Added task to '{prof.get('name')}' -> {out_path}")


def cmd_add_recall(args: argparse.Namespace) -> None:
    doc, kind = load_backup(Path(args.file))
    prof = select_profile(doc, kind, args.profile)
    cats = prof.get("categories") or []
    prof.setdefault("recallCards", []).append({
        "id": uid("rc"),
        "prompt": args.prompt,
        "answer": args.answer or "",
        "categoryId": cats[0]["id"] if cats else None,
        "nextDue": args.date or today_key(),
        "stage": 0,
        "reviews": 0,
        "lastResult": None,
    })
    out_path = Path(args.out)
    out_path.write_text(json.dumps(doc, indent=2), encoding="utf-8")
    print(f"Added recall card to '{prof.get('name')}' -> {out_path}")


def main() -> int:
    parser = argparse.ArgumentParser(description="OpenJarvis helper for Productive Registry JSON backups.")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_sum = sub.add_parser("summary", help="Summarize profile status and today's plan")
    p_sum.add_argument("file")
    p_sum.set_defaults(func=cmd_summary)

    p_rec = sub.add_parser("recall", help="List due spaced-repetition recall cards")
    p_rec.add_argument("file")
    p_rec.set_defaults(func=cmd_recall)

    p_task = sub.add_parser("add-task", help="Append a task into an output JSON copy")
    p_task.add_argument("file")
    p_task.add_argument("--title", required=True)
    p_task.add_argument("--profile")
    p_task.add_argument("--date")
    p_task.add_argument("--mvd", action="store_true")
    p_task.add_argument("--out", required=True)
    p_task.set_defaults(func=cmd_add_task)

    p_rc = sub.add_parser("add-recall", help="Append a recall card into an output JSON copy")
    p_rc.add_argument("file")
    p_rc.add_argument("--prompt", required=True)
    p_rc.add_argument("--answer", default="")
    p_rc.add_argument("--profile")
    p_rc.add_argument("--date")
    p_rc.add_argument("--out", required=True)
    p_rc.set_defaults(func=cmd_add_recall)

    args = parser.parse_args()
    try:
        args.func(args)
        return 0
    except Exception as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
