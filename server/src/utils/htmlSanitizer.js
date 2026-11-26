import sanitizeHtml from 'sanitize-html';

const ALLOWED_TAGS = [
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'strike',
  'del',
  'code',
  'pre',
  'blockquote',
  'hr',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'ul',
  'ol',
  'li',
  'a',
  'img',
  'figure',
  'figcaption',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'colgroup',
  'col',
  'span',
  'div',
  'mark',
  'label',
  'input',
];

const SAFE_COLOR_REGEX = [
  /^#[0-9a-fA-F]{3,8}$/,
  /^rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)$/,
  /^rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*[\d.]+\s*\)$/,
  /^[a-zA-Z]{3,20}$/,
];

const ALLOWED_STYLES = {
  '*': {
    'text-align': [/^left$/, /^right$/, /^center$/, /^justify$/],
    color: SAFE_COLOR_REGEX,
    'background-color': SAFE_COLOR_REGEX,
    'font-size': [/^\d+(?:\.\d+)?(?:px|rem|em|%)$/],
    'font-family': [/^[a-zA-Z0-9\s,'"-]+$/],
    'padding-left': [/^\d+(?:\.\d+)?(?:px|rem|em)$/],
  },
  img: {
    width: [/^\d+(?:\.\d+)?(?:px|%)$/, /^auto$/],
    'max-width': [/^\d+(?:\.\d+)?(?:px|%)$/],
    height: [/^\d+(?:\.\d+)?(?:px|%)$/, /^auto$/],
    display: [/^block$/, /^inline-block$/],
    margin: [/^[0-9a-zA-Z\s.%-]+$/],
    'margin-left': [/^0$/, /^auto$/],
    'margin-right': [/^0$/, /^auto$/],
  },
  td: {
    'background-color': SAFE_COLOR_REGEX,
    width: [/^\d+(?:\.\d+)?(?:px|%)$/],
  },
  th: {
    'background-color': SAFE_COLOR_REGEX,
    width: [/^\d+(?:\.\d+)?(?:px|%)$/],
  },
};

/**
 * Sanitizes rich HTML content using a strict allowlist before persisting.
 * Blocks scripts, inline event handlers, javascript:/data: URLs, and unsafe embeds
 * while preserving Tiptap formatting, colors, alignment, tables, checklists, and media URLs.
 */
export function sanitizeRichHtml(dirtyHtml) {
  if (typeof dirtyHtml !== 'string') return '';
  if (!dirtyHtml.trim()) return '';

  return sanitizeHtml(dirtyHtml, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ['href', 'name', 'target', 'rel', 'title', 'class'],
      img: ['src', 'alt', 'title', 'width', 'height', 'style', 'data-align', 'data-width', 'class'],
      ul: ['data-type', 'class'],
      ol: ['start', 'type', 'class'],
      li: ['data-type', 'data-checked', 'class'],
      input: ['type', 'checked', 'disabled'],
      table: ['class', 'style'],
      th: ['colspan', 'rowspan', 'colwidth', 'style', 'class'],
      td: ['colspan', 'rowspan', 'colwidth', 'style', 'class'],
      col: ['style', 'span'],
      mark: ['data-color', 'style', 'class'],
      p: ['style', 'class'],
      h1: ['style', 'class'],
      h2: ['style', 'class'],
      h3: ['style', 'class'],
      h4: ['style', 'class'],
      h5: ['style', 'class'],
      h6: ['style', 'class'],
      span: ['style', 'class'],
      div: ['style', 'class'],
      figure: ['class', 'data-align'],
      figcaption: ['class'],
      pre: ['class'],
      code: ['class'],
    },
    allowedStyles: ALLOWED_STYLES,
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowedSchemesAppliedToAttributes: ['href', 'src'],
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => {
        const next = { ...attribs };
        if (next.target === '_blank') {
          next.rel = 'noopener noreferrer nofollow';
        }
        return { tagName, attribs: next };
      },
      input: (tagName, attribs) => {
        // Strictly permit read/interactive task list checkboxes only
        if (attribs.type !== 'checkbox') {
          return { tagName: 'span', attribs: {} };
        }
        return {
          tagName: 'input',
          attribs: {
            type: 'checkbox',
            ...(attribs.checked !== undefined ? { checked: attribs.checked } : {}),
          },
        };
      },
    },
  });
}
