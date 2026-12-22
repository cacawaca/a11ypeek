import { test } from 'node:test';
import assert from 'node:assert/strict';
import { elements, parseHtml, walk } from '../src/html.js';

/** (ul (li "a")) */
const show = (node) => node.children.map((n) => (n.type === 'text' ? (n.text.trim() ? JSON.stringify(n.text.trim()) : '') : n.type === 'comment' ? '!' : `(${n.name}${n.children.length ? ` ${show(n)}` : ''})`)).filter(Boolean).join(' ');
const tree = (html) => show(parseHtml(html));

test('attributes: quotes, no quotes, no value, spaces, entities, duplicates, case', () => {
  const [el] = elements(parseHtml('<INPUT Type=text  value = "a > b" data-x=\'"\' disabled title=a&amp;b href=/x/ TYPE=late>'));
  assert.deepEqual([...el.attrs], [['type', 'text'], ['value', 'a > b'], ['data-x', '"'], ['disabled', ''], ['title', 'a&b'], ['href', '/x/']]);
});

test('void elements, self-closing svg, raw text, comments, doctype', () => {
  assert.equal(tree('<!DOCTYPE html><br><img src=x>t<svg><path d="M0"/><g></g></svg><div/>x'), '(br) (img) "t" (svg (path) (g)) (div "x")');
  assert.equal(tree('<script>if (a<b) x("</p>")</script><title>a<b</title><textarea><b></textarea>'), '(script "if (a<b) x(\\"</p>\\")") (title "a<b") (textarea "<b>")');
  assert.equal(tree('<!-- <img> --><!--><b>x</b><!---><i>y</i>'), '! ! (b "x") ! (i "y")');
});

test('end tags may be left out, as the HTML standard allows', () => {
  assert.equal(tree('<ul><li>a<ul><li>b</ul><li>c</ul>'), '(ul (li "a" (ul (li "b"))) (li "c"))');
  assert.equal(tree('<p>a<p>b<div>c</div>'), '(p "a") (p "b") (div "c")');
  assert.equal(tree('<table><tr><th>a<td>b<tr><td>c</table>'), '(table (tr (th "a") (td "b")) (tr (td "c")))');
  assert.equal(tree('<select><option>a<option>b</select><dl><dt>a<dd>b</dl>'), '(select (option "a") (option "b")) (dl (dt "a") (dd "b"))');
});

test('broken input never throws and keeps positions', () => {
  for (const s of ['<', '<a', '<a href="', '</', '</x>', '<!--', '<!', '<a b=c', 'a < b', '<p></div></p>', '<script>', '<a <b>']) parseHtml(s);
  assert.equal(tree('1 < 2 <b>x</i></b>'), '"1 <" "2" (b "x")');
  const el = elements(parseHtml('\r\n\r\n  <p>é\n<b>'))[1];
  assert.deepEqual([el.line, el.col], [4, 1]);
});

test('every element start points at its "<" (generated markup)', () => {
  const tags = ['div', 'p', 'li', 'td', 'svg', 'IMG', 'script', 'b'];
  let seed = 7;
  const next = (n) => (seed = (seed * 48271) % 2147483647) % n;
  for (let round = 0; round < 200; round++) {
    let html = '';
    for (let i = 0; i < 25; i++) html += [`<${tags[next(8)]}>`, `</${tags[next(8)]}>`, 'text ', '<!--c-->', '\n', `<${tags[next(8)]} a="<" b=1 />`][next(6)];
    for (const node of walk(parseHtml(html))) {
      if (node.type !== 'element') continue;
      assert.equal(html.slice(node.start, node.start + 1 + node.name.length).toLowerCase(), `<${node.name}`);
      assert.equal(html.split('\n')[node.line - 1].slice(node.col - 1)[0], '<');
    }
  }
});
