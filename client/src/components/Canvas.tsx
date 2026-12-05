import { createElement, useState, type CSSProperties } from 'react';
import {
  getActivePage,
  validateNesting,
  type NodeStyles,
  type PixelShiftNode
} from '@pixelshift/shared';
import { useEditorStore, type ViewportBreakpoint, type ZoomLevel } from '../store/editorStore';
import {
  IconArrowDown,
  IconArrowUp,
  IconCopy,
  IconDesktop,
  IconEye,
  IconMobile,
  IconTablet,
  IconTrash
} from './ui/Icons';
import { Button, ContextMenu, EmptyState, IconButton } from './ui/Primitives';

function resolveStyles(node: PixelShiftNode, breakpoint: ViewportBreakpoint): NodeStyles {
  if (breakpoint === 'tablet') {
    return { ...node.styles, ...(node.responsiveStyles.tablet ?? {}) };
  }
  if (breakpoint === 'mobile') {
    return {
      ...node.styles,
      ...(node.responsiveStyles.tablet ?? {}),
      ...(node.responsiveStyles.mobile ?? {})
    };
  }
  return node.styles;
}

function toCssProperties(styles: NodeStyles): CSSProperties {
  return {
    display: styles.display || undefined,
    flexDirection: styles.flexDirection || undefined,
    gap: styles.gap || undefined,
    alignItems: styles.alignItems || undefined,
    justifyContent: styles.justifyContent || undefined,
    color: styles.color || undefined,
    backgroundColor: styles.backgroundColor || undefined,
    fontSize: styles.fontSize || undefined,
    fontWeight: styles.fontWeight || undefined,
    lineHeight: styles.lineHeight || undefined,
    textAlign: styles.textAlign || undefined,
    marginTop: styles.marginTop || undefined,
    marginBottom: styles.marginBottom || undefined,
    padding: styles.padding || undefined,
    width: styles.width || undefined,
    maxWidth: styles.maxWidth || undefined,
    height: styles.height || undefined,
    borderRadius: styles.borderRadius || undefined,
    border: styles.border || undefined
  };
}

function isContainerNode(node: PixelShiftNode): boolean {
  return (
    node.type === 'root' ||
    node.type === 'section' ||
    node.type === 'container' ||
    node.type === 'stack' ||
    node.type === 'card'
  );
}

interface ContextMenuState {
  x: number;
  y: number;
  nodeId: string;
  index: number;
  siblingCount: number;
}

