import { ARIA_ATTRIBUTES, CLICKABLE_ROLES, ID_REFS, ROLES, closest, isRole } from './aria.js';
import { attr, contentText, inlineHidden, isTrue, nameOf } from './name.js';

const up = function* up(el) { for (let p = el.parent; p?.type === 'element'; p = p.parent) yield p; };
const ancestor = (el, test) => { for (const p of up(el)) if (test(p)) return p; return null; };
const role = (el) => (attr(el, 'role') ?? '').trim().toLowerCase().split(/\s+/)[0];
/** Not exposed to assistive technology, so it needs no name. */
const removed = (el) => inlineHidden(el) || isTrue(el, 'aria-hidden') || Boolean(ancestor(el, (p) => isTrue(p, 'aria-hidden')));
const inTemplate = (el) => Boolean(ancestor(el, (p) => p.name === 'template'));
const inputType = (el) => (attr(el, 'type') ?? 'text').trim().toLowerCase();
const isControl = (el) => el.name === 'select' || el.name === 'textarea' || (el.name === 'input' && !/^(?:hidden|submit|button|reset|image)$/.test(inputType(el)));
const isFocusable = (el) => (el.name === 'a' && el.attrs.has('href')) || el.name === 'button' || el.name === 'select' || el.name === 'textarea'
  || (el.name === 'input' && inputType(el) !== 'hidden') || el.name === 'summary';
const hasSymbolsOnly = (name) => name && !/[\p{L}\p{N}]/u.test(name);

const error = (el, message) => ({ el, severity: 'error', message });
const warning = (el, message) => ({ el, severity: 'warning', message });

/**
 * Each rule gets { elements, ids, root, isDocument } and returns findings [{ el, severity, message }].
 * `wcag` is the success criterion in WCAG 2.2.
 */
