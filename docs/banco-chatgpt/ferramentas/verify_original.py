"""Check the literal archive and run its original SQLite assertions in a copy."""

import argparse
import hashlib
import json
import os
import shutil
import sqlite3
import subprocess
import sys
import tempfile
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
ORIGINAL = ROOT / "historico" / "pacote-2026-11-14"
FREEZE_DIGEST = "88939999cf6686b435404f5401ba4caf210fceeb030b896889c6d21459ede302"


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def verify(source):
    independent = json.loads((source / "MANIFEST_INDEPENDENTE.json").read_bytes())
    entries = json.loads((ROOT / "evidencias" / "r0-pacote-integral.json").read_bytes())["entries"]
    actual = {p.relative_to(source).as_posix() for p in source.rglob("*") if p.is_file()}
    if actual != {entry["path"] for entry in entries}:
        raise ValueError("Inventory differs from the 36 archived files")
    for entry in entries + independent["entries"]:
        data = (source / entry["path"]).read_bytes()
        if len(data) != entry["bytes"] or sha256(data) != entry["sha256"]:
            raise ValueError(f"Size or hash mismatch: {entry['path']}")
    frozen = sorted(independent["entries"], key=lambda entry: entry["path"])
    canonical = "".join(f"{entry['path']} {entry['sha256']}\n" for entry in frozen)
    aggregate = sha256(canonical.encode("utf-8"))
    if len(entries) != 36 or len(frozen) != 28 or independent["tree_digest"] != aggregate or aggregate != FREEZE_DIGEST:
        raise ValueError("Original freeze digest or entry count differs")
    print(json.dumps({"archive_entries_verified": len(entries), "freeze_entries_verified": len(frozen),
                      "freeze_sha256": aggregate}))


def run_suites(source):
    with tempfile.TemporaryDirectory(prefix="gradip-r0-") as temporary:
        copied = Path(temporary) / "original"
        shutil.copytree(source, copied)
        baseline = copied / "tests" / "run_sqlite.py"
        runner = baseline.read_bytes()
        original = b" tmp.cleanup();return info"
        if runner.count(original) != 1:
            raise ValueError("Unexpected original cleanup")
        # The suite holds its SQLite connection open at cleanup. Windows rejects unlink.
        baseline.write_bytes(runner.replace(original, b" c.close();tmp.cleanup();return info"))
        for script in (baseline, copied / "tests" / "test_hardening_post_comparison.py"):
            subprocess.run([sys.executable, "-X", "utf8", str(script)],
                           check=True, env={**os.environ, "PYTHONDONTWRITEBYTECODE": "1"})
        print(json.dumps({"python": sys.version.split()[0], "sqlite": sqlite3.sqlite_version,
                          "temporary_cleanup_adapter": "close SQLite connection before cleanup"}))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, default=ORIGINAL)
    parser.add_argument("--sqlite", action="store_true")
    args = parser.parse_args()
    verify(args.source)
    if args.sqlite:
        run_suites(args.source)


if __name__ == "__main__":
    main()
