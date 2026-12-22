import { elements, parseHtml, walk } from './html.js';
import { indexIds } from './name.js';
import { RULES } from './rules.js';

export { RULES };

/** <!-- a11ypeek: ignore [rule…] --> covers its own line and the next; ignore-file covers the file. */
function ignoredRanges(root) {
  const ranges = [];
  for (const node of walk(root)) {
    const m = node.type === 'comment' && /^\s*a11ypeek:\s*(ignore-file|ignore)\b([\s\w,-]*)$/.exec(node.text);
    if (!m) continue;
    const file = m[1] === 'ignore-file';
    const end = node.line + (node.text.match(/\n/g)?.length ?? 0);
    ranges.push({ from: file ? 0 : node.line, to: file ? Infinity : end + 1, rules: m[2].split(/[\s,]+/).filter(Boolean) });
  }
  return ranges;
}

const snippet = (source, el) => {
  const raw = source.slice(el.start, el.start + 400);
  const tag = (/^<(?:"[^"]*"|'[^']*'|[^>"'])*>/.exec(raw)?.[0] ?? raw).replace(/\s+/g, ' ');
  return tag.length > 90 ? `${tag.slice(0, 89)}…` : tag;
};

const DOCUMENT = /<(?:!doctype\s+html|html|head|body)\b|<meta\b[^>]*\bviewport\b/i;

/**
 * Checks one HTML string. Returns [{ rule, severity, message, wcag, fix, line, column, snippet }] in source order.
 * Fragments (no doctype, <html>, <head>, <body> or viewport) are not asked for lang, title or h1.
 */
export function check(html, { ignore = [] } = {}) {
  const source = html.replace(/^\ufeff/, '');
  const root = parseHtml(source);
  const page = { root, elements: elements(root), ids: indexIds(root), isDocument: DOCUMENT.test(source.replace(/<!--[\s\S]*?-->/g, '')) };
  const ignored = ignoredRanges(root);
  const skipped = (rule, line) => ignored.some((r) => line >= r.from && line <= r.to && (!r.rules.length || r.rules.includes(rule)));

  return RULES.filter((rule) => !ignore.includes(rule.id)).flatMap((rule) => rule.find(page)
    .filter(({ el }) => !skipped(rule.id, el.line))
    .map(({ el, severity, message }) => ({
      rule: rule.id, severity, message, wcag: rule.wcag, fix: rule.fix, line: el.line, column: el.col, snippet: snippet(source, el),
    })))
    .sort((a, b) => a.line - b.line || a.column - b.column);
}
