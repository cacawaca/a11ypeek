import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RULES, check } from '../src/index.js';

const found = (rule, html) => check(html).filter((f) => f.rule === rule).map((f) => f.severity[0]).join('');
/** flags(rule, 'e', html): exactly one error; 'w' a warning; '' nothing. */
const cases = (rule, list) => test(rule, () => {
  assert.ok(RULES.some((r) => r.id === rule));
  for (const [expected, html] of list) assert.equal(found(rule, html), expected, html);
});

cases('img-alt', [
  ['e', '<img src=a.png>'], ['e', '<input type=image src=a>'], ['e', '<map><area href=x></map>'], ['e', '<svg role=img><path/></svg>'],
  ['w', '<img alt="IMG_2041.JPG">'],
  ['', '<img alt="">'], ['', '<img alt>'], ['', '<img aria-label="Logo">'], ['', '<img role=presentation>'], ['', '<div aria-hidden=true><img></div>'],
  ['', '<svg role=img><title>Chart</title></svg>'], ['', '<svg><path/></svg>'], ['', '<!-- <img> --><script>"<img>"</script>'],
]);

cases('form-label', [
  ['e', '<input>'], ['e', '<select><option>a</select>'], ['e', '<textarea></textarea>'], ['e', '<label for=x></label><input id=x>'],
  ['e', '<label>Mail</label><input type=email>'], ['e', '<label><select><option>a</select></label>'],
  ['w', '<input placeholder=Email>'],
  ['', '<label for=x>Mail</label><input id=x>'], ['', '<label>Mail <input></label>'], ['', '<input aria-label=Mail>'], ['', '<input title=Mail>'],
  ['', '<b id=t>Mail</b><input aria-labelledby=t>'], ['', '<input type=hidden><input type=submit>'], ['', '<input type=file style="display: none">'],
]);

cases('button-name', [
  ['e', '<button><svg><path/></svg></button>'], ['e', '<button> </button>'], ['e', '<div role=button><i class=x></i></div>'], ['e', '<input type=button>'],
  ['e', '<button><span aria-hidden=true>x</span></button>'], ['w', '<button>×</button>'],
  ['', '<button><svg><title>Close</title></svg></button>'], ['', '<button><img alt=Close></button>'], ['', '<button aria-label=Close>×</button>'],
  ['', '<button>1</button>'], ['', '<button>Закрыть</button>'], ['', '<button>閉じる</button>'], ['', '<input type=button value=Go>'], ['', '<button title=Close></button>'],
]);

cases('link-name', [
  ['e', '<a href=/><img src=a></a>'], ['e', '<a href=/></a>'], ['e', '<a href=/><img alt=""></a>'], ['w', '<a href=/>→</a>'],
  ['', '<a href=/><img alt=Home></a>'], ['', '<a name=top></a>'], ['', '<a href=/><div title=upvote></div></a>'], ['', '<a href=/><span class=sr-only>Home</span><svg/></a>'],
]);

cases('heading-order', [
  ['w', '<h1>a</h1><h3>b</h3>'], ['e', '<h2></h2>'], ['w', '<!doctype html><h2>a</h2>'],
  ['', '<h1>a</h1><h2>b</h2><h3>c</h3><h2>d</h2>'], ['', '<h3>a</h3><h4>b</h4>'], ['', '<h1><img alt=Logo></h1>'], ['', '<h1>a</h1><div role=heading aria-level=2>b</div><h3>c</h3>'],
]);

cases('html-lang', [
  ['e', '<!doctype html><html><p>a</html>'], ['e', '<html lang="">'], ['e', '<html lang=english>'], ['e', '<html lang=xx>'], ['e', '<!doctype html><p>a'],
  ['', '<html lang=en>'], ['', '<html lang=pt-BR>'], ['', '<html lang=zh-Hans>'], ['', '<html lang="{{ page.lang }}">'], ['', '<p>fragment</p>'],
]);

cases('page-title', [
  ['e', '<html lang=en><head></head></html>'], ['e', '<html><title> </title></html>'], ['w', '<html><title>Vite + React</title></html>'], ['e', '<html><body><svg><title>x</title></svg>'],
  ['', '<html><title>Refunds</title></html>'], ['', '<p>fragment</p>'],
]);

cases('duplicate-id', [
  ['w', '<p id=a></p><p id=a></p>'], ['e', '<label for=a>x</label><input id=a><input id=a>'], ['ww', '<p id=a></p><p id=a></p><p id=a></p>'],
  ['', '<p id=a></p><p id=A></p>'], ['', '<p id=a></p><template><p id=a></p></template>'], ['', '<svg><mask id=m /></svg><svg><mask id=m /></svg>'], ['', '<p id="{{x}}"></p><p id="{{x}}"></p>'],
]);

