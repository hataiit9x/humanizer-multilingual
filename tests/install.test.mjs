import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../bin/install.mjs', import.meta.url));
const name = 'humanizer-multilingual';
const marker = '<!-- humanizer-multilingual:start -->';

function profile(t) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'humanizer test '));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const at = rel => path.join(home, rel);
  const env = {
    ...process.env, HOME: home, USERPROFILE: home, APPDATA: at('roaming'),
    XDG_CONFIG_HOME: at('.config'), CLAUDE_CONFIG_DIR: at('.claude'), CODEX_HOME: at('.codex'),
  };
  function write(rel, text) {
    fs.mkdirSync(path.dirname(at(rel)), { recursive: true });
    fs.writeFileSync(at(rel), text);
    return at(rel);
  }
  function run(command, agents = 'claude', { fail = false, dry = false, inject } = {}) {
    const args = [cli, command, '--agent', agents];
    if (dry) args.push('--dry-run');
    if (inject) args.unshift('--import', `data:text/javascript,${encodeURIComponent(inject)}`);
    const r = spawnSync(process.execPath, args, { env, cwd: home, encoding: 'utf8', timeout: 20000 });
    assert.equal(r.status, fail ? 1 : 0, `${r.error || ''} ${r.stdout} ${r.stderr}`);
    return r.stdout + r.stderr;
  }
  return { at, write, run };
}

for (const original of [
  '\uFEFF---\r\nname: test\r\n---\r\n# Keep\r\n', '---\nx: 1\n...\nBody', '---\nx: 1\n---', '# Ordinary\n', '',
]) {
  test(`preserve and restore ${JSON.stringify(original)}`, t => {
    const { write, run, at } = profile(t);
    const file = write('.claude/CLAUDE.md', original);
    run('install', 'claude', { dry: true });
    assert.equal(fs.readFileSync(file, 'utf8'), original);
    assert(!fs.existsSync(at('.agents')));
    run('install');
    const first = fs.readFileSync(file, 'utf8');
    if (original.includes('---')) assert(first.indexOf(marker) > first.indexOf('x:') && first.startsWith(original.split('#')[0].split('Body')[0]));
    run('update');
    run('doctor');
    assert.equal(fs.readFileSync(file, 'utf8'), first);
    const backups = fs.readdirSync(at('.claude')).filter(f => f.endsWith('.bak'));
    assert.equal(backups.length, 1);
    assert.equal(fs.readFileSync(at(`.claude/${backups[0]}`), 'utf8'), original);
    run('uninstall');
    assert.equal(fs.readFileSync(file, 'utf8'), original);
    assert(!fs.existsSync(at(`.claude/skills/${name}`)));
    run('uninstall');
  });
}

test('repair a block placed above existing YAML', t => {
  const { run, write } = profile(t);
  const file = write('.claude/CLAUDE.md', `${marker}\nold\n<!-- humanizer-multilingual:end -->\n\n---\nmode: review\n---\nKeep`);
  run('install');
  assert(fs.readFileSync(file, 'utf8').startsWith(`---\nmode: review\n---\n${marker}`));
});

test('preview and install reject a blocked second destination before any write', t => {
  const { write, run, at } = profile(t);
  write('.codex/skills', 'file');
  for (const dry of [true, false]) {
    assert.match(run('install', 'claude,codex', { dry, fail: true }), /Not a directory/);
    assert(!fs.existsSync(at('.claude')));
    assert(!fs.existsSync(at('.agents')));
  }
});

test('late failure rolls back previous files, links and shared installation', t => {
  const { run, at, write } = profile(t);
  const file = write('.claude/CLAUDE.md', 'keep this');
  const inject = `
    import fs from 'node:fs';
    const write = fs.writeFileSync;
    fs.writeFileSync = (target, ...args) => {
      if (String(target).endsWith('AGENTS.md')) throw Error('simulated disk failure');
      return write(target, ...args);
    };`;
  assert.match(run('install', 'claude,codex', { fail: true, inject }), /simulated disk failure/);
  assert.equal(fs.readFileSync(file, 'utf8'), 'keep this');
  for (const rel of ['.agents', '.claude/skills', '.codex']) assert(!fs.existsSync(at(rel)));
});

test('all profiles, override precedence and scoped uninstall', t => {
  const { run, write, at } = profile(t);
  const all = 'claude,codex,droid,zcode,devin';
  const override = write('.codex/AGENTS.override.md', 'local');
  run('doctor', all, { fail: true });
  run('install', all);
  assert(fs.readFileSync(override, 'utf8').includes(marker));
  assert(!fs.existsSync(at('.codex/AGENTS.md')));
  run('doctor', all);
  run('uninstall', 'codex,claude');
  assert.equal(fs.readFileSync(override, 'utf8'), 'local');
  assert(!fs.existsSync(at('.claude/CLAUDE.md')));
  run('doctor', 'droid,zcode,devin');
  run('doctor', 'claude', { fail: true });
});

test('reject malformed rules and custom skill files', t => {
  const { run, write } = profile(t);
  for (const bad of [marker, '---\nx: 1\n', Buffer.from([0xff, 0xfe])]) {
    const file = write('.claude/CLAUDE.md', bad);
    run('install', 'claude', { fail: true });
    assert.deepEqual(fs.readFileSync(file), Buffer.from(bad));
  }
  write('.claude/CLAUDE.md', '');
  run('install');
  const file = write(`.agents/skills/${name}/SKILL.md`, 'custom');
  run('update', 'claude', { fail: true });
  assert.equal(fs.readFileSync(file, 'utf8'), 'custom');
  run('uninstall');
  assert.equal(fs.readFileSync(file, 'utf8'), 'custom');
});
