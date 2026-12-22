#!/usr/bin/env node
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { RULES, check } from '../src/index.js';

const USAGE = `a11ypeek - static accessibility check for HTML files

Usage:
  a11ypeek <file or folder>...    folders: every .html and .htm file inside
  a11ypeek -                      read HTML from stdin
  a11ypeek --rules                list the rules with their WCAG 2.2 criteria

Options:
  --strict           exit 1 on warnings too
  --ignore <rule>    switch a rule off (repeatable)
  --all              print every place, not only the first 5 per rule
  --json             machine-readable output
  --version, --help

<!-- a11ypeek: ignore --> or <!-- a11ypeek: ignore img-alt --> skips that line
and the next one; "a11ypeek: ignore-file" skips the whole file.

Exit codes: 0 no errors, 1 errors found, 2 bad usage.
`;

const NOTE = 'Static checks find only part of the problems. Contrast, focus order, visible focus and whether the texts\n'
  + 'make sense need a browser: go through the page with the Tab key and with a screen reader.';

const SKIP = new Set(['node_modules', 'dist', 'build', 'coverage', 'vendor']);

function htmlFiles(path) {
  if (!statSync(path).isDirectory()) return [path];
  return readdirSync(path, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) return SKIP.has(entry.name) || entry.name.startsWith('.') ? [] : htmlFiles(join(path, entry.name));
    return entry.isFile() && /\.html?$/i.test(entry.name) ? [join(path, entry.name)] : [];
  });
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function print({ file, findings }, all) {
  console.log(file);
  const groups = new Map();
  for (const f of findings) groups.set(f.rule, [...(groups.get(f.rule) ?? []), f]);
  const errors = (list) => list.filter((f) => f.severity === 'error').length;
  for (const [rule, list] of [...groups].sort((a, b) => errors(b[1]) - errors(a[1]) || b[1].length - a[1].length)) {
    console.log(`\n  ${rule}  WCAG ${list[0].wcag}`);
    const shown = all ? list : list.slice(0, 5);
    for (const f of shown) console.log(`    ${`${f.line}:${f.column}`.padEnd(8)}${f.severity.padEnd(9)}${f.message}\n${' '.repeat(21)}${f.snippet}`);
    if (list.length > shown.length) console.log(`    and ${list.length - shown.length} more (--all)`);
    console.log(`    Fix: ${list[0].fix}`);
  }
  console.log('');
}

function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      strict: { type: 'boolean' }, ignore: { type: 'string', multiple: true, default: [] }, all: { type: 'boolean' },
      json: { type: 'boolean' }, rules: { type: 'boolean' }, help: { type: 'boolean', short: 'h' }, version: { type: 'boolean', short: 'v' },
    },
  });
  if (values.version) { console.log(JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version); return 0; }
  if (values.help) { process.stdout.write(USAGE); return 0; }
  if (values.rules) {
    if (values.json) console.log(JSON.stringify(RULES.map(({ id, wcag, fix }) => ({ id, wcag, fix })), null, 2));
    else for (const r of RULES) console.log(`${r.id.padEnd(20)}${r.wcag}`);
    return 0;
  }
  if (!positionals.length) { process.stderr.write(USAGE); return 2; }
  const unknown = values.ignore.filter((id) => !RULES.some((r) => r.id === id));
  if (unknown.length) { console.error(`Unknown rule: ${unknown.join(', ')}. See a11ypeek --rules.`); return 2; }

  const stdin = positionals.length === 1 && positionals[0] === '-';
  const files = stdin ? [0] : [...new Set(positionals.flatMap((p) => htmlFiles(resolve(p))))];
  if (!files.length) { console.error('No HTML files found.'); return 2; }
  const results = files.map((file) => ({
    file: stdin ? 'stdin' : relative(process.cwd(), file).replaceAll('\\', '/'),
    findings: check(readFileSync(file, 'utf8'), { ignore: values.ignore }),
  }));

  const all = results.flatMap((r) => r.findings);
  const errors = all.filter((f) => f.severity === 'error').length;
  if (values.json) console.log(JSON.stringify({ errors, warnings: all.length - errors, files: results }, null, 2));
  else {
    for (const result of results) if (result.findings.length) print(result, values.all);
    console.log(`${plural(files.length, 'file')}: ${plural(errors, 'error')}, ${plural(all.length - errors, 'warning')}.\n${NOTE}`);
  }
  return errors || (values.strict && all.length) ? 1 : 0;
}

try {
  process.exitCode = main();
} catch (error) {
  if (error.code?.startsWith('ERR_PARSE_ARGS')) console.error(`${error.message}\n\n${USAGE}`);
  else if (error.path && error.code) console.error(`Cannot read ${relative(process.cwd(), error.path) || error.path}: ${error.code === 'ENOENT' ? 'no such file or folder' : error.code}`);
  else console.error(error);
  process.exitCode = 2;
}