export const RULES = [
  {
    id: 'img-alt', wcag: '1.1.1 Non-text Content (A)',
    fix: 'Describe what the image tells: alt="Bar chart: sales doubled in May". If it is only decoration, write alt="".',
    find: ({ elements, ids }) => elements.flatMap((el) => {
      if (removed(el) || /^(?:none|presentation)$/.test(role(el))) return [];
      if (el.name === 'svg') return role(el) === 'img' && !nameOf(el, ids) ? [error(el, 'svg with role="img" has no aria-label or <title>')] : [];
      const isImage = el.name === 'img' || (el.name === 'input' && inputType(el) === 'image') || (el.name === 'area' && el.attrs.has('href'));
      if (!isImage) return [];
      if (el.attrs.has('alt') && !(el.name !== 'img' && !attr(el, 'alt').trim())) {
        const alt = attr(el, 'alt').trim();
        return /^[^\s]+\.(?:png|jpe?g|gif|svg|webp|avif)$/i.test(alt) ? [warning(el, `alt text is a file name: "${alt}"`)] : [];
      }
      return nameOf(el, ids) ? [] : [error(el, el.name === 'img' ? 'image has no alt attribute' : `${el.name === 'area' ? 'image map area' : 'image button'} has no alt text`)];
    }),
  },
  {
    id: 'form-label', wcag: '3.3.2 Labels or Instructions (A), 4.1.2 Name, Role, Value (A)',
    fix: 'Add a visible label: <label for="email">Email</label> <input id="email">. A placeholder disappears when typing starts.',
    find: ({ elements, ids }) => {
      const labels = elements.filter((el) => el.name === 'label');
      return elements.filter((el) => isControl(el) && !removed(el)).flatMap((el) => {
        const own = labels.filter((l) => (l.attrs.has('for') ? attr(l, 'for') === attr(el, 'id') && el.attrs.has('id') : ancestor(el, (p) => p === l)));
        if (nameOf(el, ids, { content: false }) || own.some((l) => contentText(l, el).trim() || nameOf(l, ids, { content: false }))) return [];
        const kind = el.name === 'input' ? `input type="${inputType(el)}"` : el.name;
        // Browsers use the placeholder as a name, so this is poor for everyone rather than broken for some.
        if (attr(el, 'placeholder')?.trim()) return [warning(el, `${kind} has only a placeholder${own.length ? ' and an empty label' : ', no label'}`)];
        return [error(el, `${kind} ${own.length ? 'has an empty label' : 'has no label'}`)];
      });
    },
  },
  {
    id: 'button-name', wcag: '4.1.2 Name, Role, Value (A)',
    fix: 'Name the action: <button aria-label="Close">, or put visible text next to the icon.',
    find: ({ elements, ids }) => elements.flatMap((el) => {
      const isButton = el.name === 'button' || role(el) === 'button' || (el.name === 'input' && inputType(el) === 'button');
      if (!isButton || removed(el)) return [];
      const name = nameOf(el, ids) || (el.name === 'input' ? (attr(el, 'value') ?? '').trim() : '') || (el.name === 'img' ? attr(el, 'alt') ?? '' : '');
      if (!name) return [error(el, el.children.some((c) => c.type === 'element') ? 'button contains only an icon and has no name' : 'button has no text')];
      return hasSymbolsOnly(name) ? [warning(el, `button is named only by the symbol "${name}"`)] : [];
    }),
  },
  {
    id: 'link-name', wcag: '2.4.4 Link Purpose (A), 4.1.2 Name, Role, Value (A)',
    fix: 'Say where the link goes: <a href="..." aria-label="Our GitHub">, or give the image inside it an alt text.',
    find: ({ elements, ids }) => elements.flatMap((el) => {
      if (!((el.name === 'a' && el.attrs.has('href')) || role(el) === 'link') || role(el) === 'button' || removed(el)) return [];
      const name = nameOf(el, ids);
      if (!name) return [error(el, el.children.some((c) => c.type === 'element') ? 'link contains only an icon or image and has no name' : 'link has no text')];
      return hasSymbolsOnly(name) ? [warning(el, `link is named only by the symbol "${name}"`)] : [];
    }),
  },
  {
    id: 'heading-order', wcag: '1.3.1 Info and Relationships (A)',
    fix: 'Choose the level by structure, not by size: h1 for the page, h2 for its sections, h3 inside them. Set the size in CSS.',
    find: ({ elements, ids, isDocument }) => {
      const headings = elements.filter((el) => (/^h[1-6]$/.test(el.name) || role(el) === 'heading') && !removed(el) && !inTemplate(el));
      const found = [];
      let previous = 0;
      for (const el of headings) {
        const level = Number(attr(el, 'aria-level')) || Number(el.name[1]) || 2;
        if (!nameOf(el, ids)) { found.push(error(el, `h${level} is empty`)); continue; }
        if (previous && level > previous + 1) found.push(warning(el, `h${level} comes after h${previous}: level ${previous + 1} is skipped`));
        previous = level;
      }
      if (isDocument && headings.length && !headings.some((el) => el.name === 'h1' || attr(el, 'aria-level') === '1')) found.push(warning(headings[0], 'the page has headings but no h1'));
      return found;
    },
  },
  {
    id: 'html-lang', wcag: '3.1.1 Language of Page (A)',
    fix: 'Set the language of the text, so that a screen reader uses the right voice: <html lang="en">.',
    find: ({ elements, isDocument }) => {
      const html = elements.find((el) => el.name === 'html');
      if (!isDocument) return [];
      if (!html) return elements[0] ? [error(elements[0], 'there is no <html lang="..."> element')] : [];
      const lang = (attr(html, 'lang') ?? attr(html, 'xml:lang') ?? '').trim();
      if (!lang) return [error(html, '<html> has no lang attribute')];
      return isTemplated(lang) || isLanguage(lang) ? [] : [error(html, `lang="${lang}" is not a language code`)];
    },
  },
  {
    id: 'page-title', wcag: '2.4.2 Page Titled (A)',
    fix: 'Give every page its own title, most specific part first: <title>Refunds - Acme help</title>.',
    find: ({ elements, isDocument }) => {
      if (!isDocument) return [];
      const title = elements.find((el) => el.name === 'title' && !ancestor(el, (p) => p.name === 'svg'));
      const anchor = title ?? elements.find((el) => el.name === 'head') ?? elements[0];
      const text = title && title.children.map((c) => c.text).join('').trim();
      if (text) return /^(?:untitled|document|vite \+ (?:react|vue|svelte)(?: \+ ts)?|react app|title|my app)$/i.test(text) ? [warning(title, `the title is still the template default: "${text}"`)] : [];
      return anchor ? [error(anchor, title ? 'the title is empty' : 'the page has no <title>')] : [];
    },
  },
  {
    id: 'duplicate-id', wcag: '1.3.1 Info and Relationships (A), 4.1.2 Name, Role, Value (A)',
    fix: 'Make ids unique. Labels and aria attributes always point to the first element with an id.',
    find: ({ elements, ids }) => {
      const used = new Set(elements.flatMap((el) => [attr(el, 'for'), ...ID_REFS.flatMap((a) => (attr(el, a) ?? '').split(/\s+/))]).filter(Boolean));
      // Repeated ids inside svg icons (gradients, masks) do not affect assistive technology.
      return elements.filter((el) => attr(el, 'id') && ids.get(attr(el, 'id')) !== el && !inTemplate(el) && !isTemplated(attr(el, 'id'))
        && (used.has(attr(el, 'id')) || !ancestor(el, (p) => p.name === 'svg')))
        .map((el) => (used.has(attr(el, 'id')) ? error : warning)(el, `id="${attr(el, 'id')}" is already used on line ${ids.get(attr(el, 'id')).line}`
          + (used.has(attr(el, 'id')) ? ', and a label or aria attribute points to it' : '')));
    },
  },
  {
    id: 'missing-reference', wcag: '1.3.1 Info and Relationships (A), 4.1.2 Name, Role, Value (A)',
    fix: 'Point to an id that exists on this page, or remove the attribute.',
    find: ({ elements, ids, isDocument }) => elements.flatMap((el) => {
      if (inTemplate(el)) return [];
      const names = el.name === 'label' ? ['for', ...ID_REFS] : ID_REFS;
      const closedPopup = attr(el, 'aria-expanded') === 'false' || el.attrs.has('aria-haspopup');
      return names.flatMap((name) => {
        if (closedPopup && name === 'aria-controls') return [];
        const missing = (attr(el, name) ?? '').split(/\s+/).filter((id) => id && !isTemplated(id) && !ids.has(id));
        // Popups are often created by a script later, and a fragment may refer to the page around it.
        const report = isDocument && /^(?:for|aria-labelledby|aria-describedby)$/.test(name) ? error : warning;
        return missing.map((id) => report(el, `${name}="${id}", but no element has this id`));
      });
    }),
  },
  {
    id: 'aria-valid', wcag: '4.1.2 Name, Role, Value (A)',
    fix: 'Use a role and attributes from WAI-ARIA, or better a native element (<button>, <nav>, <dialog>) without any role.',
    find: ({ elements }) => elements.flatMap((el) => {
      const found = [];
      const tokens = (attr(el, 'role') ?? '').trim().toLowerCase().split(/\s+/).filter(Boolean);
      if (tokens.length && !tokens.some(isRole) && !isTemplated(attr(el, 'role'))) found.push(error(el, `role="${attr(el, 'role')}" does not exist${hint(tokens[0], ROLES)}`));
      for (const name of el.attrs.keys()) {
        if (name.startsWith('aria-') && !ARIA_ATTRIBUTES.has(name) && !isTemplated(name)) found.push(error(el, `${name} does not exist${hint(name, ARIA_ATTRIBUTES)}`));
      }
      return found;
    }),
  },
  {
    id: 'positive-tabindex', wcag: '2.4.3 Focus Order (A)',
    fix: 'Use tabindex="0" and put the elements in the right order in the HTML.',
    find: ({ elements }) => elements.filter((el) => Number(attr(el, 'tabindex')) > 0).map((el) => error(el, `tabindex="${attr(el, 'tabindex')}" jumps ahead of everything else on the page`)),
  },
  {
    id: 'click-handler', wcag: '2.1.1 Keyboard (A), 4.1.2 Name, Role, Value (A)',
    fix: 'Use <button type="button">: it gets focus, reacts to Enter and Space, and is announced as a button.',
    find: ({ elements }) => elements.flatMap((el) => {
      const code = attr(el, 'onclick');
      if (!code || removed(el) || isFocusable(el) || /^(?:html|body|label|input|option|details|dialog|form|video|audio|area)$/.test(el.name)) return [];
      // A handler that only stops the event, or a backdrop that closes on an outside click, is not a control.
      if (/^\s*(?:event|e)\.(?:stopPropagation|preventDefault)\(\);?\s*$/.test(code) || /event\.target\s*={2,3}\s*(?:this|event\.currentTarget)/.test(code)) return [];
      const missing = [];
      if (!CLICKABLE_ROLES.has(role(el))) missing.push('role');
      if (!el.attrs.has('tabindex') && !el.attrs.has('contenteditable')) missing.push('tabindex');
      if (!['onkeydown', 'onkeyup', 'onkeypress'].some((k) => el.attrs.has(k))) missing.push('keyboard handler');
      if (!missing.length) return [];
      // A clickable card with a real link or button inside can still be used from the keyboard.
      const report = hasFocusable(el) ? warning : error;
      return [report(el, `<${el.name}> reacts to a click but has no ${missing.join(', no ')}`)];
    }),
  },
  {
    id: 'nested-interactive', wcag: '4.1.2 Name, Role, Value (A)',
    fix: 'Keep one: a link styled as a button (<a class="button" href="...">), or a button alone.',
    find: ({ elements }) => elements.filter((el) => isFocusable(el) && el.name !== 'summary').flatMap((el) => {
      const outer = ancestor(el, (p) => p.name === 'button' || (p.name === 'a' && p.attrs.has('href')) || /^(?:button|link)$/.test(role(p)));
      const name = outer && (role(outer) ? `<${outer.name} role="${role(outer)}">` : `<${outer.name}>`);
      return outer ? [error(el, `<${el.name}> is inside ${name}`)] : [];
    }),
  },
  {
    id: 'zoom-disabled', wcag: '1.4.4 Resize Text (AA)',
    fix: 'Write <meta name="viewport" content="width=device-width, initial-scale=1"> and nothing more.',
    find: ({ elements }) => elements.filter((el) => el.name === 'meta' && attr(el, 'name')?.toLowerCase() === 'viewport').flatMap((el) => {
      const settings = new Map((attr(el, 'content') ?? '').toLowerCase().split(/[,;]/).map((s) => s.split('=').map((x) => x.trim())));
      const scalable = settings.get('user-scalable');
      if (scalable === 'no' || scalable === '0') return [error(el, `user-scalable=${scalable} forbids zooming`)];
      const max = parseFloat(settings.get('maximum-scale'));
      return max < 2 ? [error(el, `maximum-scale=${settings.get('maximum-scale')} does not allow 200% zoom`)] : [];
    }),
  },
  {
    id: 'table-headers', wcag: '1.3.1 Info and Relationships (A)',
    fix: 'Mark the header cells: <tr><th scope="col">Plan</th><th scope="col">Price</th></tr>.',
    find: ({ elements }) => elements.filter((el) => el.name === 'table' && !removed(el) && !/^(?:none|presentation)$/.test(role(el))).flatMap((table) => {
      const own = elements.filter((el) => /^(?:tr|td|th|table)$/.test(el.name) && ancestor(el, (p) => p.name === 'table') === table);
      const rows = own.filter((el) => el.name === 'tr').map((tr) => own.filter((c) => /^t[dh]$/.test(c.name) && ancestor(c, (p) => p.name === 'tr') === tr).length);
      const isLayout = own.some((el) => el.name === 'table') || table.attrs.has('cellpadding') || table.attrs.has('border') && attr(table, 'border') === '0';
      const isData = rows.length >= 2 && rows.filter((n) => n >= 2).length >= 2;
      if (!isData || isLayout || own.some((el) => el.name === 'th' || /header$/.test(role(el)))) return [];
      return [warning(table, `table with ${rows.length} rows has no header cells`)];
    }),
  },
  {
    id: 'autoplay', wcag: '1.4.2 Audio Control (A), 2.2.2 Pause, Stop, Hide (A)',
    fix: 'Remove autoplay, or add controls. For a silent background loop, provide a pause button.',
    find: ({ elements }) => elements.filter((el) => /^(?:video|audio)$/.test(el.name) && el.attrs.has('autoplay') && !el.attrs.has('controls')).map((el) => (el.attrs.has('muted')
      ? warning(el, `${el.name} starts by itself and has no controls: make sure it can be paused`)
      : error(el, `${el.name} starts with sound and has no controls`))),
  },
  {
    id: 'frame-title', wcag: '4.1.2 Name, Role, Value (A)',
    fix: 'Say what is inside: <iframe title="Map of the office" ...>.',
    find: ({ elements, ids }) => elements.filter((el) => el.name === 'iframe' && !removed(el) && !/^(?:none|presentation)$/.test(role(el)) && attr(el, 'tabindex') !== '-1' && !nameOf(el, ids, { content: false }))
      .map((el) => error(el, 'iframe has no title')),
  },
];

const hasFocusable = (el) => el.children.some((c) => c.type === 'element' && (isFocusable(c) || hasFocusable(c)));
const hint = (name, known) => { const near = closest(name, known); return near ? `, did you mean ${near}?` : ''; };
/** Values such as {{ id }}, <%= id %>, {% if %} or ${id} are filled in later. */
const isTemplated = (value) => /[{}]|<%|%>|\$\{/.test(value);

function isLanguage(code) {
  if (!/^[a-z]{2,3}(?:-[a-z\d]+)*$/i.test(code)) return false;
  try {
    // An unknown subtag comes back unchanged: DisplayNames has no name for it.
    const language = new Intl.Locale(code).language;
    return new Intl.DisplayNames(['en'], { type: 'language' }).of(language).toLowerCase() !== language;
  } catch {
    return false;
  }
}
