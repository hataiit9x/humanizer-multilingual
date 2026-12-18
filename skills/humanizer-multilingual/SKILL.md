---
name: humanizer-multilingual
description: "Draft, edit or review natural writing while preserving facts and voice. Use for rewrites, translations, messages, reports and presentations in Vietnamese (viết tự nhiên, bớt giọng AI, sửa văn), English, Japanese (自然な文章), Korean (자연스럽게), Chinese (润色), Spanish (redactar), French (reformuler), German (umformulieren) and Portuguese (reescrever)."
license: MIT
metadata:
  version: "1.0.0"
---

# Humanizer

Use paths relative to this skill. Before each response apply [editing principles](references/shared/principles.md). Use the requested output language, otherwise the source language for edits or conversation language for replies. Route mixed-language sections separately.

## Select only the relevant guide

- [Tiếng Việt](references/vi/guide.md) (`vi`)
- [English](references/en/guide.md) (`en`)
- [日本語](references/ja/guide.md) (`ja`)
- [한국어](references/ko/guide.md) (`ko`)
- [中文](references/zh/guide.md) (`zh`)
- [Español](references/es/guide.md) (`es`)
- [Français](references/fr/guide.md) (`fr`)
- [Deutsch](references/de/guide.md) (`de`)
- [Português](references/pt/guide.md) (`pt`)

For regional tags use the base language but retain script, locale and formality. For an unsupported language make conservative edits without claiming native expertise. Read just the relevant context and task files linked from that guide. For reviews use its pattern list; for scores use its scoring guide. Check [facts and constraints](references/shared/fact-checking.md) before returning the result.

## Optional local checks

Use Python 3.11+ on trusted files. For Vietnamese use `python -I scripts/scan.py draft.md` and `python -I scripts/check_facts.py original.md draft.md`. For English, Japanese, Chinese or Korean use `python -I scripts/style.py en draft.md`, replacing `en` with the desired code. Inspect findings in context and use the response language for notes. Without a shell compare manually. Never apply Vietnamese scores to another language.