cases('missing-reference', [
  ['e', '<html><label for=nope>a</label></html>'], ['e', '<html><p aria-labelledby="a nope"></p><p id=a></p></html>'], ['w', '<p aria-describedby=nope></p>'], ['w', '<html><p aria-controls=nope></p></html>'],
  ['', '<p aria-labelledby="a b"></p><p id=a></p><p id=b></p>'], ['', '<button aria-expanded=false aria-controls=menu>Menu</button>'], ['', '<output for=nope></output>'],
]);

cases('aria-valid', [
  ['e', '<div role=buton></div>'], ['e', '<div role=widget></div>'], ['e', '<div aria-labeledby=x></div>'], ['ee', '<div role=foo aria-foo=1></div>'],
  ['', '<div role=button></div>'], ['', '<div role="foo button"></div>'], ['', '<div role=doc-chapter></div>'], ['', '<div role="{{ r }}" aria-label=x></div>'], ['', '<div role></div>'],
]);

cases('positive-tabindex', [['e', '<a tabindex=1>x</a>'], ['', '<a tabindex=0>x</a><a tabindex=-1>x</a><a tabindex>x</a>']]);

cases('click-handler', [
  ['e', '<div onclick="go()">x</div>'], ['e', '<span role=button onclick="go()">x</span>'], ['e', '<a onclick="go()">x</a>'], ['w', '<div onclick="go()"><a href=/>x</a></div>'],
  ['', '<button onclick="go()">x</button>'], ['', '<div role=button tabindex=0 onclick="go()" onkeydown="go()">x</div>'], ['', '<div onclick="event.stopPropagation()">x</div>'],
  ['', '<div onclick="if (event.target === this) close()">x</div>'], ['', '<label onclick="go()">x</label>'],
]);

cases('nested-interactive', [
  ['e', '<a href=/><button>x</button></a>'], ['e', '<button><input></button>'], ['e', '<div role=button><a href=/>x</a></div>'],
  ['', '<label><input></label>'], ['', '<a><button>x</button></a>'], ['', '<a href=/>x</a><button>y</button>'],
]);

cases('zoom-disabled', [
  ['e', '<meta name=viewport content="width=device-width, user-scalable=no">'], ['e', '<meta name="Viewport" content="maximum-scale=1.0; user-scalable=1">'],
  ['', '<meta name=viewport content="width=device-width, initial-scale=1">'], ['', '<meta name=viewport content="maximum-scale=5">'],
]);

cases('table-headers', [
  ['w', '<table><tr><td>a<td>b<tr><td>c<td>d</table>'],
  ['', '<table><tr><th>a<th>b<tr><td>c<td>d</table>'], ['', '<table role=presentation><tr><td>a<td>b<tr><td>c<td>d</table>'], ['', '<table><tr><td>a<tr><td>b</table>'],
  ['', '<table><tr><td>a<td><table><tr><td>x</table><tr><td>c<td>d</table>'], ['', '<table><tr><td role=columnheader>a<td>b<tr><td>c<td>d</table>'],
]);

cases('autoplay', [['e', '<video autoplay></video>'], ['w', '<video autoplay muted loop></video>'], ['', '<video autoplay controls></video><video muted></video>']]);
cases('frame-title', [['e', '<iframe src=x></iframe>'], ['', '<iframe title=Map></iframe><iframe aria-hidden=true></iframe>']]);

test('each rule names a WCAG criterion and a fix', () => {
  for (const r of RULES) assert.ok(/^\d\.\d\.\d+ .+\((?:A|AA)\)/.test(r.wcag) && r.fix.length > 20, r.id);
});

test('typos get a hint', () => {
  assert.match(check('<p aria-labeledby=x>')[0].message, /did you mean aria-labelledby/);
  assert.match(check('<p role=buton>')[0].message, /did you mean button/);
});

test('ignore comments: next line, one rule, whole file', () => {
  assert.equal(check('<!-- a11ypeek: ignore -->\n<img>\n<img>').length, 1);
  assert.equal(check('<!-- a11ypeek: ignore img-alt, link-name -->\n<img><iframe></iframe>').length, 1);
  assert.equal(check('<img>\n<!-- a11ypeek: ignore-file -->').length, 0);
  assert.equal(check('<img>', { ignore: ['img-alt'] }).length, 0);
});

test('positions, snippet, BOM and CRLF', () => {
  const [f] = check('\ufeff<p>\r\n  <img src="a>b.png"\r\n   class=x></p>');
  assert.deepEqual([f.line, f.column, f.snippet], [2, 3, '<img src="a>b.png" class=x>']);
});
