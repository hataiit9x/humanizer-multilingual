"""Run against a fresh dist/ built with package_skill.py."""

import argparse
import json
from pathlib import Path
import subprocess
import sys
import tarfile
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
PACKAGE = json.loads((ROOT / "package.json").read_text("utf-8"))
NAME = PACKAGE["name"]


def check_zip(tmp):
    with zipfile.ZipFile(DIST / f"{NAME}.zip") as archive:
        assert all(path.startswith(NAME + "/") for path in archive.namelist())
        archive.extractall(tmp)
    skill = tmp / NAME
    manifest = json.loads((skill / "manifest.json").read_text("utf-8"))
    assert manifest["version"] == PACKAGE["version"]
    assert f"name: {NAME}\n" in (skill / "SKILL.md").read_text("utf-8")
    assert f"${NAME} " in (skill / "agents/openai.yaml").read_text("utf-8")
    assert len(list((skill / "licenses").glob("LICENSE*"))) >= 3

    def run(script, *args, status=0):
        result = subprocess.run(
            [sys.executable, "-I", "-B", f"scripts/{script}.py", *args],
            cwd=skill, capture_output=True, timeout=20,
        )
        assert result.returncode == status, (args, result.stderr, result.stdout[:200])
        return result.stdout

    for code, profile in manifest["languages"].items():
        if profile["scanner"] == "scripts/style.py":
            print(NAME, run("style", code, "--self-test").decode().strip())
    assert b"46." in run("patterns", "46")
    (tmp / "before.md").write_text("Hẹn lúc 15:00.", encoding="utf-8")
    (tmp / "after.md").write_text("Hẹn lúc 18:00.", encoding="utf-8")
    json.loads(run("scan", "../before.md", "--json"))
    assert b"18:00" in run("check_facts", "../before.md", "../after.md", status=1)


def check_tarball():
    target = DIST / f"{NAME}-{PACKAGE['version']}.tgz"
    with tarfile.open(target) as tar, zipfile.ZipFile(DIST / f"{NAME}.zip") as archive:
        expected = {"package/skills/" + f for f in archive.namelist()}
        expected.update("package/" + f for f in [
            "bin/install.mjs", "bin/transaction.mjs", "package.json", "LICENSE", "README.md"
        ])
        actual = set(tar.getnames())
        assert actual == expected, (actual - expected, expected - actual)
        assert json.load(tar.extractfile("package/package.json")) == PACKAGE
        assert tar.getmember("package/bin/install.mjs").mode & 0o111
        for name in expected - {"package/package.json"}:
            assert tar.getmember(name).isfile()
            assert tar.extractfile(name).read() == (ROOT / name.removeprefix("package/")).read_bytes()
    print(target.name, "contents verified")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--tarball", action="store_true")
    options = parser.parse_args()
    with tempfile.TemporaryDirectory() as directory:
        check_zip(Path(directory))
    if options.tarball:
        check_tarball()
