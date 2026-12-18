# Language review

`skills/humanizer-multilingual/SKILL.md` routes by output language. `manifest.json` records the release version and each language's name, support level, entry guide and optional scanner. Load `references/shared/principles.md`, the selected `references/<code>/guide.md` and only the relevant modules. Check `references/shared/fact-checking.md` before sending.

Every guide links to grammar, culture, tone, patterns, examples, scoring and six contexts: business, email, technical, casual, academic and social. Vietnamese adds editing, education, chat and presentation workflows. `licenses/` contains the original notices. `scripts/core/` holds the shared slide reader. Existing command paths remain stable.

From the skill folder, `python -I scripts/style.py zh draft.md` reads UTF-8 locally, masks common non-prose spans and applies the selected language's regex rules. Output is an array such as `[{"id":"zh03","line":1,"text":"值得注意的是","hint":"保留提醒的内容，检查是否需要引导语。"}]`. Lines start at 1. Findings are advisory; invalid arguments, read errors or failed checks exit with status 2.

`python -I scripts/style.py zh --self-test` checks `scripts/languages/zh.json` against `evals/zh/style.json`. Keep rule order stable: each candidate must trigger its own ID only and the control must trigger none. Run separately for en, ja, zh and ko. `evals/vi/evals.json` and `evals/<code>/edit.json` are manual examples, not model accuracy measurements. Python 3.11+ standard library only.

`python package_skill.py` validates versions, guide routes, links, scanner paths and evaluation metadata before producing `dist/humanizer-multilingual.zip` for all nine languages.

## Global response rules

`bin/install.mjs` accepts `install`, `update`, `doctor` and `uninstall`, optional `--agent claude,codex,droid,zcode,devin` and `--dry-run`. It uses `CLAUDE_CONFIG_DIR`, `CODEX_HOME` and Devin's platform directory. `doctor` is read-only. `update` requires a previous installation. A changed rule is placed after YAML frontmatter. Ownership comments distinguish new links and files from pre-existing ones. `uninstall` removes managed rules and owned links but leaves shared files for other consumers.

`bin/transaction.mjs` checks parent directories before the first mutation, saves backups, replaces existing files through same-directory temporary files and runs compensating operations in reverse order on errors. Failures during rollback are reported. This does not guarantee recovery from abrupt power loss. Recognized previous releases are moved to `~/.agents/humanizer-backups/` before switching versions. Customized files need manual review.

## Installation details

From a clone, use `npx skills add . --skill humanizer-multilingual -g` for on-demand use, or `npx --yes . install --dry-run` followed by `npx --yes . install` for global rules. For an offline install, verify the release checksum and run `npx --offline --yes ./humanizer-multilingual-1.0.0.tgz install` beside the downloaded archive.

The installer links each profile to one copy under `~/.agents/skills/`. It edits global `CLAUDE.md` or `AGENTS.md` files, preferring an existing `AGENTS.override.md` for Codex. It backs up changed files beside the originals and skips unchanged files. Project rules are not modified.

For manual installation, extract `humanizer-multilingual.zip` into your agent's skills directory.

From the installed skill directory, run `python -I scripts/scan.py draft.md` for Vietnamese wording or `python -I scripts/check_facts.py before.md after.md` to compare facts. Review the results manually, especially negation, units and deadlines.

## Releases

The public repository is `hataiit9x/humanizer-multilingual`. `.github/workflows/ci.yml` runs the Node installer tests, ZIP builder and Python archive checks on Windows, Ubuntu and macOS. Only a successful matching version tag push triggers publication. See `CONTRIBUTING.md` for local commands.
