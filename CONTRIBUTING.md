# Contributing

Use Node.js 22, Python 3.11+ and pnpm 10. No dependency installation is required.

## Language changes

1. Start with `skills/humanizer-multilingual/references/<code>/guide.md`. Keep filenames in English and write the content in the target language.
2. For a new language, use a two-letter ISO code and add its support level, route and optional scanner to `manifest.json`. Update `SKILL.md` and the README.
3. Provide an anonymized before/after example, a natural passage to leave alone and a case with a deadline or negation. Ask a fluent speaker to check register and regional usage.
4. Keep scanner rule IDs stable. Pair each rule with a matching phrase and an unflagged control in `evals/<code>/style.json`. Match the examples in `patterns.md`.

## Validate from the repository root

```sh
node --test tests/install.test.mjs
python package_skill.py
pnpm pack --pack-destination dist
python tests/check_release.py --tarball
```

Installer tests use temporary profiles. Do not commit generated archives, local configs or personal drafts. Include test results and any untested platforms in your pull request. Preserve license notices and cite the terms for contributed material.

## Maintainer release

Keep `package.json`, `SKILL.md`, `manifest.json` and `evals/vi/evals.json` versions aligned. Add the previous release fingerprints to the installer before publishing an upgrade. Check the release notes and tests, then push a matching `vX.Y.Z` tag on the intended commit. The workflow runs on three operating systems before creating a GitHub Release with one multilingual skill ZIP, the CLI tarball and checksums. It does not publish to npm.
