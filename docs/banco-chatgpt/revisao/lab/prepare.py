"""Generate the SQL instruction plan to run on two actual local engines."""
import argparse
import hashlib
import json
import re
import sqlite3
from pathlib import Path

HERE = Path(__file__).resolve().parent
REV = HERE.parent
HIST = REV.parent / "historico" / "pacote-2026-11-14" / "sql"
PLAN = [
    (HIST, "001_baseline.sql"), (HIST, "002_schema_evolution.sql"), (HIST, "004_rebuild_schema.sql"),
    (HIST, "005_hardening_post_comparison.sql"), (REV / "sql", "006_integridade.sql"),
    (REV / "sql", "007_rebuild_grade_room.sql"), (REV / "sql", "008_guards_evolucao.sql"),
    (HIST, "003_extension_spacestudy.sql"),
]
WRAPPERS = {"BEGIN IMMEDIATE;", "COMMIT;", "PRAGMA FOREIGN_KEYS = ON;", "PRAGMA FOREIGN_KEY_CHECK;"}


def split_sql(text):
    current = ""
    text = re.sub(r"(?m)^\s*--[^\n]*", "", text)
    for char in text:
        current += char
        if char == ";" and sqlite3.complete_statement(current):
            statement = current.strip()
            current = ""
            keyword = re.sub(r"(?m)^\s*--[^\n]*", "", statement).strip().upper()
            if keyword not in WRAPPERS:
                yield statement
    if re.sub(r"--[^\n]*", "", current).strip():
        raise ValueError("Trailing incomplete instruction")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    plan = []
    for root, filename in PLAN:
        content = (root / filename).read_bytes()
        plan.append({
            "id": filename[:3],
            "name": filename,
            "sha256": hashlib.sha256(content).hexdigest(),
            "statements": list(split_sql(content.decode("utf-8"))),
        })
    args.output.write_text(json.dumps(plan, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    main()
