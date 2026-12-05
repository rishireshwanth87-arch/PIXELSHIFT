import { describe, expect, it } from 'vitest';
import {
  addNode,
  addPage,
  createDefaultDocument,
  createNode,
  createTemplateDocument,
  deletePage,
  deserializeDocument,
  DocumentOperationError,
  duplicateNode,
  findNode,
  generateHtmlCss,
  generateReactTsx,
  getActivePage,
  moveNode,
  PixelShiftDocumentSchema,
  removeNode,
  SCHEMA_VERSION,
  serializeDocument,
  switchPage,
  updateNode
} from '../index.js';

describe('PIXELSHIFT Document Schema & Operations', () => {
  it('creates a valid default document with explicit schemaVersion', () => {
    const doc = createDefaultDocument();
    expect(doc.schemaVersion).toBe(SCHEMA_VERSION);
    const parsed = PixelShiftDocumentSchema.safeParse(doc);
    expect(parsed.success).toBe(true);
  });

  it('supports all 9 templates and card component nesting', () => {
    const ids = ['starter', 'blank', 'landing', 'portfolio', 'saas', 'agency', 'startup', 'personal', 'product'] as const;
    for (const id of ids) {
      const tpl = createTemplateDocument(id);
      expect(PixelShiftDocumentSchema.safeParse(tpl).success).toBe(true);
    }

    const portfolio = createTemplateDocument('portfolio');
    expect(getActivePage(portfolio).root.children[1]?.children[0]?.type).toBe('card');
  });

  it('finds nodes by id in nested containers', () => {
    const landing = createTemplateDocument('landing');
    const root = getActivePage(landing).root;
    expect(findNode(root, 'node_hero_btn_primary')?.type).toBe('button');
    expect(findNode(root, 'missing_id')).toBeNull();
  });

  it('adds nested containers and leaf nodes immutably and validates nesting', () => {
    const doc = createDefaultDocument();
    const section = createNode('section', { id: 'node_sec_1' });
    const stack = createNode('stack', { id: 'node_stack_1' });
    const button = createNode('button', {
      id: 'node_btn_1',
      props: { label: 'Click', href: 'https://example.com', variant: 'primary' }
    });

    const d1 = addNode(doc, 'node_root_home', section);
    const d2 = addNode(d1, 'node_sec_1', stack);
    const d3 = addNode(d2, 'node_stack_1', button);

    expect(findNode(getActivePage(d3).root, 'node_btn_1')?.props.label).toBe('Click');

    // Disallow nesting a section inside a stack
    const badSection = createNode('section', { id: 'node_sec_bad' });
    expect(() => addNode(d3, 'node_stack_1', badSection)).toThrow(DocumentOperationError);

    // Disallow nesting a paragraph inside a button
    const badP = createNode('paragraph', { id: 'node_p_bad' });
    expect(() => addNode(d3, 'node_btn_1', badP)).toThrow(DocumentOperationError);
  });

  it('updates node props, base styles, and responsiveStyles immutably', () => {
    const doc = createDefaultDocument();
    const updated = updateNode(doc, 'node_heading_intro', {
      props: { text: 'Updated Title', level: 2 },
      styles: { color: '#2563eb', textAlign: 'center' },
      responsiveStyles: {
        tablet: { fontSize: '28px' },
        mobile: { fontSize: '22px' }
      }
    });

    const originalNode = findNode(getActivePage(doc).root, 'node_heading_intro');
    const updatedNode = findNode(getActivePage(updated).root, 'node_heading_intro');

    expect(originalNode?.props.text).toBe('Welcome to PIXELSHIFT');
    expect(updatedNode?.props.text).toBe('Updated Title');
    expect(updatedNode?.responsiveStyles.tablet?.fontSize).toBe('28px');
    expect(updatedNode?.responsiveStyles.mobile?.fontSize).toBe('22px');

    expect(() =>
      updateNode(doc, 'node_heading_intro', { props: { level: 9 } })
    ).toThrow(DocumentOperationError);
  });

  it('moves nodes cleanly and blocks invalid moves', () => {
    const doc = createDefaultDocument();
    const moved = moveNode(doc, 'node_paragraph_intro', 'node_root_home', 0);
    const children = getActivePage(moved).root.children;

    expect(children.map((c) => c.id)).toEqual(['node_paragraph_intro', 'node_heading_intro']);
    expect(() => moveNode(doc, 'node_root_home', 'node_root_home', 0)).toThrow(
      DocumentOperationError
    );
  });

  it('removes and duplicates child nodes immutably and refuses on root', () => {
    const doc = createDefaultDocument();
    const { document: duped, duplicatedId } = duplicateNode(doc, 'node_heading_intro');
    expect(getActivePage(duped).root.children).toHaveLength(3);
    expect(duplicatedId).not.toBe('node_heading_intro');
    expect(() => duplicateNode(doc, 'node_root_home')).toThrow(DocumentOperationError);

    const next = removeNode(doc, 'node_paragraph_intro');
    expect(getActivePage(next).root.children).toHaveLength(1);
    expect(() => removeNode(next, 'node_root_home')).toThrow(DocumentOperationError);
  });

  it('supports adding, switching, and deleting pages', () => {
    const doc = createDefaultDocument();
    const withAbout = addPage(doc, 'About');
    expect(withAbout.pages).toHaveLength(2);
    expect(getActivePage(withAbout).name).toBe('About');

    const switchedBack = switchPage(withAbout, 'page_home');
    expect(getActivePage(switchedBack).id).toBe('page_home');

    const afterDelete = deletePage(switchedBack, withAbout.pages[1]!.id);
    expect(afterDelete.pages).toHaveLength(1);
    expect(() => deletePage(afterDelete, 'page_home')).toThrow(DocumentOperationError);
  });

  it('serializes and deserializes a document round-trip without losing structure', () => {
    const doc = createTemplateDocument('landing');
    const json = serializeDocument(doc);
    const restored = deserializeDocument(json);

    expect(restored.ok).toBe(true);
    if (restored.ok) {
      expect(restored.document.schemaVersion).toBe(SCHEMA_VERSION);
      expect(findNode(getActivePage(restored.document).root, 'node_hero_btn_primary')?.type).toBe(
        'button'
      );
    }
  });

  it('rejects malformed JSON and unsupported schema versions clearly', () => {
    expect(deserializeDocument('{ invalid json').ok).toBe(false);

    const doc = createDefaultDocument();
    const wrongVersion = JSON.stringify({ ...doc, schemaVersion: '9.9.9' });
    const rejected = deserializeDocument(wrongVersion);
    expect(rejected.ok).toBe(false);
    if (!rejected.ok) {
      expect(rejected.error).toContain('schemaVersion');
    }
  });

  it('generates XSS-safe HTML/CSS and React/TSX exports including responsive media queries', () => {
    let doc = createDefaultDocument();
    doc = updateNode(doc, 'node_heading_intro', {
      props: { text: '<script>alert(1)</script> Safe Title', level: 1 },
      responsiveStyles: { mobile: { fontSize: '24px' } }
    });
    doc = addNode(
      doc,
      'node_root_home',
      createNode('button', {
        id: 'node_xss_btn',
        props: { label: 'Click', href: 'javascript:alert(1)', variant: 'primary' }
      })
    );

    const htmlCss = generateHtmlCss(doc);
    expect(htmlCss.html).not.toContain('<script>');
    expect(htmlCss.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(htmlCss.html).not.toContain('javascript:');
    expect(htmlCss.css).toContain('@media (max-width: 640px)');
    expect(htmlCss.css).toContain('font-size: 24px;');

    const reactTsx = generateReactTsx(doc);
    expect(reactTsx.tsx).toContain('export function Home()');
    expect(reactTsx.tsx).not.toContain('javascript:');
  });
});
