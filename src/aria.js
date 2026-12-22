// WAI-ARIA 1.2 roles (abstract ones left out), plus image/comment/mark/suggestion from 1.3 and the graphics module.
export const ROLES = new Set(('alert alertdialog application article banner blockquote button caption cell checkbox code columnheader combobox '
  + 'complementary contentinfo definition deletion dialog directory document emphasis feed figure form generic grid gridcell group heading '
  + 'img insertion link list listbox listitem log main marquee math menu menubar menuitem menuitemcheckbox menuitemradio meter navigation none note '
  + 'option paragraph presentation progressbar radio radiogroup region row rowgroup rowheader scrollbar search searchbox separator slider '
  + 'spinbutton status strong subscript superscript switch tab table tablist tabpanel term textbox time timer toolbar tooltip tree treegrid '
  + 'treeitem image comment mark suggestion graphics-document graphics-object graphics-symbol').split(' '));

export const isRole = (role) => ROLES.has(role) || /^doc-[a-z]+$/.test(role);

export const ARIA_ATTRIBUTES = new Set(('activedescendant atomic autocomplete braillelabel brailleroledescription busy checked colcount colindex '
  + 'colindextext colspan controls current describedby description details disabled dropeffect errormessage expanded flowto grabbed haspopup '
  + 'hidden invalid keyshortcuts label labelledby level live modal multiline multiselectable orientation owns placeholder posinset pressed '
  + 'readonly relevant required roledescription rowcount rowindex rowindextext rowspan selected setsize sort valuemax valuemin valuenow '
  + 'valuetext').split(' ').map((n) => `aria-${n}`));

/** Attributes whose value is a list of ids. */
export const ID_REFS = ['aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-owns', 'aria-details', 'aria-errormessage', 'aria-activedescendant', 'aria-flowto'];

export const CLICKABLE_ROLES = new Set('button link checkbox radio switch tab menuitem menuitemcheckbox menuitemradio option combobox slider spinbutton textbox searchbox treeitem gridcell'.split(' '));

/** The closest known name within two edits, for typos such as aria-labeledby. */
export function closest(name, candidates) {
  let best = null;
  let distance = 3;
  for (const candidate of candidates) {
    const d = edits(name, candidate);
    if (d < distance) { best = candidate; distance = d; }
  }
  return best;
}

function edits(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
