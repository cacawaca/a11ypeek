# a11ypeek

![a11ypeek: Accessibility mistakes in HTML, with the fix](docs/cover.svg)

**The page an AI wrote for you looks fine, but nobody can use it without a mouse or with a screen reader. a11ypeek reads the HTML and shows the obvious reasons.**

[Русская версия](README.ru.md)

```console
$ npx github:cacawaca/a11ypeek index.html
index.html

  html-lang  WCAG 3.1.1 Language of Page (A)
    2:1     error    <html> has no lang attribute
                     <html>
    Fix: Set the language of the text, so that a screen reader uses the right voice: <html lang="en">.

  click-handler  WCAG 2.1.1 Keyboard (A), 4.1.2 Name, Role, Value (A)
    6:3     error    <div> reacts to a click but has no role, no tabindex, no keyboard handler
                     <div class="card" onclick="openMenu()">
    Fix: Use <button type="button">: it gets focus, reacts to Enter and Space, and is announced as a button.

  button-name  WCAG 4.1.2 Name, Role, Value (A)
    7:3     error    button contains only an icon and has no name
                     <button>
    Fix: Name the action: <button aria-label="Close">, or put visible text next to the icon.

  form-label  WCAG 3.3.2 Labels or Instructions (A), 4.1.2 Name, Role, Value (A)
    8:9     warning  input type="email" has only a placeholder, no label
                     <input type="email" placeholder="Your email">
    Fix: Add a visible label: <label for="email">Email</label> <input id="email">. A placeholder disappears when typing starts.

1 file: 3 errors, 1 warning.
Static checks find only part of the problems. Contrast, focus order, visible focus and whether the texts
make sense need a browser: go through the page with the Tab key and with a screen reader.
```

## Use

```bash
npx github:cacawaca/a11ypeek index.html     # one file
npx github:cacawaca/a11ypeek public/        # every .html and .htm inside
curl -s https://example.com | npx github:cacawaca/a11ypeek -
```

