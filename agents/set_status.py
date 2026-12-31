#!/usr/bin/env python3
"""Add or update one run in agents/status.json (standard library only).

Example:
  python3 agents/set_status.py --id kidezy-redesign --app Kidezy \
    --goal "Rediseño visual" --agent design-builder --stage build \
    --result running --note "Aplicando cambios del revisor"

Stages: design, build, review, test, done. Results: running, waiting, PASS, FAIL.
The file is public: keep goal and note short, with no secrets or private data.
"""
import argparse
import json
from datetime import datetime, timezone
from pathlib import Path

STAGES = ["design", "build", "review", "test", "done"]
RESULTS = ["running", "waiting", "PASS", "FAIL"]
MAX_RUNS = 20
PATH = Path(__file__).with_name("status.json")

p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
p.add_argument("--id", required=True, help="stable id, e.g. kidezy-redesign")
p.add_argument("--stage", required=True, choices=STAGES)
p.add_argument("--result", default="running", choices=RESULTS)
p.add_argument("--app")
p.add_argument("--goal")
p.add_argument("--agent")
p.add_argument("--note", default="")
args = p.parse_args()

for name in ("goal", "note"):
    value = getattr(args, name) or ""
    if len(value) > 140:
        p.error(f"--{name} is too long ({len(value)} chars, max 140); the page is public, keep it short")

data = json.loads(PATH.read_text(encoding="utf-8")) if PATH.exists() else {"runs": []}
now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
run = next((r for r in data["runs"] if r["id"] == args.id), None)
if run is None:
    if not args.app:
        p.error("--app is required for a new run")
    run = {"id": args.id}
    data["runs"].append(run)

for key in ("app", "goal", "agent"):
    if getattr(args, key):
        run[key] = getattr(args, key)
run.update(stage=args.stage, result=args.result, note=args.note, updated_at=now)

data["runs"] = sorted(data["runs"], key=lambda r: r["updated_at"], reverse=True)[:MAX_RUNS]
data["updated_at"] = now
PATH.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"{args.id}: {args.stage} {args.result}")
