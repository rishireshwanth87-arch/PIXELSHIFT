import { z } from 'zod';

export const SCHEMA_VERSION = '1.0.0' as const;

export const ComponentTypeSchema = z.enum([
  'root',
  'section',
  'container',
  'stack',
  'card',
  'heading',
  'paragraph',
  'button',
  'image',
  'divider'
]);
export type ComponentType = z.infer<typeof ComponentTypeSchema>;

export const TextAlignSchema = z.enum(['left', 'center', 'right']);
export type TextAlign = z.infer<typeof TextAlignSchema>;

export const NodeStylesSchema = z
  .object({
    display: z.string().max(32).optional(),
    flexDirection: z.enum(['row', 'column']).optional(),
    gap: z.string().max(32).optional(),
    alignItems: z.string().max(32).optional(),
    justifyContent: z.string().max(32).optional(),
    color: z.string().max(64).optional(),
    backgroundColor: z.string().max(64).optional(),
    fontSize: z.string().max(32).optional(),
    fontWeight: z.string().max(32).optional(),
    lineHeight: z.string().max(32).optional(),
    textAlign: TextAlignSchema.optional(),
    marginTop: z.string().max(32).optional(),
    marginBottom: z.string().max(32).optional(),
    padding: z.string().max(64).optional(),
    width: z.string().max(32).optional(),
    maxWidth: z.string().max(32).optional(),
    height: z.string().max(32).optional(),
    borderRadius: z.string().max(32).optional(),
    border: z.string().max(64).optional()
  })
  .strict();

export type NodeStyles = z.infer<typeof NodeStylesSchema>;

export const ResponsiveStylesSchema = z
  .object({
    tablet: NodeStylesSchema.optional(),
    mobile: NodeStylesSchema.optional()
  })
  .strict();

export type ResponsiveStyles = z.infer<typeof ResponsiveStylesSchema>;

export const RootPropsSchema = z
  .object({
    title: z.string().max(120).optional()
  })
  .strict();

export const ContainerPropsSchema = z
  .object({
    label: z.string().max(80).optional()
  })
  .strict();

export const HeadingPropsSchema = z
  .object({
    text: z.string().max(500),
    level: z.union([
      z.literal(1),
      z.literal(2),
      z.literal(3),
      z.literal(4),
      z.literal(5),
      z.literal(6)
    ])
  })
  .strict();

export const ParagraphPropsSchema = z
  .object({
    text: z.string().max(5000)
  })
  .strict();

export const ButtonPropsSchema = z
  .object({
    label: z.string().max(120),
    href: z.string().max(500).default('#'),
    variant: z.enum(['primary', 'secondary', 'outline']).default('primary')
  })
  .strict();

export const ImagePropsSchema = z
  .object({
    src: z.string().max(1000),
    alt: z.string().max(300),
    objectFit: z.enum(['cover', 'contain', 'fill']).default('cover')
  })
  .strict();

export const DividerPropsSchema = z.object({}).strict();

export type RootProps = z.infer<typeof RootPropsSchema>;
export type ContainerProps = z.infer<typeof ContainerPropsSchema>;
export type HeadingProps = z.infer<typeof HeadingPropsSchema>;
export type ParagraphProps = z.infer<typeof ParagraphPropsSchema>;
export type ButtonProps = z.infer<typeof ButtonPropsSchema>;
export type ImageProps = z.infer<typeof ImagePropsSchema>;

export interface PixelShiftNode {
  id: string;
  type: ComponentType;
  props: Record<string, unknown>;
  styles: NodeStyles;
  responsiveStyles: ResponsiveStyles;
  children: PixelShiftNode[];
}

export interface PixelShiftNodeInput {
  id: string;
  type: ComponentType;
  props: Record<string, unknown>;
  styles?: NodeStyles;
  responsiveStyles?: ResponsiveStyles;
  children?: PixelShiftNodeInput[];
}

const CONTAINER_TYPES = new Set<ComponentType>(['root', 'section', 'container', 'stack', 'card']);

const BaseNodeShape = z.object({
  id: z.string().min(1).max(120),
  type: ComponentTypeSchema,
  props: z.record(z.unknown()),
  styles: NodeStylesSchema.default({}),
  responsiveStyles: ResponsiveStylesSchema.default({}),
  children: z.array(z.lazy(() => PixelShiftNodeSchema)).default([])
});

export const PixelShiftNodeSchema: z.ZodType<
  PixelShiftNode,
  z.ZodTypeDef,
  PixelShiftNodeInput
> = BaseNodeShape.superRefine((node, ctx) => {
  if (!CONTAINER_TYPES.has(node.type) && node.children.length > 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `${node.type} nodes cannot have child nodes`,
      path: ['children']
    });
  }

  for (let i = 0; i < node.children.length; i += 1) {
    const child = node.children[i];
    if (child && child.type === 'root') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Root node cannot be nested inside another node',
        path: ['children', i, 'type']
      });
    }
    if (child && child.type === 'section' && node.type !== 'root') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Section nodes can only be placed directly inside root',
        path: ['children', i, 'type']
      });
    }
  }

  const validators: Record<ComponentType, z.ZodTypeAny> = {
    root: RootPropsSchema,
    section: ContainerPropsSchema,
    container: ContainerPropsSchema,
    stack: ContainerPropsSchema,
    card: ContainerPropsSchema,
    heading: HeadingPropsSchema,
    paragraph: ParagraphPropsSchema,
    button: ButtonPropsSchema,
    image: ImagePropsSchema,
    divider: DividerPropsSchema
  };

  const parsed = validators[node.type].safeParse(node.props);
  if (!parsed.success) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `Invalid ${node.type} props: ${parsed.error.issues[0]?.message ?? 'unknown error'}`,
      path: ['props']
    });
  }
});

export const PixelShiftPageSchema = z
  .object({
    id: z.string().min(1).max(120),
    name: z.string().min(1).max(120),
    slug: z.string().min(1).max(120),
    root: PixelShiftNodeSchema
  })
  .superRefine((page, ctx) => {
    if (page.root.type !== 'root') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Page root node must have type "root"',
        path: ['root', 'type']
      });
    }
  });

export type PixelShiftPage = z.infer<typeof PixelShiftPageSchema>;

export const PixelShiftDocumentSchema = z
  .object({
    schemaVersion: z.literal(SCHEMA_VERSION),
    id: z.string().min(1).max(120),
    title: z.string().min(1).max(160),
    updatedAt: z.string().min(1),
    activePageId: z.string().min(1).max(120),
    pages: z.array(PixelShiftPageSchema).min(1),
    metadata: z.record(z.unknown()).optional()
  })
  .superRefine((doc, ctx) => {
    const activeExists = doc.pages.some((p) => p.id === doc.activePageId);
    if (!activeExists) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'activePageId must reference an existing page in pages[]',
        path: ['activePageId']
      });
    }
  });

export type PixelShiftDocument = z.infer<typeof PixelShiftDocumentSchema>;
