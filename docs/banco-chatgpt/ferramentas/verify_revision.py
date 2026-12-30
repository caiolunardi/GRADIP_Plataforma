"""Verify size and SHA-256 for every tracked payload listed in the revision."""
import hashlib
import json
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "evidencias" / "manifesto-revisao.json"


def main():
    manifest = json.loads(MANIFEST.read_bytes())
    entries = manifest["entries"]
    unique = {entry["path"] for entry in entries}
    if len(entries) != len(unique) or not entries:
        raise ValueError("Invalid entry inventory")
    for entry in entries:
        relative = PurePosixPath(entry["path"])
        if relative.is_absolute() or ".." in relative.parts:
            raise ValueError(f"Unsafe path: {relative}")
        data = ROOT.joinpath(*relative.parts).read_bytes()
        if len(data) != entry["bytes"] or hashlib.sha256(data).hexdigest() != entry["sha256"]:
            raise ValueError(f"Artifact mismatch: {relative}")
    ordered = sorted(entries, key=lambda entry: entry["path"])
    aggregate = "".join(f"{entry['path']} {entry['sha256']}\n" for entry in ordered)
    digest = hashlib.sha256(aggregate.encode("utf-8")).hexdigest()
    if digest != manifest["tree_digest"]:
        raise ValueError("Aggregate integrity mismatch")
    print(json.dumps({"verified": len(entries), "tree_digest": digest}))


if __name__ == "__main__":
    main()
