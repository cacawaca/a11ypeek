// A simplified accessible name: https://www.w3.org/TR/accname-1.2/ without CSS and without embedded control values.
import { walk } from './html.js';

export const attr = (el, name) => el.attrs.get(name);
export const isTrue = (el, name) => attr(el, name)?.trim().toLowerCase() === 'true';
export const inlineHidden = (el) => el.attrs.has('hidden') || /display\s*:\s*none|visibility\s*:\s*hidden/i.test(attr(el, 'style') ?? '');

export function contentText(node, skip = null) {
  if (node.type === 'text') return node.text;
  if (node.type !== 'element') return '';
  if (node === skip || /^(?:script|style|template)$/.test(node.name)) return '';
  if (isTrue(node, 'aria-hidden') || inlineHidden(node)) return '';
  if (attr(node, 'aria-label')?.trim()) return ` ${attr(node, 'aria-label')} `;
  if (node.name === 'img' || node.name === 'area') return ` ${attr(node, 'alt') || attr(node, 'title') || ''} `;
  const inner = node.children.map((c) => contentText(c, skip)).join('');
  const text = inner.trim() ? inner : attr(node, 'title') ?? inner;
  return /^(?:div|p|li|br|td|th|h[1-6])$/.test(node.name) ? ` ${text} ` : text;
}

const clean = (text) => (text ?? '').replace(/[\s\u200b-\u200d\u2060\ufeff\u00ad]+/g, ' ').trim();

/** Name from aria-labelledby, aria-label, content and title. `ids` maps id -> element. */
export function nameOf(el, ids, { content = true } = {}) {
  const refs = (attr(el, 'aria-labelledby') ?? '').split(/\s+/).filter(Boolean).map((id) => ids.get(id)).filter(Boolean);
  // Hidden elements may be used as labels, so their own visibility does not matter here.
  const referenced = refs.map((ref) => attr(ref, 'aria-label') || ref.children.map((c) => contentText(c)).join('') || attr(ref, 'alt') || '').join(' ');
  return clean(referenced) || clean(attr(el, 'aria-label')) || (content ? clean(el.children.map((c) => contentText(c)).join('')) : '') || clean(attr(el, 'title'));
}

export function indexIds(root) {
  const ids = new Map();
  for (const node of walk(root)) {
    const id = node.type === 'element' && attr(node, 'id');
    if (id && !ids.has(id)) ids.set(id, node);
  }
  return ids;
}
