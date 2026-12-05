import { getActivePage } from './operations.js';
import type { NodeStyles, PixelShiftDocument, PixelShiftNode } from './schema.js';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeUrl(raw: string, fallback = '#'): string {
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('#') || trimmed.startsWith('/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
}

const STYLE_PROP_MAP: Record<keyof NodeStyles, string> = {
  display: 'display',
  flexDirection: 'flex-direction',
  gap: 'gap',
  alignItems: 'align-items',
  justifyContent: 'justify-content',
  color: 'color',
  backgroundColor: 'background-color',
  fontSize: 'font-size',
  fontWeight: 'font-weight',
  lineHeight: 'line-height',
  textAlign: 'text-align',
  marginTop: 'margin-top',
  marginBottom: 'margin-bottom',
  padding: 'padding',
  width: 'width',
  maxWidth: 'max-width',
  height: 'height',
  borderRadius: 'border-radius',
  border: 'border'
};

function sanitizeCssValue(value: string): string {
  return value.replace(/[;{}<>]/g, '').trim();
}

function stylesToCssRules(styles: NodeStyles | undefined, indent = '  '): string[] {
  if (!styles) return [];
  const rules: string[] = [];
  for (const [key, cssProp] of Object.entries(STYLE_PROP_MAP)) {
    const rawVal = styles[key as keyof NodeStyles];
    if (typeof rawVal === 'string' && rawVal.trim().length > 0) {
      const clean = sanitizeCssValue(rawVal);
      if (clean) {
        rules.push(`${indent}${cssProp}: ${clean};`);
      }
    }
  }
  return rules;
}

function classNameForNode(node: PixelShiftNode): string {
  const safeId = node.id.replace(/[^a-zA-Z0-9_-]/g, '-');
  return `ps-${node.type}-${safeId}`;
}

function collectCss(node: PixelShiftNode, base: string[], tablet: string[], mobile: string[]): void {
  const cls = `.${classNameForNode(node)}`;

  const baseRules = stylesToCssRules(node.styles);
  if (baseRules.length > 0) {
    base.push(`${cls} {\n${baseRules.join('\n')}\n}`);
  }

  const tabletRules = stylesToCssRules(node.responsiveStyles.tablet, '    ');
  if (tabletRules.length > 0) {
    tablet.push(`  ${cls} {\n${tabletRules.join('\n')}\n  }`);
  }

  const mobileRules = stylesToCssRules(node.responsiveStyles.mobile, '    ');
  if (mobileRules.length > 0) {
    mobile.push(`  ${cls} {\n${mobileRules.join('\n')}\n  }`);
  }

  for (const child of node.children) {
    collectCss(child, base, tablet, mobile);
  }
}

function renderHtmlNode(node: PixelShiftNode, depth: number): string {
  const indent = '  '.repeat(depth);
  const cls = classNameForNode(node);

  if (node.type === 'root') {
    const childrenHtml = node.children.map((c) => renderHtmlNode(c, depth + 1)).join('\n');
    return `${indent}<main class="${cls}">\n${childrenHtml}\n${indent}</main>`;
  }

  if (node.type === 'section') {
    const childrenHtml = node.children.map((c) => renderHtmlNode(c, depth + 1)).join('\n');
    return `${indent}<section class="${cls}">\n${childrenHtml}\n${indent}</section>`;
  }

  if (node.type === 'container' || node.type === 'stack' || node.type === 'card') {
    const childrenHtml = node.children.map((c) => renderHtmlNode(c, depth + 1)).join('\n');
    return `${indent}<div class="${cls}">\n${childrenHtml}\n${indent}</div>`;
  }

  if (node.type === 'heading') {
    const level =
      typeof node.props.level === 'number' && node.props.level >= 1 && node.props.level <= 6
        ? node.props.level
        : 1;
    const text = escapeHtml(typeof node.props.text === 'string' ? node.props.text : '');
    return `${indent}<h${level} class="${cls}">${text}</h${level}>`;
  }

  if (node.type === 'paragraph') {
    const text = escapeHtml(typeof node.props.text === 'string' ? node.props.text : '');
    return `${indent}<p class="${cls}">${text}</p>`;
  }

  if (node.type === 'button') {
    const label = escapeHtml(typeof node.props.label === 'string' ? node.props.label : 'Button');
    const href = escapeHtml(
      sanitizeUrl(typeof node.props.href === 'string' ? node.props.href : '#', '#')
    );
    const variant =
      node.props.variant === 'secondary' || node.props.variant === 'outline'
        ? node.props.variant
        : 'primary';
    return `${indent}<a class="ps-btn ps-btn-${variant} ${cls}" href="${href}">${label}</a>`;
  }

  if (node.type === 'image') {
    const src = escapeHtml(
      sanitizeUrl(typeof node.props.src === 'string' ? node.props.src : '', '')
    );
    const alt = escapeHtml(typeof node.props.alt === 'string' ? node.props.alt : '');
    const fit =
      node.props.objectFit === 'contain' || node.props.objectFit === 'fill'
        ? node.props.objectFit
        : 'cover';
    return `${indent}<img class="${cls}" src="${src}" alt="${alt}" style="object-fit: ${fit};" loading="lazy" />`;
  }

  if (node.type === 'divider') {
    return `${indent}<hr class="ps-divider ${cls}" />`;
  }

  return '';
}

export interface HtmlCssExport {
  html: string;
  css: string;
  combinedHtml: string;
}

export function generateHtmlCss(doc: PixelShiftDocument): HtmlCssExport {
  const page = getActivePage(doc);
  const baseBlocks: string[] = [
    `*, *::before, *::after { box-sizing: border-box; }`,
    `body { margin: 0; font-family: system-ui, -apple-system, sans-serif; color: #111827; background: #ffffff; }`,
    `main { margin: 0 auto; }`,
    `.ps-btn { display: inline-block; text-decoration: none; cursor: pointer; }`,
    `.ps-btn-primary { background: #2563eb; color: #ffffff; }`,
    `.ps-btn-secondary { background: #e5e7eb; color: #111827; }`,
    `.ps-btn-outline { background: transparent; color: #2563eb; border: 1px solid #2563eb; }`,
    `.ps-divider { border: 0; border-top: 1px solid #dce1ea; }`
  ];
  const tabletBlocks: string[] = [];
  const mobileBlocks: string[] = [];

  collectCss(page.root, baseBlocks, tabletBlocks, mobileBlocks);

  if (tabletBlocks.length > 0) {
    baseBlocks.push(`@media (max-width: 1024px) {\n${tabletBlocks.join('\n')}\n}`);
  }
  if (mobileBlocks.length > 0) {
    baseBlocks.push(`@media (max-width: 640px) {\n${mobileBlocks.join('\n')}\n}`);
  }

  const css = baseBlocks.join('\n\n');
  const bodyHtml = renderHtmlNode(page.root, 2);
  const pageTitle = escapeHtml(`${doc.title} — ${page.name}`);

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${pageTitle}</title>
    <link rel="stylesheet" href="./styles.css" />
  </head>
  <body>
${bodyHtml}
  </body>
</html>`;

  const combinedHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${pageTitle}</title>
    <style>
${css}
    </style>
  </head>
  <body>
${bodyHtml}
  </body>
</html>`;

  return { html, css, combinedHtml };
}

function renderJsxNode(node: PixelShiftNode, depth: number): string {
  const indent = '  '.repeat(depth);
  const cls = classNameForNode(node);

  if (node.type === 'root') {
    const childrenJsx = node.children.map((c) => renderJsxNode(c, depth + 1)).join('\n');
    return `${indent}<main className="${cls}">\n${childrenJsx}\n${indent}</main>`;
  }

  if (node.type === 'section') {
    const childrenJsx = node.children.map((c) => renderJsxNode(c, depth + 1)).join('\n');
    return `${indent}<section className="${cls}">\n${childrenJsx}\n${indent}</section>`;
  }

  if (node.type === 'container' || node.type === 'stack' || node.type === 'card') {
    const childrenJsx = node.children.map((c) => renderJsxNode(c, depth + 1)).join('\n');
    return `${indent}<div className="${cls}">\n${childrenJsx}\n${indent}</div>`;
  }

  if (node.type === 'heading') {
    const level =
      typeof node.props.level === 'number' && node.props.level >= 1 && node.props.level <= 6
        ? node.props.level
        : 1;
    const text = JSON.stringify(typeof node.props.text === 'string' ? node.props.text : '');
    return `${indent}<h${level} className="${cls}">{${text}}</h${level}>`;
  }

  if (node.type === 'paragraph') {
    const text = JSON.stringify(typeof node.props.text === 'string' ? node.props.text : '');
    return `${indent}<p className="${cls}">{${text}}</p>`;
  }

  if (node.type === 'button') {
    const label = JSON.stringify(typeof node.props.label === 'string' ? node.props.label : 'Button');
    const href = JSON.stringify(
      sanitizeUrl(typeof node.props.href === 'string' ? node.props.href : '#', '#')
    );
    const variant =
      node.props.variant === 'secondary' || node.props.variant === 'outline'
        ? node.props.variant
        : 'primary';
    return `${indent}<a className="ps-btn ps-btn-${variant} ${cls}" href={${href}}>{${label}}</a>`;
  }

  if (node.type === 'image') {
    const src = JSON.stringify(
      sanitizeUrl(typeof node.props.src === 'string' ? node.props.src : '', '')
    );
    const alt = JSON.stringify(typeof node.props.alt === 'string' ? node.props.alt : '');
    const fit =
      node.props.objectFit === 'contain' || node.props.objectFit === 'fill'
        ? node.props.objectFit
        : 'cover';
    return `${indent}<img className="${cls}" src={${src}} alt={${alt}} style={{ objectFit: '${fit}' }} loading="lazy" />`;
  }

  if (node.type === 'divider') {
    return `${indent}<hr className="ps-divider ${cls}" />`;
  }

  return '';
}

export interface ReactTsxExport {
  tsx: string;
  css: string;
}

export function generateReactTsx(doc: PixelShiftDocument): ReactTsxExport {
  const page = getActivePage(doc);
  const { css } = generateHtmlCss(doc);
  const componentName =
    page.name
      .replace(/[^a-zA-Z0-9]+/g, ' ')
      .trim()
      .split(/\s+/)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join('') || 'GeneratedPage';

  const jsxBody = renderJsxNode(page.root, 2);

  const tsx = `import './${componentName}.css';

export function ${componentName}() {
  return (
${jsxBody}
  );
}

export default ${componentName};
`;

  return { tsx, css };
}
