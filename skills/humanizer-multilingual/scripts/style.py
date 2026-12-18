"""Flag wording for human review. No model, scoring or network access."""

import argparse
import json
import re
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
PROFILES = json.loads((ROOT / "manifest.json").read_text("utf-8"))["languages"]
RULES = {
    code: json.loads((ROOT / "scripts" / "languages" / f"{code}.json").read_text("utf-8"))
    for code, profile in PROFILES.items()
    if profile["scanner"] == "scripts/style.py"
}

PROTECTED = re.compile(r'https?://[^\s<>]+|`[^`]*`|"[^"]*"|“[^”]*”|「[^」]*」|『[^』]*』')


def scan(language, source):
    fence = None
    for number, line in enumerate(source.splitlines(), 1):
        stripped = line.lstrip()
        if fence:
            if re.fullmatch(re.escape(fence) + re.escape(fence[0]) + r"*\s*", stripped):
                fence = None
            continue
        marker = re.match(r"```+|~~~+", stripped)
        if marker:
            fence = marker[0]
            continue
        if stripped.startswith(">"):
            continue
        visible = PROTECTED.sub(lambda m: " " * len(m[0]), line)
        for index, (pattern, hint) in enumerate(RULES[language], 1):
            for match in re.finditer(pattern, visible, re.I):
                yield {"id": f"{language}{index:02}", "line": number,
                       "text": match[0].strip(), "hint": hint}


def check_examples(language):
    cases = ROOT / "evals" / language / "style.json"
    rows = json.loads(cases.read_text("utf-8"))
    expected = {f"{language}{n:02}" for n in range(1, len(RULES[language]) + 1)}
    if len(rows) != len(expected) or {row["id"] for row in rows} != expected:
        raise ValueError(f"{language}: incomplete evaluation cases")
    for row in rows:
        key = row["id"]
        hits = [hit["id"] for hit in scan(language, row["candidate"])]
        if hits != [key] or list(scan(language, row["control"])):
            raise ValueError(f"{key}: check candidate and control")
    return len(rows) * 2


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("language", choices=RULES)
    parser.add_argument("file", nargs="?", type=Path, help="UTF-8 text or Markdown")
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test == bool(args.file):
        parser.error("supply either a file or --self-test")
    try:
        if args.self_test:
            print(f"{args.language}: {check_examples(args.language)} checks passed")
        else:
            results = list(scan(args.language, args.file.read_text("utf-8-sig")))
            sys.stdout.buffer.write((json.dumps(results, ensure_ascii=False) + "\n").encode())
    except (OSError, ValueError) as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()
