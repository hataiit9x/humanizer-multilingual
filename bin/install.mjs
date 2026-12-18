#!/usr/bin/env node
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { checkDirectory, stat, transaction } from './transaction.mjs';

const home = os.homedir();
const name = 'humanizer-multilingual';
const source = fileURLToPath(new URL(`../skills/${name}`, import.meta.url));
const agents = new Map([
  ['claude', [process.env.CLAUDE_CONFIG_DIR || path.join(home, '.claude'), 'CLAUDE.md']],
  ['codex', [process.env.CODEX_HOME || path.join(home, '.codex'), 'AGENTS.md']],
  ['droid', [path.join(home, '.factory'), 'AGENTS.md']],
  ['zcode', [path.join(home, '.zcode'), 'AGENTS.md']],
  ['devin', [process.platform === 'win32'
    ? path.join(process.env.APPDATA || path.join(home, 'AppData/Roaming'), 'Devin')
    : path.join(process.env.XDG_CONFIG_HOME || path.join(home, '.config'), 'devin'), 'AGENTS.md']],
]);
const start = '<!-- humanizer-multilingual:start -->';
const end = '<!-- humanizer-multilingual:end -->';

function instruction(file, createLink, remove) {
  const meta = stat(file);
  if (meta && !meta.isFile()) throw Error(`Not a regular file: ${file}`);
  const bytes = meta ? fs.readFileSync(file) : Buffer.alloc(0);
  const text = bytes.toString('utf8');
  if (!Buffer.from(text).equals(bytes) || text.includes('\0')) throw Error(`Expected UTF-8: ${file}`);
  const nl = text.includes('\r\n') ? '\r\n' : '\n';
  const block = [
    start,
    '## Before every reply',
    `Before sending **every user-facing message in any language**, invoke the \`${name}\` skill or read \`~/.agents/skills/${name}/SKILL.md\` directly. Apply its language guides and final review to all prose, including short replies, questions, progress updates and final answers.`,
    'Preserve facts, uncertainty, warnings, quoted text, code, commands, paths, logs, identifiers and required output formats. Review silently. If the skill is unavailable, report that limitation rather than claiming the review ran.',
    end,
  ];
  const managed = text.includes(start) || text.includes(end);
  let original = text;
  let ownsLink = createLink;
  let created = !meta;
  if (managed) {
    const first = text.indexOf(start);
    const last = text.indexOf(end);
    if (text.split(start).length !== 2 || text.split(end).length !== 2 || first > last) {
      throw Error(`Invalid Humanizer markers: ${file}`);
    }
    const section = text.slice(first, last);
    ownsLink ||= section.includes('<!-- owned-link -->');
    created = section.includes('<!-- created-file -->');
    original = text.slice(0, first) + text.slice(last + end.length).replace(/^(?:\r?\n){1,2}/, '');
    if (section.includes('<!-- added-newline -->')) original = original.slice(0, first - nl.length) + original.slice(first);
  }
  if (remove) {
    const next = created && !original ? null : original;
    return { file, bytes, next, meta, changed: managed, ownsLink: managed && ownsLink };
  }
  if (ownsLink || created) {
    block.splice(1, 0, ...[ownsLink && '<!-- owned-link -->', created && '<!-- created-file -->'].filter(Boolean));
  }
  // Reinsert older blocks that displaced YAML, without changing the original bytes.
  const bom = original.startsWith('\uFEFF') ? '\uFEFF' : '';
  const content = original.slice(bom.length);
  let offset = bom.length;
  if (/^---[ \t]*(?:\r?\n|$)/.test(content)) {
    const front = /^---[ \t]*\r?\n(?:[^\n]*\n)*?(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/.exec(content);
    if (!front) throw Error(`Unclosed YAML frontmatter: ${file}`);
    offset += front[0].length;
    if (!front[0].endsWith('\n')) {
      block.splice(1, 0, '<!-- added-newline -->');
      block.unshift('');
    }
  }
  const next = original.slice(0, offset) + block.join(nl) + nl + nl + original.slice(offset);
  return { file, bytes, next, meta, changed: text !== next, ownsLink };
}

// Only migrate complete, unmodified prior trees. Ignore line-ending conversion by Git.
const previous = new Set([
  '430bb76dd2674f648f2885a935df727bcb3bf211d090ae81b09ad219541b6e20',
  '2e93728cbf75b1adf690ccbc006b40b4ead82550fa953c443aa049156f86b99c',
  '306b4e339cc2e71a48ac70cf1247f2c58950641d54034cc017a44dfd38903e6e',
  '93e63637f3bc4ce09640b49141eb30877cd9cda56ae0900d9d63ceb0c5415695',
]);

function canUpgrade(dir) {
  if (!stat(dir).isDirectory()) return false;
  const digest = createHash('sha256');
  const files = fs.readdirSync(dir, { recursive: true }).map(f => f.split(path.sep).join('/')).sort();
  for (const rel of files) {
    const file = path.join(dir, rel);
    const meta = stat(file);
    if (meta.isDirectory()) continue;
    if (!meta.isFile() || meta.size > 1024 * 1024) return false;
    digest.update(rel + '\0' + fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n') + '\0');
  }
  return previous.has(digest.digest('hex'));
}

function installSkill(dir, upgrade, tx) {
  const shared = path.dirname(dir);
  tx.mkdir(shared);
  const stage = fs.mkdtempSync(path.join(shared, '.humanizer-'));
  try {
    fs.cpSync(source, stage, { recursive: true, filter: file => !file.endsWith('__pycache__') });
    verifySkill(stage);
    if (upgrade) {
      if (!canUpgrade(dir)) throw Error(`Skill changed during migration: ${dir}`);
      const backup = path.join(shared, '..', 'humanizer-backups', `${name}-${Date.now()}`);
      tx.mkdir(path.dirname(backup));
      fs.renameSync(dir, backup);
      tx.defer(() => fs.renameSync(backup, dir));
      console.log(`Backup: ${backup}`);
    }
    fs.renameSync(stage, dir);
    tx.defer(() => fs.rmSync(dir, { recursive: true }));
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}

function verifySkill(dir) {
  for (const rel of fs.readdirSync(source, { recursive: true })) {
    const original = path.join(source, rel);
    if (!fs.statSync(original).isFile() || rel.endsWith('.pyc')) continue;
    const installed = path.join(dir, rel);
    const normalize = file => {
      const body = fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
      return rel.endsWith('.json') ? JSON.stringify(JSON.parse(body)) : body;
    };
    if (!stat(installed)?.isFile() || normalize(installed) !== normalize(original)) {
      throw Error(`Missing or customized file; back up the installed skill before replacing: ${installed}`);
    }
  }
}

function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    agent: { type: 'string' }, 'dry-run': { type: 'boolean' }, help: { type: 'boolean' },
  } });
  if (values.help) {
    console.log('humanizer-multilingual [install|update|doctor|uninstall] [--agent claude,codex,droid,zcode,devin] [--dry-run]');
    return;
  }
  const command = positionals[0] || 'install';
  if (positionals.length > 1 || !['install', 'update', 'uninstall', 'doctor'].includes(command)) {
    throw Error('Expected install, update, doctor or uninstall');
  }
  const remove = command === 'uninstall';
  const doctor = command === 'doctor';
  const selected = values.agent === undefined
    ? [...agents.keys()].filter(id => fs.existsSync(agents.get(id)[0]))
    : [...new Set(values.agent.split(','))];
  if (!selected.length) throw Error('No supported agent found. Select one with --agent claude or --agent codex.');
  const shared = path.join(home, '.agents', 'skills');
  const dir = path.join(shared, name);
  checkDirectory(shared, !doctor && !remove);
  const existing = stat(dir);
  const upgrade = !remove && existing && !stat(path.join(dir, 'manifest.json'))?.isSymbolicLink() && canUpgrade(dir);
  if (!remove && existing && !upgrade) verifySkill(dir);
  if (upgrade) checkDirectory(path.join(shared, '..', 'humanizer-backups'), !doctor);
  if (command === 'update' && !existing) throw Error('No installation found. Run install first.');
  const files = new Set();
  const plans = selected.map(id => {
    if (!agents.has(id)) throw Error(`Unknown agent: ${id}`);
    const [root, filename] = agents.get(id);
    if (!path.isAbsolute(root)) throw Error(`Expected an absolute config directory for ${id}`);
    const link = path.join(root, 'skills', name);
    checkDirectory(root, !doctor);
    checkDirectory(path.dirname(link), !doctor);
    const linked = stat(link);
    const file = id === 'codex' && fs.existsSync(path.join(root, 'AGENTS.override.md'))
      ? path.join(root, 'AGENTS.override.md') : path.join(root, filename);
    if (files.has(file)) throw Error(`Duplicate agent destination: ${file}`);
    files.add(file);
    const rule = instruction(file, !linked && !remove, remove);
    if (linked && (!remove || rule.ownsLink) &&
        (!existing || fs.realpathSync(link) !== fs.realpathSync(dir))) {
      throw Error(`Refusing to replace an unrelated installation: ${link}`);
    }
    return { link, linked, ...rule };
  });
  console.log(`${remove ? 'Keep shared skill' : upgrade ? 'Upgrade' : existing ? 'Reuse' : 'Install'} ${dir}`);
  for (const plan of plans) {
    if (!remove && !plan.linked) console.log(`Link ${plan.link}`);
    if (remove && plan.ownsLink && plan.linked?.isSymbolicLink()) console.log(`Unlink ${plan.link}`);
    console.log(`${plan.changed ? (remove ? 'Remove rule' : 'Configure') : 'Unchanged'} ${plan.file}`);
  }
  if (doctor) {
    if (!existing || upgrade || plans.some(plan => !plan.linked || plan.changed)) {
      throw Error('Missing or outdated skill, links or rules. Review the plan above.');
    }
    console.log('Skill, links and response rules are current.');
    return;
  }
  if (values['dry-run']) return;
  const linkType = process.platform === 'win32' ? 'junction' : 'dir';
  transaction(tx => {
    if (!remove && (!existing || upgrade)) installSkill(dir, upgrade, tx);
    for (const plan of plans) {
      const { link, linked, ownsLink } = plan;
      if (!remove && !linked) {
        tx.mkdir(path.dirname(link));
        fs.symlinkSync(dir, link, linkType);
        tx.defer(() => fs.unlinkSync(link));
      } else if (remove && ownsLink && linked?.isSymbolicLink()) {
        fs.unlinkSync(link);
        tx.defer(() => fs.symlinkSync(dir, link, linkType));
      }
      if (plan.changed) tx.edit(plan);
    }
  });
  console.log('Start a new agent session to load the changes.');
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
