import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BIN = fileURLToPath(new URL('../bin/a11ypeek.js', import.meta.url));
const run = (args, options) => spawnSync(process.execPath, [BIN, ...args], { encoding: 'utf8', ...options });

test('exit codes: errors, warnings, --strict', () => {
  assert.equal(run(['-'], { input: '<img>' }).status, 1);
  assert.equal(run(['-'], { input: '<img alt="">' }).status, 0);
  assert.equal(run(['-'], { input: '<button>×</button>' }).status, 0);
  assert.equal(run(['-', '--strict'], { input: '<button>×</button>' }).status, 1);
  assert.match(run(['-'], { input: '' }).stdout, /find only part/);
});

test('walks folders and skips node_modules', () => {
  const dir = mkdtempSync(join(tmpdir(), 'a11ypeek-'));
  try {
    for (const d of ['node_modules', 'страницы']) { mkdirSync(join(dir, d)); writeFileSync(join(dir, d, 'a.html'), '<img>'); }
    writeFileSync(join(dir, 'b.txt'), '<img>');
    const { files, errors } = JSON.parse(run(['.', '--json'], { cwd: dir }).stdout);
    assert.deepEqual([files.map((f) => f.file), errors], [['страницы/a.html'], 1]);
  } finally {
    rmSync(dir, { recursive: true });
  }
});

test('bad usage', () => {
  for (const args of [[], ['--nope'], ['x', '--ignore', 'nope'], ['missing.html']]) assert.equal(run(args).status, 2, args.join(' '));
  assert.equal(run(['missing.html']).stderr.trim(), 'Cannot read missing.html: no such file or folder');
  assert.match(run(['--help']).stdout, /Exit codes/);
  assert.match(run(['--version']).stdout, /^\d+\.\d+\.\d+/);
});
