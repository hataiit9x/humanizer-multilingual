import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

export const stat = file => fs.lstatSync(file, { throwIfNoEntry: false });

export function checkDirectory(dir, writable = true) {
  let parent = dir;
  while (!stat(parent)) {
    if (parent === path.dirname(parent)) throw Error(`Missing filesystem root: ${dir}`);
    parent = path.dirname(parent);
  }
  if (!fs.statSync(parent).isDirectory()) throw Error(`Not a directory: ${parent}`);
  if (writable) fs.accessSync(parent, fs.constants.W_OK);
}

function atomicWrite(file, data, mode) {
  const temp = `${file}.${randomUUID()}.tmp`;
  try {
    fs.writeFileSync(temp, data, { flag: 'wx', mode });
    fs.renameSync(temp, file);
  } finally {
    fs.rmSync(temp, { force: true });
  }
}

export function transaction(apply) {
  const undo = [];
  const tx = {
    defer(action) { undo.push(action); },
    mkdir(dir) {
      if (stat(dir)) return;
      tx.mkdir(path.dirname(dir));
      fs.mkdirSync(dir);
      tx.defer(() => fs.rmdirSync(dir));
    },
    edit({ file, bytes, next, meta }) {
      if (!meta) {
        fs.writeFileSync(file, next, { flag: 'wx', mode: 0o600 });
        tx.defer(() => fs.unlinkSync(file));
        return;
      }
      if (!stat(file)?.isFile() || !fs.readFileSync(file).equals(bytes)) {
        throw Error(`Changed during installation: ${file}`);
      }
      const backup = `${file}.humanizer-${randomUUID()}.bak`;
      fs.writeFileSync(backup, bytes, { flag: 'wx', mode: 0o600 });
      if (next === null) fs.unlinkSync(file);
      else atomicWrite(file, next, meta.mode);
      tx.defer(() => atomicWrite(file, bytes, meta.mode));
    },
  };
  try {
    apply(tx);
  } catch (error) {
    const failures = [];
    for (const rollback of undo.reverse()) {
      try { rollback(); } catch (issue) { failures.push(issue.message); }
    }
    if (failures.length) throw Error(`${error.message}\nRollback incomplete: ${failures.join('; ')}`);
    throw error;
  }
}
