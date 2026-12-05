import type { ComponentType, NodeStyles } from './schema.js';

export interface ComponentDefinition {
  type: ComponentType;
  label: string;
  category: 'layout' | 'typography' | 'media' | 'action';
  description: string;
  canAddToCanvas: boolean;
  allowChildren: boolean;
  allowedParents: ComponentType[];
  defaultProps: Record<string, unknown>;
  defaultStyles: NodeStyles;
}

export const COMPONENT_REGISTRY: Record<ComponentType, ComponentDefinition> = {
  root: {
    type: 'root',
    label: 'Page Canvas',
    category: 'layout',
    description: 'Root page container.',
    canAddToCanvas: false,
    allowChildren: true,
    allowedParents: [],
    defaultProps: { title: 'Home' },
    defaultStyles: {
      padding: '32px',
      maxWidth: '1040px'
    }
  },
  section: {
    type: 'section',
    label: 'Section',
    category: 'layout',
    description: 'Full-width page band for grouping content.',
    canAddToCanvas: true,
    allowChildren: true,
    allowedParents: ['root'],
    defaultProps: { label: 'Section' },
    defaultStyles: {
      padding: '32px',
      marginBottom: '24px',
      borderRadius: '8px',
      border: '1px solid #dce1ea'
    }
  },
  container: {
    type: 'container',
    label: 'Container',
    category: 'layout',
    description: 'Centered content wrapper with max-width.',
    canAddToCanvas: true,
    allowChildren: true,
    allowedParents: ['root', 'section'],
    defaultProps: { label: 'Container' },
    defaultStyles: {
      maxWidth: '840px',
      padding: '16px',
      marginBottom: '16px'
    }
  },
  stack: {
    type: 'stack',
    label: 'Flex Stack',
    category: 'layout',
    description: 'Flexbox row or column layout with gap.',
    canAddToCanvas: true,
    allowChildren: true,
    allowedParents: ['root', 'section', 'container', 'stack', 'card'],
    defaultProps: { label: 'Flex Stack' },
    defaultStyles: {
      display: 'flex',
      flexDirection: 'row',
      gap: '16px',
      alignItems: 'center',
      justifyContent: 'flex-start',
      marginBottom: '16px'
    }
  },
  card: {
    type: 'card',
    label: 'Card',
    category: 'layout',
    description: 'Surface card container for grouping content.',
    canAddToCanvas: true,
    allowChildren: true,
    allowedParents: ['root', 'section', 'container', 'stack', 'card'],
    defaultProps: { label: 'Card' },
    defaultStyles: {
      padding: '24px',
      borderRadius: '10px',
      border: '1px solid #303746',
      backgroundColor: '#191D26',
      marginBottom: '16px'
    }
  },
  heading: {
    type: 'heading',
    label: 'Heading',
    category: 'typography',
    description: 'Semantic section or page heading (H1–H6).',
    canAddToCanvas: true,
    allowChildren: false,
    allowedParents: ['root', 'section', 'container', 'stack', 'card'],
    defaultProps: {
      text: 'Build structured interfaces faster',
      level: 1
    },
    defaultStyles: {
      fontSize: '36px',
      fontWeight: '700',
      lineHeight: '1.2',
      textAlign: 'left',
      marginTop: '0px',
      marginBottom: '16px'
    }
  },
  paragraph: {
    type: 'paragraph',
    label: 'Paragraph',
    category: 'typography',
    description: 'Body copy block with configurable typography and spacing.',
    canAddToCanvas: true,
    allowChildren: false,
    allowedParents: ['root', 'section', 'container', 'stack', 'card'],
    defaultProps: {
      text: 'Select any element on the canvas to inspect and customize its content, typography, and spacing.'
    },
    defaultStyles: {
      fontSize: '16px',
      fontWeight: '400',
      lineHeight: '1.6',
      textAlign: 'left',
      marginTop: '0px',
      marginBottom: '16px'
    }
  },
  button: {
    type: 'button',
    label: 'Button',
    category: 'action',
    description: 'Call-to-action link styled as a button.',
    canAddToCanvas: true,
    allowChildren: false,
    allowedParents: ['root', 'section', 'container', 'stack', 'card'],
    defaultProps: {
      label: 'Get Started',
      href: '#get-started',
      variant: 'primary'
    },
    defaultStyles: {
      padding: '10px 18px',
      fontSize: '14px',
      fontWeight: '600',
      borderRadius: '6px',
      marginBottom: '8px'
    }
  },
  image: {
    type: 'image',
    label: 'Image',
    category: 'media',
    description: 'Responsive image block with alt text.',
    canAddToCanvas: true,
    allowChildren: false,
    allowedParents: ['root', 'section', 'container', 'stack', 'card'],
    defaultProps: {
      src: 'https://placehold.co/800x400/2563eb/ffffff?text=PIXELSHIFT+Preview',
      alt: 'Placeholder interface preview',
      objectFit: 'cover'
    },
    defaultStyles: {
      width: '100%',
      maxWidth: '640px',
      height: 'auto',
      borderRadius: '8px',
      marginBottom: '16px'
    }
  },
  divider: {
    type: 'divider',
    label: 'Divider',
    category: 'layout',
    description: 'Horizontal rule separating content blocks.',
    canAddToCanvas: true,
    allowChildren: false,
    allowedParents: ['root', 'section', 'container', 'stack', 'card'],
    defaultProps: {},
    defaultStyles: {
      marginTop: '16px',
      marginBottom: '16px'
    }
  }
};

export function getAddableComponents(): ComponentDefinition[] {
  return Object.values(COMPONENT_REGISTRY).filter((item) => item.canAddToCanvas);
}

export function validateNesting(parentType: ComponentType, childType: ComponentType): boolean {
  const parentDef = COMPONENT_REGISTRY[parentType];
  const childDef = COMPONENT_REGISTRY[childType];
  if (!parentDef.allowChildren) return false;
  return childDef.allowedParents.includes(parentType);
}
