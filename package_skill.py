"""Build portable Agent Skills archives with no external dependencies."""

import json
import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parent
NAME = "humanizer-multilingual"
SOURCE = ROOT / "skills" / NAME


def validate():
    manifest = json.loads((SOURCE / "manifest.json").read_text("utf-8"))
    entry = (SOURCE / "SKILL.md").read_text("utf-8")
    package = json.loads((ROOT / "package.json").read_text("utf-8"))
    version = manifest["version"]
    if package["version"] != version or f'  version: "{version}"' not in entry:
        raise ValueError("Package, skill and manifest versions must agree")
    for code, profile in manifest["languages"].items():
        guide = profile["guide"]
        if guide != f"references/{code}/guide.md" or f"]({guide})" not in entry:
            raise ValueError(f"Missing route for {code}")
        if not any((SOURCE / "evals" / code).glob("*.json")):
            raise ValueError(f"Missing evaluations for {code}")
        scanner = profile["scanner"]
        if scanner and not (SOURCE / scanner).is_file():
            raise ValueError(f"Missing scanner: {scanner}")
    cases = json.loads((SOURCE / "evals/vi/evals.json").read_text("utf-8"))
    if cases["skill"] != NAME or cases["version"] != version:
        raise ValueError("Evaluation metadata must match the release")


def build():
    target = ROOT / "dist" / f"{NAME}.zip"
    target.parent.mkdir(exist_ok=True)
    files = {}
    for path in sorted(SOURCE.rglob("*")):
        if not path.is_file() or path.is_symlink():
            continue
        if path.suffix not in {".md", ".py", ".yaml", ".json"} and not path.name.startswith("LICENSE"):
            continue
        relative = path.relative_to(SOURCE).as_posix()
        body = path.read_text(encoding="utf-8")
        if path.suffix == ".md":
            for link in re.findall(r"\]\(([^:)]+\.md)\)", body):
                dest = (path.parent / link).resolve()
                if not dest.is_relative_to(SOURCE) or not dest.is_file():
                    raise ValueError(f"Broken reference: {relative}: {link}")
        files[f"{NAME}/{relative}"] = body.encode()
    with ZipFile(target, "w", ZIP_DEFLATED) as archive:
        for filename, content in files.items():
            archive.writestr(filename, content)
    with ZipFile(target) as archive:
        if archive.testzip() or any(archive.read(k) != v for k, v in files.items()):
            raise ValueError(f"Corrupt archive: {target}")
    print(f"{target.name}: {len(files)} files")


if __name__ == "__main__":
    validate()
    build()