export function Canvas() {
  const document = useEditorStore((s) => s.document);
  const selectedNodeId = useEditorStore((s) => s.selectedNodeId);
  const hoveredNodeId = useEditorStore((s) => s.hoveredNodeId);
  const breakpoint = useEditorStore((s) => s.breakpoint);
  const zoom = useEditorStore((s) => s.zoom);
  const previewMode = useEditorStore((s) => s.previewMode);
  const draggedLibraryType = useEditorStore((s) => s.draggedLibraryType);
  const draggedCanvasNodeId = useEditorStore((s) => s.draggedCanvasNodeId);

  const selectNode = useEditorStore((s) => s.selectNode);
  const setHoveredNodeId = useEditorStore((s) => s.setHoveredNodeId);
  const setBreakpoint = useEditorStore((s) => s.setBreakpoint);
  const setZoom = useEditorStore((s) => s.setZoom);
  const setPreviewMode = useEditorStore((s) => s.setPreviewMode);
  const addComponent = useEditorStore((s) => s.addComponent);
  const updateNodePropsById = useEditorStore((s) => s.updateNodePropsById);
  const duplicateNodeById = useEditorStore((s) => s.duplicateNodeById);
  const removeNodeById = useEditorStore((s) => s.removeNodeById);
  const moveNodeStep = useEditorStore((s) => s.moveNodeStep);
  const moveNodeTo = useEditorStore((s) => s.moveNodeTo);
  const setDraggedLibraryType = useEditorStore((s) => s.setDraggedLibraryType);
  const setDraggedCanvasNodeId = useEditorStore((s) => s.setDraggedCanvasNodeId);

  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [inlineDraft, setInlineDraft] = useState('');

  const activePage = getActivePage(document);
  const root = activePage.root;

  function startInlineEdit(node: PixelShiftNode) {
    if (previewMode) return;
    if (node.type === 'heading' || node.type === 'paragraph') {
      setEditingNodeId(node.id);
      setInlineDraft(typeof node.props.text === 'string' ? node.props.text : '');
    } else if (node.type === 'button') {
      setEditingNodeId(node.id);
      setInlineDraft(typeof node.props.label === 'string' ? node.props.label : '');
    }
  }

  function commitInlineEdit(node: PixelShiftNode) {
    if (editingNodeId !== node.id) return;
    setEditingNodeId(null);
    if (node.type === 'heading' || node.type === 'paragraph') {
      updateNodePropsById(node.id, { text: inlineDraft });
    } else if (node.type === 'button') {
      updateNodePropsById(node.id, { label: inlineDraft || 'Button' });
    }
  }

  function handleDropInside(e: React.DragEvent, parentNode: PixelShiftNode, index?: number) {
    e.preventDefault();
    e.stopPropagation();
    setDragOverId(null);

    if (draggedLibraryType) {
      if (validateNesting(parentNode.type, draggedLibraryType)) {
        addComponent(draggedLibraryType, parentNode.id, index);
      }
      setDraggedLibraryType(null);
      return;
    }

    if (draggedCanvasNodeId && draggedCanvasNodeId !== parentNode.id) {
      moveNodeTo(draggedCanvasNodeId, parentNode.id, index ?? parentNode.children.length);
      setDraggedCanvasNodeId(null);
    }
  }

  function renderNode(
    node: PixelShiftNode,
    parentNode: PixelShiftNode,
    index: number
  ): React.ReactNode {
    const isSelected = !previewMode && selectedNodeId === node.id;
    const isHovered = !previewMode && hoveredNodeId === node.id && !isSelected;
    const isEditing = !previewMode && editingNodeId === node.id;
    const effective = resolveStyles(node, breakpoint);
    const inlineStyles = toCssProperties(effective);

    let body: React.ReactNode = null;

    if (
      node.type === 'section' ||
      node.type === 'container' ||
      node.type === 'stack' ||
      node.type === 'card'
    ) {
      body = (
        <div
          className={`canvas-container-box ${
            !previewMode && node.children.length === 0 ? 'is-empty-container' : ''
          }`}
          style={inlineStyles}
          onDragOver={(e) => {
            if (previewMode) return;
            e.preventDefault();
            e.stopPropagation();
            setDragOverId(node.id);
          }}
          onDragLeave={() => setDragOverId(null)}
          onDrop={(e) => {
            if (!previewMode) handleDropInside(e, node);
          }}
        >
          {node.children.length === 0 && !previewMode ? (
            <div className="container-placeholder">
              Drop components into {String(node.props.label ?? node.type)}
            </div>
          ) : (
            node.children.map((child, childIdx) => renderNode(child, node, childIdx))
          )}
        </div>
      );
    } else if (node.type === 'heading') {
      const level =
        typeof node.props.level === 'number' && node.props.level >= 1 && node.props.level <= 6
          ? node.props.level
          : 1;
      const text = typeof node.props.text === 'string' ? node.props.text : '';
      body = isEditing ? (
        <input
          type="text"
          className="inline-canvas-input"
          aria-label="Edit heading inline"
          style={inlineStyles}
          value={inlineDraft}
          autoFocus
          onChange={(e) => setInlineDraft(e.target.value)}
          onBlur={() => commitInlineEdit(node)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commitInlineEdit(node);
            if (e.key === 'Escape') setEditingNodeId(null);
          }}
        />
      ) : (
        createElement(`h${level}`, { style: inlineStyles }, text || 'Empty heading')
      );
    } else if (node.type === 'paragraph') {
      const text = typeof node.props.text === 'string' ? node.props.text : '';
      body = isEditing ? (
        <textarea
          className="inline-canvas-textarea"
          aria-label="Edit paragraph inline"
          style={inlineStyles}
          value={inlineDraft}
          autoFocus
          onChange={(e) => setInlineDraft(e.target.value)}
          onBlur={() => commitInlineEdit(node)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setEditingNodeId(null);
          }}
        />
      ) : (
        <p style={inlineStyles}>{text || 'Empty paragraph'}</p>
      );
    } else if (node.type === 'button') {
      const label = typeof node.props.label === 'string' ? node.props.label : 'Button';
      const variant =
        node.props.variant === 'secondary' || node.props.variant === 'outline'
          ? node.props.variant
          : 'primary';
      body = isEditing ? (
        <input
          type="text"
          className="inline-canvas-input"
          aria-label="Edit button label inline"
          style={{ ...inlineStyles, width: 'auto', display: 'inline-block' }}
          value={inlineDraft}
          autoFocus
          onChange={(e) => setInlineDraft(e.target.value)}
          onBlur={() => commitInlineEdit(node)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commitInlineEdit(node);
            if (e.key === 'Escape') setEditingNodeId(null);
          }}
        />
      ) : (
        <span className={`canvas-btn canvas-btn-${variant}`} style={inlineStyles}>
          {label}
        </span>
      );
    } else if (node.type === 'image') {
      const src = typeof node.props.src === 'string' ? node.props.src : '';
      const alt = typeof node.props.alt === 'string' ? node.props.alt : '';
      const fit =
        node.props.objectFit === 'contain' || node.props.objectFit === 'fill'
          ? node.props.objectFit
          : 'cover';
      body = (
        <img
          src={src}
          alt={alt}
          style={{ ...inlineStyles, objectFit: fit, display: 'block' }}
        />
      );
    } else if (node.type === 'divider') {
      body = <hr className="canvas-divider" style={inlineStyles} />;
    }

    if (previewMode) {
      return <div key={node.id}>{body}</div>;
    }

    return (
      <div
        key={node.id}
        data-node-id={node.id}
        data-node-type={node.type}
        className={`canvas-node-wrapper ${isSelected ? 'is-selected' : ''} ${
          isHovered ? 'is-hovered' : ''
        } ${dragOverId === node.id ? 'is-drag-over' : ''}`}
        draggable={!isEditing}
        onClick={(e) => {
          e.stopPropagation();
          selectNode(node.id);
        }}
        onDoubleClick={(e) => {
          e.stopPropagation();
          startInlineEdit(node);
        }}
        onMouseEnter={(e) => {
          e.stopPropagation();
          setHoveredNodeId(node.id);
        }}
        onMouseLeave={() => setHoveredNodeId(null)}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
          selectNode(node.id);
          setContextMenu({
            x: e.clientX,
            y: e.clientY,
            nodeId: node.id,
            index,
            siblingCount: parentNode.children.length
          });
        }}
        onDragStart={(e) => {
          if (isEditing) return;
          e.stopPropagation();
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', node.id);
          setDraggedCanvasNodeId(node.id);
        }}
        onDragEnd={() => {
          setDraggedCanvasNodeId(null);
          setDragOverId(null);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragOverId(node.id);
        }}
        onDragLeave={() => setDragOverId(null)}
        onDrop={(e) => {
          if (
            isContainerNode(node) &&
            draggedLibraryType &&
            validateNesting(node.type, draggedLibraryType)
          ) {
            handleDropInside(e, node);
            return;
          }
          handleDropInside(e, parentNode, index);
        }}
      >
        {isSelected && (
          <>
            <span className="selection-handle tl" aria-hidden="true" />
            <span className="selection-handle tr" aria-hidden="true" />
            <span className="selection-handle bl" aria-hidden="true" />
            <span className="selection-handle br" aria-hidden="true" />
            <div className="node-toolbar" onClick={(e) => e.stopPropagation()}>
              <span className="node-toolbar-label">{node.type}</span>
              <button
                type="button"
                className="node-toolbar-btn"
                disabled={index === 0}
                aria-label="Move node up"
                title="Move up"
                onClick={() => moveNodeStep(node.id, -1)}
              >
                <IconArrowUp size={12} />
              </button>
              <button
                type="button"
                className="node-toolbar-btn"
                disabled={index === parentNode.children.length - 1}
                aria-label="Move node down"
                title="Move down"
                onClick={() => moveNodeStep(node.id, 1)}
              >
                <IconArrowDown size={12} />
              </button>
              <button
                type="button"
                className="node-toolbar-btn"
                aria-label="Duplicate node"
                title="Duplicate"
                onClick={() => duplicateNodeById(node.id)}
              >
                <IconCopy size={12} />
              </button>
              <button
                type="button"
                className="node-toolbar-btn"
                aria-label="Remove node"
                title="Remove"
                onClick={() => removeNodeById(node.id)}
              >
                <IconTrash size={12} />
              </button>
            </div>
          </>
        )}
        {body}
      </div>
    );
  }

  const rootStyles = toCssProperties(resolveStyles(root, breakpoint));

  return (
    <main className="canvas-stage" aria-label="Editor Canvas">
      {!previewMode && (
        <div className="canvas-meta-bar">
          <span>
            {activePage.name} ({activePage.slug}) · Double-click text to edit inline
          </span>
          <span>
            {breakpoint === 'desktop'
              ? 'Desktop'
              : breakpoint === 'tablet'
                ? 'Tablet · 768px'
                : 'Mobile · 375px'}{' '}
            · {zoom}%
          </span>
        </div>
      )}

      <div
        className="canvas-zoom-wrap"
        style={{
          transform: zoom === 100 ? undefined : `scale(${zoom / 100})`,
          transformOrigin: 'top center'
        }}
      >
        <div
          className={`canvas-frame bp-${breakpoint} ${
            !previewMode && dragOverId === root.id ? 'is-drop-target' : ''
          } ${!previewMode && selectedNodeId === root.id ? 'is-root-selected' : ''}`}
          style={rootStyles}
          onClick={(e) => {
            if (!previewMode && e.target === e.currentTarget) {
              selectNode(root.id);
            }
          }}
          onDragOver={(e) => {
            if (previewMode) return;
            e.preventDefault();
            setDragOverId(root.id);
          }}
          onDragLeave={() => setDragOverId(null)}
          onDrop={(e) => {
            if (!previewMode) handleDropInside(e, root);
          }}
        >
          {root.children.length === 0 ? (
            <EmptyState
              title="Empty page canvas"
              description="Drag or click Section, Heading, Paragraph, Button, Card, or Image from the Components panel."
            />
          ) : (
            root.children.map((node, index) => renderNode(node, root, index))
          )}
        </div>
      </div>

      <div className="canvas-bottom-bar" aria-label="Viewport and zoom controls">
        <div className="ui-segmented" role="group" aria-label="Bottom viewport selector">
          <IconButton
            label="Desktop viewport"
            active={breakpoint === 'desktop'}
            onClick={() => setBreakpoint('desktop')}
          >
            <IconDesktop />
          </IconButton>
          <IconButton
            label="Tablet viewport (768px)"
            active={breakpoint === 'tablet'}
            onClick={() => setBreakpoint('tablet')}
          >
            <IconTablet />
          </IconButton>
          <IconButton
            label="Mobile viewport (375px)"
            active={breakpoint === 'mobile'}
            onClick={() => setBreakpoint('mobile')}
          >
            <IconMobile />
          </IconButton>
        </div>

        <select
          className="field-select zoom-select"
          aria-label="Canvas bottom zoom"
          value={zoom}
          onChange={(e) => setZoom(Number(e.target.value) as ZoomLevel)}
        >
          <option value={75}>75%</option>
          <option value={100}>100%</option>
          <option value={125}>125%</option>
        </select>

        <Button
          variant={previewMode ? 'primary' : 'default'}
          size="sm"
          onClick={() => setPreviewMode(!previewMode)}
        >
          <IconEye size={13} />
          <span>{previewMode ? 'Exit Preview' : 'Preview'}</span>
        </Button>
      </div>

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          onClose={() => setContextMenu(null)}
          items={[
            {
              label: 'Move Up',
              disabled: contextMenu.index === 0,
              onSelect: () => moveNodeStep(contextMenu.nodeId, -1)
            },
            {
              label: 'Move Down',
              disabled: contextMenu.index === contextMenu.siblingCount - 1,
              onSelect: () => moveNodeStep(contextMenu.nodeId, 1)
            },
            {
              label: 'Duplicate',
              onSelect: () => duplicateNodeById(contextMenu.nodeId)
            },
            {
              label: 'Delete Element',
              danger: true,
              onSelect: () => removeNodeById(contextMenu.nodeId)
            }
          ]}
        />
      )}
    </main>
  );
}
