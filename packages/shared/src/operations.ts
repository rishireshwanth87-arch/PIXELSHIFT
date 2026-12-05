import { COMPONENT_REGISTRY, validateNesting } from './registry.js';
import {
  PixelShiftDocumentSchema,
  PixelShiftNodeSchema,
  SCHEMA_VERSION,
  type ComponentType,
  type NodeStyles,
  type PixelShiftDocument,
  type PixelShiftNode,
  type PixelShiftPage,
  type ResponsiveStyles
} from './schema.js';

export class DocumentOperationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DocumentOperationError';
  }
}

export function createNodeId(prefix = 'node'): string {
  const random =
    typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function'
      ? globalThis.crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${random}`;
}

export function createNode(
  type: Exclude<ComponentType, 'root'>,
  overrides?: Partial<
    Pick<PixelShiftNode, 'id' | 'props' | 'styles' | 'responsiveStyles' | 'children'>
  >
): PixelShiftNode {
  const def = COMPONENT_REGISTRY[type];
  const candidate: PixelShiftNode = {
    id: overrides?.id ?? createNodeId(type),
    type,
    props: {
      ...def.defaultProps,
      ...(overrides?.props ?? {})
    },
    styles: {
      ...def.defaultStyles,
      ...(overrides?.styles ?? {})
    },
    responsiveStyles: {
      ...(overrides?.responsiveStyles ?? {})
    },
    children: overrides?.children ?? []
  };

  const parsed = PixelShiftNodeSchema.safeParse(candidate);
  if (!parsed.success) {
    throw new DocumentOperationError(
      `Invalid node configuration for "${type}": ${parsed.error.issues[0]?.message ?? 'validation failed'}`
    );
  }
  return parsed.data;
}

export type TemplateId =
  | 'starter'
  | 'blank'
  | 'landing'
  | 'portfolio'
  | 'saas'
  | 'agency'
  | 'startup'
  | 'personal'
  | 'product';

function buildDocumentShell(title: string, children: PixelShiftNode[]): PixelShiftDocument {
  const root: PixelShiftNode = {
    id: 'node_root_home',
    type: 'root',
    props: { title: 'Home' },
    styles: { ...COMPONENT_REGISTRY.root.defaultStyles },
    responsiveStyles: {},
    children
  };
  return {
    schemaVersion: SCHEMA_VERSION,
    id: createNodeId('doc'),
    title,
    updatedAt: new Date().toISOString(),
    activePageId: 'page_home',
    pages: [{ id: 'page_home', name: 'Home', slug: '/', root }]
  };
}

export function createTemplateDocument(templateId: TemplateId = 'starter'): PixelShiftDocument {
  if (templateId === 'blank') {
    return buildDocumentShell('Blank Project', []);
  }

  if (templateId === 'portfolio') {
    return buildDocumentShell('Creative Portfolio', [
      createNode('section', {
        props: { label: 'Intro Hero' },
        styles: { padding: '40px 28px', marginBottom: '20px', borderRadius: '10px', border: '1px solid #303746', backgroundColor: '#191D26' },
        children: [
          createNode('heading', {
            props: { text: 'Designing interfaces with precision & intent.', level: 1 },
            styles: { fontSize: '36px', fontWeight: '700', color: '#F1F4FA', marginBottom: '12px' }
          }),
          createNode('paragraph', {
            props: { text: 'Independent frontend engineer & creative developer crafting fast, accessible web experiences.' },
            styles: { fontSize: '16px', color: '#A2AABB', marginBottom: '20px', maxWidth: '600px' }
          }),
          createNode('button', {
            props: { label: 'Explore Selected Work', href: '#work', variant: 'primary' }
          })
        ]
      }),
      createNode('stack', {
        props: { label: 'Featured Projects' },
        styles: { display: 'flex', flexDirection: 'row', gap: '16px', alignItems: 'stretch' },
        children: [
          createNode('card', {
            props: { label: 'Project 01' },
            styles: { padding: '20px', borderRadius: '10px', border: '1px solid #303746', backgroundColor: '#222835', width: '100%' },
            children: [
              createNode('heading', { props: { text: '01 / Design System', level: 3 }, styles: { fontSize: '18px', fontWeight: '600', color: '#F1F4FA', marginBottom: '8px' } }),
              createNode('paragraph', { props: { text: 'Token-driven component library built for React & TypeScript.' }, styles: { fontSize: '14px', color: '#A2AABB', marginBottom: '0px' } })
            ]
          }),
          createNode('card', {
            props: { label: 'Project 02' },
            styles: { padding: '20px', borderRadius: '10px', border: '1px solid #303746', backgroundColor: '#222835', width: '100%' },
            children: [
              createNode('heading', { props: { text: '02 / Visual Editor', level: 3 }, styles: { fontSize: '18px', fontWeight: '600', color: '#F1F4FA', marginBottom: '8px' } }),
              createNode('paragraph', { props: { text: 'Browser-based layout builder with clean TSX code generation.' }, styles: { fontSize: '14px', color: '#A2AABB', marginBottom: '0px' } })
            ]
          })
        ]
      })
    ]);
  }

  if (templateId === 'saas') {
    return buildDocumentShell('SaaS Landing Page', [
      createNode('section', {
        props: { label: 'SaaS Hero' },
        styles: { padding: '44px 32px', marginBottom: '20px', borderRadius: '12px', border: '1px solid #303746', backgroundColor: '#191D26' },
        children: [
          createNode('heading', {
            props: { text: 'Build & ship modern web apps 10x faster.', level: 1 },
            styles: { fontSize: '38px', fontWeight: '700', color: '#F1F4FA', textAlign: 'center', marginBottom: '14px' }
          }),
          createNode('paragraph', {
            props: { text: 'Unified visual canvas, strict Zod schemas, and zero-lock-in React + TypeScript export.' },
            styles: { fontSize: '16px', color: '#A2AABB', textAlign: 'center', marginBottom: '22px' }
          }),
          createNode('stack', {
            props: { label: 'CTA Row' },
            styles: { display: 'flex', flexDirection: 'row', gap: '12px', justifyContent: 'center', alignItems: 'center' },
            children: [
              createNode('button', { props: { label: 'Start Free', href: '#start', variant: 'primary' } }),
              createNode('button', { props: { label: 'View Pricing', href: '#pricing', variant: 'outline' } })
            ]
          })
        ]
      })
    ]);
  }

  if (templateId === 'agency') {
    return buildDocumentShell('Digital Studio & Agency', [
      createNode('section', {
        props: { label: 'Studio Header' },
        styles: { padding: '40px 28px', borderRadius: '10px', border: '1px solid #303746', backgroundColor: '#191D26' },
        children: [
          createNode('heading', {
            props: { text: 'We craft digital products that stand out.', level: 1 },
            styles: { fontSize: '38px', fontWeight: '700', color: '#F1F4FA', marginBottom: '12px' }
          }),
          createNode('paragraph', {
            props: { text: 'Brand systems, interactive web experiences, and frontend engineering from concept to launch.' },
            styles: { fontSize: '16px', color: '#A2AABB', marginBottom: '20px' }
          }),
          createNode('divider', {}),
          createNode('button', { props: { label: 'Start a Project', href: '#contact', variant: 'primary' } })
        ]
      })
    ]);
  }

  if (templateId === 'startup') {
    return buildDocumentShell('Startup Launch', [
      createNode('section', {
        props: { label: 'Launch Banner' },
        styles: { padding: '40px 28px', borderRadius: '10px', border: '1px solid #303746', backgroundColor: '#191D26' },
        children: [
          createNode('heading', {
            props: { text: 'The next-generation developer workspace.', level: 1 },
            styles: { fontSize: '36px', fontWeight: '700', color: '#F1F4FA', marginBottom: '12px' }
          }),
          createNode('paragraph', {
            props: { text: 'Join thousands of builders prototyping visually without giving up clean code.' },
            styles: { fontSize: '16px', color: '#A2AABB', marginBottom: '20px' }
          }),
          createNode('button', { props: { label: 'Request Early Access', href: '#waitlist', variant: 'primary' } })
        ]
      })
    ]);
  }

  if (templateId === 'personal') {
    return buildDocumentShell('Personal Website', [
      createNode('container', {
        props: { label: 'Bio Container' },
        styles: { padding: '32px', maxWidth: '680px' },
        children: [
          createNode('heading', {
            props: { text: 'Hello, I build thoughtful software.', level: 1 },
            styles: { fontSize: '34px', fontWeight: '700', color: '#F1F4FA', marginBottom: '14px' }
          }),
          createNode('paragraph', {
            props: { text: 'Writing about frontend architecture, design systems, and creative web engineering.' },
            styles: { fontSize: '16px', color: '#A2AABB', marginBottom: '20px' }
          }),
          createNode('button', { props: { label: 'Get in Touch', href: '#contact', variant: 'outline' } })
        ]
      })
    ]);
  }

  if (templateId === 'product') {
    return buildDocumentShell('Product Landing Page', [
      createNode('section', {
        props: { label: 'Product Showcase' },
        styles: { padding: '36px 28px', borderRadius: '12px', border: '1px solid #303746', backgroundColor: '#191D26' },
        children: [
          createNode('heading', {
            props: { text: 'Precision tools for modern teams.', level: 1 },
            styles: { fontSize: '36px', fontWeight: '700', color: '#F1F4FA', marginBottom: '12px' }
          }),
          createNode('paragraph', {
            props: { text: 'Designed from first principles for speed, clarity, and effortless collaboration.' },
            styles: { fontSize: '16px', color: '#A2AABB', marginBottom: '18px' }
          }),
          createNode('image', {
            props: {
              src: 'https://placehold.co/800x360/191D26/3978F6?text=Product+Preview',
              alt: 'Product interface showcase',
              objectFit: 'cover'
            }
          }),
          createNode('button', { props: { label: 'Order Now', href: '#buy', variant: 'primary' } })
        ]
      })
    ]);
  }

  if (templateId === 'landing') {
    const heroSection = createNode('section', {
      id: 'node_hero_section',
      props: { label: 'Hero Section' },
      styles: {
        padding: '48px 32px',
        marginBottom: '24px',
        borderRadius: '12px',
        backgroundColor: '#eff6ff',
        border: '1px solid #bfdbfe'
      },
      children: [
        createNode('heading', {
          id: 'node_hero_h1',
          props: { text: 'Ship clean frontend code visually.', level: 1 },
          styles: {
            fontSize: '40px',
            fontWeight: '700',
            lineHeight: '1.15',
            color: '#0f172a',
            marginBottom: '16px'
          }
        }),
        createNode('paragraph', {
          id: 'node_hero_p',
          props: {
            text: 'Design structured layouts with real CSS tokens, inspect responsive overrides, and export production-ready HTML/CSS or React TypeScript.'
          },
          styles: {
            fontSize: '18px',
            lineHeight: '1.6',
            color: '#334155',
            maxWidth: '640px',
            marginBottom: '24px'
          }
        }),
        createNode('stack', {
          id: 'node_hero_cta_row',
          props: { label: 'CTA Row' },
          styles: {
            display: 'flex',
            flexDirection: 'row',
            gap: '12px',
            alignItems: 'center'
          },
          children: [
            createNode('button', {
              id: 'node_hero_btn_primary',
              props: { label: 'Start Building', href: '#builder', variant: 'primary' }
            }),
            createNode('button', {
              id: 'node_hero_btn_secondary',
              props: { label: 'View Docs', href: '#docs', variant: 'outline' }
            })
          ]
        })
      ]
    });

    const root: PixelShiftNode = {
      id: 'node_root_home',
      type: 'root',
      props: { title: 'Home' },
      styles: { ...COMPONENT_REGISTRY.root.defaultStyles },
      responsiveStyles: {},
      children: [heroSection]
    };

    return {
      schemaVersion: SCHEMA_VERSION,
      id: createNodeId('doc'),
      title: 'Landing Page Starter',
      updatedAt: new Date().toISOString(),
      activePageId: 'page_home',
      pages: [{ id: 'page_home', name: 'Home', slug: '/', root }]
    };
  }

  const heading = createNode('heading', {
    id: 'node_heading_intro',
    props: {
      text: 'Welcome to PIXELSHIFT',
      level: 1
    }
  });

  const paragraph = createNode('paragraph', {
    id: 'node_paragraph_intro',
    props: {
      text: 'Add Section, Stack, Heading, Paragraph, Button, or Image blocks from the component library, customize responsive styles, and export clean HTML/CSS or React TSX.'
    }
  });

  const root: PixelShiftNode = {
    id: 'node_root_home',
    type: 'root',
    props: { title: 'Home' },
    styles: { ...COMPONENT_REGISTRY.root.defaultStyles },
    responsiveStyles: {},
    children: [heading, paragraph]
  };

  return {
    schemaVersion: SCHEMA_VERSION,
    id: 'doc_pixelshift_starter',
    title: 'Untitled Project',
    updatedAt: new Date().toISOString(),
    activePageId: 'page_home',
    pages: [
      {
        id: 'page_home',
        name: 'Home',
        slug: '/',
        root
      }
    ]
  };
}

export function createDefaultDocument(): PixelShiftDocument {
  return createTemplateDocument('starter');
}

export function getActivePage(doc: PixelShiftDocument): PixelShiftPage {
  const page = doc.pages.find((p) => p.id === doc.activePageId);
  if (!page) {
    throw new DocumentOperationError(`Active page "${doc.activePageId}" was not found`);
  }
  return page;
}

function validateAndCommitDocument(doc: PixelShiftDocument): PixelShiftDocument {
  const parsed = PixelShiftDocumentSchema.safeParse(doc);
  if (!parsed.success) {
    throw new DocumentOperationError(
      `Document validation failed: ${parsed.error.issues[0]?.message ?? 'unknown error'}`
    );
  }
  return parsed.data;
}

function updateActivePageRoot(
  doc: PixelShiftDocument,
  nextRoot: PixelShiftNode
): PixelShiftDocument {
  return validateAndCommitDocument({
    ...doc,
    updatedAt: new Date().toISOString(),
    pages: doc.pages.map((page) =>
      page.id === doc.activePageId ? { ...page, root: nextRoot } : page
    )
  });
}

export function findNode(root: PixelShiftNode, nodeId: string): PixelShiftNode | null {
  if (root.id === nodeId) return root;
  for (const child of root.children) {
    const match = findNode(child, nodeId);
    if (match) return match;
  }
  return null;
}

export function findParentAndIndex(
  current: PixelShiftNode,
  nodeId: string
): { parent: PixelShiftNode; index: number } | null {
  for (let i = 0; i < current.children.length; i += 1) {
    const child = current.children[i];
    if (!child) continue;
    if (child.id === nodeId) {
      return { parent: current, index: i };
    }
    const nested = findParentAndIndex(child, nodeId);
    if (nested) return nested;
  }
  return null;
}

function insertIntoTree(
  current: PixelShiftNode,
  parentId: string,
  nodeToInsert: PixelShiftNode,
  index?: number
): PixelShiftNode {
  if (current.id === parentId) {
    const clampedIndex =
      typeof index === 'number'
        ? Math.max(0, Math.min(index, current.children.length))
        : current.children.length;
    const nextChildren = [
      ...current.children.slice(0, clampedIndex),
      nodeToInsert,
      ...current.children.slice(clampedIndex)
    ];
    return { ...current, children: nextChildren };
  }

  return {
    ...current,
    children: current.children.map((child) =>
      insertIntoTree(child, parentId, nodeToInsert, index)
    )
  };
}

function removeFromTree(current: PixelShiftNode, nodeId: string): PixelShiftNode {
  return {
    ...current,
    children: current.children
      .filter((child) => child.id !== nodeId)
      .map((child) => removeFromTree(child, nodeId))
  };
}

function mapTree(
  current: PixelShiftNode,
  nodeId: string,
  updater: (node: PixelShiftNode) => PixelShiftNode
): PixelShiftNode {
  if (current.id === nodeId) {
    return updater(current);
  }
  return {
    ...current,
    children: current.children.map((child) => mapTree(child, nodeId, updater))
  };
}

export function addNode(
  doc: PixelShiftDocument,
  parentId: string,
  node: PixelShiftNode,
  index?: number
): PixelShiftDocument {
  const page = getActivePage(doc);
  const parent = findNode(page.root, parentId);
  if (!parent) {
    throw new DocumentOperationError(`Parent node "${parentId}" not found`);
  }
  if (!validateNesting(parent.type, node.type)) {
    throw new DocumentOperationError(
      `Component "${node.type}" cannot be nested inside "${parent.type}"`
    );
  }
  if (findNode(page.root, node.id)) {
    throw new DocumentOperationError(`Duplicate node id "${node.id}"`);
  }

  const parsedNode = PixelShiftNodeSchema.safeParse(node);
  if (!parsedNode.success) {
    throw new DocumentOperationError(
      `Invalid node "${node.id}": ${parsedNode.error.issues[0]?.message ?? 'validation failed'}`
    );
  }

  const nextRoot = insertIntoTree(page.root, parentId, parsedNode.data, index);
  return updateActivePageRoot(doc, nextRoot);
}

export function removeNode(doc: PixelShiftDocument, nodeId: string): PixelShiftDocument {
  const page = getActivePage(doc);
  if (page.root.id === nodeId) {
    throw new DocumentOperationError('Cannot remove the root page node');
  }
  if (!findNode(page.root, nodeId)) {
    throw new DocumentOperationError(`Node "${nodeId}" not found`);
  }

  const nextRoot = removeFromTree(page.root, nodeId);
  return updateActivePageRoot(doc, nextRoot);
}

function cloneNodeWithFreshIds(node: PixelShiftNode): PixelShiftNode {
  return {
    ...node,
    id: createNodeId(node.type),
    props: { ...node.props },
    styles: { ...node.styles },
    responsiveStyles: {
      tablet: node.responsiveStyles.tablet ? { ...node.responsiveStyles.tablet } : undefined,
      mobile: node.responsiveStyles.mobile ? { ...node.responsiveStyles.mobile } : undefined
    },
    children: node.children.map(cloneNodeWithFreshIds)
  };
}

export function duplicateNode(
  doc: PixelShiftDocument,
  nodeId: string
): { document: PixelShiftDocument; duplicatedId: string } {
  const page = getActivePage(doc);
  if (page.root.id === nodeId) {
    throw new DocumentOperationError('Cannot duplicate the root page node');
  }
  const loc = findParentAndIndex(page.root, nodeId);
  if (!loc) {
    throw new DocumentOperationError(`Node "${nodeId}" not found`);
  }
  const existing = loc.parent.children[loc.index]!;
  const cloned = cloneNodeWithFreshIds(existing);
  const nextDoc = addNode(doc, loc.parent.id, cloned, loc.index + 1);
  return { document: nextDoc, duplicatedId: cloned.id };
}

export interface NodeUpdatePatch {
  props?: Record<string, unknown>;
  styles?: Partial<NodeStyles>;
  responsiveStyles?: {
    tablet?: Partial<NodeStyles>;
    mobile?: Partial<NodeStyles>;
  };
}

export function updateNode(
  doc: PixelShiftDocument,
  nodeId: string,
  patch: NodeUpdatePatch
): PixelShiftDocument {
  const page = getActivePage(doc);
  const existing = findNode(page.root, nodeId);
  if (!existing) {
    throw new DocumentOperationError(`Node "${nodeId}" not found`);
  }

  const nextRoot = mapTree(page.root, nodeId, (node) => {
    const nextResponsive: ResponsiveStyles = patch.responsiveStyles
      ? {
          tablet: patch.responsiveStyles.tablet
            ? { ...(node.responsiveStyles.tablet ?? {}), ...patch.responsiveStyles.tablet }
            : node.responsiveStyles.tablet,
          mobile: patch.responsiveStyles.mobile
            ? { ...(node.responsiveStyles.mobile ?? {}), ...patch.responsiveStyles.mobile }
            : node.responsiveStyles.mobile
        }
      : node.responsiveStyles;

    const updated: PixelShiftNode = {
      ...node,
      props: patch.props ? { ...node.props, ...patch.props } : node.props,
      styles: patch.styles ? { ...node.styles, ...patch.styles } : node.styles,
      responsiveStyles: nextResponsive
    };

    const parsed = PixelShiftNodeSchema.safeParse(updated);
    if (!parsed.success) {
      throw new DocumentOperationError(
        `Invalid update for node "${nodeId}": ${parsed.error.issues[0]?.message ?? 'validation failed'}`
      );
    }
    return parsed.data;
  });

  return updateActivePageRoot(doc, nextRoot);
}

export function moveNode(
  doc: PixelShiftDocument,
  nodeId: string,
  targetParentId: string,
  targetIndex: number
): PixelShiftDocument {
  const page = getActivePage(doc);
  if (page.root.id === nodeId) {
    throw new DocumentOperationError('Cannot move the root page node');
  }

  const nodeToMove = findNode(page.root, nodeId);
  if (!nodeToMove) {
    throw new DocumentOperationError(`Node "${nodeId}" not found`);
  }

  const targetParent = findNode(page.root, targetParentId);
  if (!targetParent) {
    throw new DocumentOperationError(`Target parent "${targetParentId}" not found`);
  }

  if (findNode(nodeToMove, targetParentId)) {
    throw new DocumentOperationError('Cannot move a node into itself or its descendant');
  }

  if (!validateNesting(targetParent.type, nodeToMove.type)) {
    throw new DocumentOperationError(
      `Component "${nodeToMove.type}" cannot be placed inside "${targetParent.type}"`
    );
  }

  const currentLoc = findParentAndIndex(page.root, nodeId);
  let adjustedIndex = targetIndex;
  if (currentLoc && currentLoc.parent.id === targetParentId && currentLoc.index < targetIndex) {
    adjustedIndex = Math.max(0, targetIndex - 1);
  }

  const withoutNode = removeFromTree(page.root, nodeId);
  const nextRoot = insertIntoTree(withoutNode, targetParentId, nodeToMove, adjustedIndex);
  return updateActivePageRoot(doc, nextRoot);
}

export function addPage(doc: PixelShiftDocument, name: string): PixelShiftDocument {
  const cleanName = name.trim() || `Page ${doc.pages.length + 1}`;
  const slugBase = cleanName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const pageId = createNodeId('page');
  const rootId = createNodeId('root');

  const newPage: PixelShiftPage = {
    id: pageId,
    name: cleanName,
    slug: `/${slugBase || pageId}`,
    root: {
      id: rootId,
      type: 'root',
      props: { title: cleanName },
      styles: { ...COMPONENT_REGISTRY.root.defaultStyles },
      responsiveStyles: {},
      children: [
        createNode('heading', {
          props: { text: cleanName, level: 1 }
        })
      ]
    }
  };

  return validateAndCommitDocument({
    ...doc,
    updatedAt: new Date().toISOString(),
    activePageId: pageId,
    pages: [...doc.pages, newPage]
  });
}

export function switchPage(doc: PixelShiftDocument, pageId: string): PixelShiftDocument {
  if (!doc.pages.some((p) => p.id === pageId)) {
    throw new DocumentOperationError(`Page "${pageId}" not found`);
  }
  return validateAndCommitDocument({
    ...doc,
    activePageId: pageId
  });
}

export function deletePage(doc: PixelShiftDocument, pageId: string): PixelShiftDocument {
  if (doc.pages.length <= 1) {
    throw new DocumentOperationError('Cannot delete the only remaining page');
  }
  const remaining = doc.pages.filter((p) => p.id !== pageId);
  if (remaining.length === doc.pages.length) {
    throw new DocumentOperationError(`Page "${pageId}" not found`);
  }
  const nextActive = doc.activePageId === pageId ? remaining[0]!.id : doc.activePageId;
  return validateAndCommitDocument({
    ...doc,
    updatedAt: new Date().toISOString(),
    activePageId: nextActive,
    pages: remaining
  });
}
