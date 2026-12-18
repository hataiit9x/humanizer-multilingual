# Humanizer Multilingual

Rewrite a draft, translate a message or review a report without changing the facts or the writer's voice.

## Quick start

**Use the skill on demand** without changing your agent's global instructions:

```sh
npx skills add hataiit9x/humanizer-multilingual --skill humanizer-multilingual -g
```

**Or ask your agent to review every reply** in any language. This command installs the skill and updates global instructions for detected Claude Code, Codex, Factory Droid, Zcode and Devin profiles:

```sh
npx github:hataiit9x/humanizer-multilingual install
```

Choose one command, then start a new session. The second option requires Node.js 20.1+ and relies on the agent following the rule. Append `--dry-run` to preview changes or `--agent claude,codex` to select specific agents.

## Try it

> Rewrite this for a customer. Keep the refund deadline and URL unchanged. Return only the revised message.

| Language | Draft | Edited |
| --- | --- | --- |
| English | It is important to note that refunds may take up to 5 days. | Refunds may take up to 5 days. |
| Vietnamese | Em xin phép được thông báo rằng bản sửa dự kiến sẽ có lúc 15h. | Dự kiến 15h em có bản sửa. |
| Japanese | 金曜日までに資料の確認を行っていただけますか。 | 金曜日までに資料をご確認いただけますか。 |

To invoke the skill explicitly, use `$humanizer-multilingual` in Codex or `/humanizer-multilingual` in agents that support slash commands.

## Languages

Vietnamese, English, Japanese, Chinese and Korean include detailed guides and optional local writing checks. Spanish, French, German and Portuguese include shorter guides and examples.

The checks flag wording for review. They cannot tell you who wrote a text.

## Manage automatic review

```sh
npx github:hataiit9x/humanizer-multilingual doctor
npx github:hataiit9x/humanizer-multilingual update
npx github:hataiit9x/humanizer-multilingual uninstall --agent claude
```

`uninstall` disables automatic review for the selected agent but keeps the shared skill. For an on-demand installation, use `npx skills remove humanizer-multilingual -g`.

See [Releases](https://github.com/hataiit9x/humanizer-multilingual/releases) for downloadable packages and the [technical guide](docs/wiki.md) for offline installation and local checks.

## Project and license

Maintained by [hataiit9x](https://github.com/hataiit9x). Distributed under the [MIT License](LICENSE). Keep the [bundled notices](skills/humanizer-multilingual/licenses/) with redistributed copies.

[Contributing](CONTRIBUTING.md) | [Security](SECURITY.md) | [Changes](CHANGELOG.md)