Node.js 20 or newer. No dependencies, no browser, no network. Each finding gives the place, the [WCAG 2.2](https://www.w3.org/TR/WCAG22/) criterion and a fix, so you can paste the output back to the assistant that wrote the page.

## What it checks

| Rule | Finds | WCAG |
| :- | :- | :- |
| `img-alt` | images, image buttons and `svg role="img"` without a text alternative | 1.1.1 |
| `form-label` | fields without a label (a placeholder alone is a warning) | 3.3.2, 4.1.2 |
| `button-name`, `link-name` | icon-only buttons and links that are announced as just "button" or "link" | 4.1.2, 2.4.4 |
| `click-handler` | `onclick` on a `div` or `span` without role, tabindex or keyboard handler | 2.1.1 |
| `heading-order` | skipped levels, empty headings, no h1 | 1.3.1 |
| `html-lang`, `page-title` | missing or invalid language, missing or default title | 3.1.1, 2.4.2 |
| `duplicate-id`, `missing-reference` | labels and `aria-*` that point to the wrong element or to none | 1.3.1, 4.1.2 |
| `aria-valid` | roles and `aria-*` attributes that do not exist, with a hint for typos | 4.1.2 |
| `nested-interactive` | a button inside a link and similar | 4.1.2 |
| `positive-tabindex` | `tabindex="1"` and higher | 2.4.3 |
| `zoom-disabled` | `user-scalable=no`, `maximum-scale` below 2 | 1.4.4 |
| `table-headers` | data tables without `th` | 1.3.1 |
| `autoplay` | media that starts by itself without controls | 1.4.2, 2.2.2 |
| `frame-title` | iframes without a title | 4.1.2 |

Errors are things that surely block someone. Warnings are likely problems that need a look.

## Options

`--strict` also fails on warnings, `--ignore <rule>` switches a rule off, `--all` prints every place, `--json` prints data, `--rules` lists the rules.
Exit codes: 0 no errors, 1 errors found, 2 bad usage.

`<!-- a11ypeek: ignore img-alt -->` skips that rule on the same and the next line; without a rule name it skips all of them. `a11ypeek: ignore-file` skips the file.

From JavaScript: `import { check } from 'a11ypeek'; check('<img src="a.png">')`

## Limits

- **Passing does not mean the page is accessible.** Static checks find only part of the problems. Contrast, visible focus, focus order, keyboard traps and whether an alt text makes sense need a browser and a person: walk through the page with the Tab key and listen to it with a screen reader.
- It reads HTML files, not JSX or Vue templates, and does not run scripts. For an app, check the HTML it renders.
- CSS files are not read, so an element hidden by a class counts as visible.
- Click handlers added with `addEventListener` are not seen.
- Pieces of HTML without `<html>`, `<head>` or a doctype are treated as fragments and are not asked for a language, title or h1.

## How it was checked

The role and attribute lists were compared with the WAI-ARIA 1.2 specification. The results on 22 public pages were compared with [axe-core](https://github.com/dequelabs/axe-core) running in jsdom. For the rules both tools have, a11ypeek reported at least as many findings as axe on every page, except one template fragment that it does not treat as a page. It reports more in a few places: placeholder-only fields, duplicate ids, controls named only by a symbol.

Related: [axe-core](https://github.com/dequelabs/axe-core) and [pa11y](https://github.com/pa11y/pa11y) test the rendered page in a real browser and find more, including contrast. Use them in a serious project. [HTML-validate](https://gitlab.com/html-validate/html-validate) checks HTML validity as well. a11ypeek is for the quick look before that, when all you have is a file.

<!-- family -->
## More tools

Small, no dependencies, one job each.

| | |
| :- | :- |
| **Saving tokens** | [bigreads](https://github.com/cacawaca/bigreads) · [cachebreak](https://github.com/cacawaca/cachebreak) · [codeskim](https://github.com/cacawaca/codeskim) · [ctxbill](https://github.com/cacawaca/ctxbill) · [jsonslim](https://github.com/cacawaca/jsonslim) · [schemabrief](https://github.com/cacawaca/schemabrief) · [abbench](https://github.com/cacawaca/abbench) |
| **Design** | [contrastfix](https://github.com/cacawaca/contrastfix) · [darkgap](https://github.com/cacawaca/darkgap) · [design-direction](https://github.com/cacawaca/design-direction) · [huekit](https://github.com/cacawaca/huekit) · [offgrid](https://github.com/cacawaca/offgrid) · [sloplook](https://github.com/cacawaca/sloplook) · [spriteproof](https://github.com/cacawaca/spriteproof) |
| **Safety** | [hiddenink](https://github.com/cacawaca/hiddenink) · [redactpipe](https://github.com/cacawaca/redactpipe) · [skillguard](https://github.com/cacawaca/skillguard) · [staylane](https://github.com/cacawaca/staylane) |
| **Code and agents** | [shiftbook](https://github.com/cacawaca/shiftbook) · [agentsync](https://github.com/cacawaca/agentsync) · [diffdesk](https://github.com/cacawaca/diffdesk) · [envgap](https://github.com/cacawaca/envgap) · [ghostimport](https://github.com/cacawaca/ghostimport) · [handoff](https://github.com/cacawaca/handoff) · [lazyscan](https://github.com/cacawaca/lazyscan) · [realapi](https://github.com/cacawaca/realapi) · [truexit](https://github.com/cacawaca/truexit) · [winwise](https://github.com/cacawaca/winwise) |
| **Building AI apps** | [anytoken](https://github.com/cacawaca/anytoken) · [fakellm](https://github.com/cacawaca/fakellm) · [jsonmend](https://github.com/cacawaca/jsonmend) · [mcpcheck](https://github.com/cacawaca/mcpcheck) · [mdchunk](https://github.com/cacawaca/mdchunk) · [minieval](https://github.com/cacawaca/minieval) · [sturdyfetch](https://github.com/cacawaca/sturdyfetch) |
| **Text and data** | [csvpeek](https://github.com/cacawaca/csvpeek) · [deslop](https://github.com/cacawaca/deslop) · [i18ngap](https://github.com/cacawaca/i18ngap) · [keepaccents](https://github.com/cacawaca/keepaccents) · [readmeproof](https://github.com/cacawaca/readmeproof) · [texttraps](https://github.com/cacawaca/texttraps) · [srtcheck](https://github.com/cacawaca/srtcheck) |
<!-- /family -->

## License

MIT
