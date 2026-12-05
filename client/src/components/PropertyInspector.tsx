import type { ReactNode } from 'react';
import { findNode, getActivePage, type NodeStyles, type TextAlign } from '@pixelshift/shared';
import { useEditorStore } from '../store/editorStore';
import { IconClose, IconTrash } from './ui/Icons';
import { Button, EmptyState, IconButton } from './ui/Primitives';

interface PropertyInspectorProps {
  drawerOpen: boolean;
  onCloseDrawer: () => void;
}

function PropertyGroup({
  title,
  defaultOpen = true,
  children
}: {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <details className="inspector-group" open={defaultOpen}>
      <summary className="inspector-group-summary">{title}</summary>
      <div className="inspector-group-body">
        <div className="inspector-form">{children}</div>
      </div>
    </details>
  );
}

export function PropertyInspector({ drawerOpen, onCloseDrawer }: PropertyInspectorProps) {
  const document = useEditorStore((s) => s.document);
  const selectedNodeId = useEditorStore((s) => s.selectedNodeId);
  const breakpoint = useEditorStore((s) => s.breakpoint);
  const setBreakpoint = useEditorStore((s) => s.setBreakpoint);
  const updateSelectedProps = useEditorStore((s) => s.updateSelectedProps);
  const updateSelectedStyles = useEditorStore((s) => s.updateSelectedStyles);
  const removeSelectedNode = useEditorStore((s) => s.removeSelectedNode);

  const activePage = getActivePage(document);
  const selectedNode = selectedNodeId ? findNode(activePage.root, selectedNodeId) : null;

  if (!selectedNode) {
    return (
      <aside
        className={`panel panel-right ${drawerOpen ? 'is-drawer-open' : ''}`}
        aria-label="Property Inspector"
      >
        <div className="panel-section">
          <EmptyState
            title="No selection"
            description="Select any element on the canvas or in Layers to inspect its properties."
          />
        </div>
      </aside>
    );
  }

  const isRoot = selectedNode.type === 'root';
  const isStack = selectedNode.type === 'stack';
  const isContainerLike =
    selectedNode.type === 'section' ||
    selectedNode.type === 'container' ||
    selectedNode.type === 'stack' ||
    selectedNode.type === 'card';
  const isTextNode = selectedNode.type === 'heading' || selectedNode.type === 'paragraph';

  const activeStyles: NodeStyles =
    breakpoint === 'desktop'
      ? selectedNode.styles
      : {
          ...selectedNode.styles,
          ...(selectedNode.responsiveStyles[breakpoint] ?? {})
        };

  const tabletOverrideCount = Object.keys(selectedNode.responsiveStyles.tablet ?? {}).length;
  const mobileOverrideCount = Object.keys(selectedNode.responsiveStyles.mobile ?? {}).length;

  return (
    <aside
      className={`panel panel-right ${drawerOpen ? 'is-drawer-open' : ''}`}
      aria-label="Property Inspector"
    >
      <div className="panel-section">
        <div className="inspector-header-row">
          <div>
            <h2 className="panel-heading">Inspector</h2>
            <div className="inspector-meta">
              <strong>{selectedNode.type}</strong> · {selectedNode.id}
            </div>
          </div>
          <div className="inspector-header-actions">
            <span className="version-pill is-accent">
              {breakpoint === 'desktop'
                ? 'Base'
                : breakpoint === 'tablet'
                  ? 'Tablet'
                  : 'Mobile'}
            </span>
            <div className="drawer-close-only">
              <IconButton label="Close inspector" onClick={onCloseDrawer}>
                <IconClose size={14} />
              </IconButton>
            </div>
          </div>
        </div>
      </div>

      {!isRoot && selectedNode.type !== 'divider' && (
        <PropertyGroup title="Content" defaultOpen>
          {isContainerLike && (
            <div className="field-group">
              <label htmlFor="inspector-label" className="field-label">
                Block Label
              </label>
              <input
                id="inspector-label"
                type="text"
                className="field-input"
                value={typeof selectedNode.props.label === 'string' ? selectedNode.props.label : ''}
                onChange={(e) => updateSelectedProps({ label: e.target.value })}
              />
            </div>
          )}

          {selectedNode.type === 'heading' && (
            <div className="field-group">
              <label htmlFor="inspector-heading-level" className="field-label">
                Heading Level
              </label>
              <select
                id="inspector-heading-level"
                className="field-select"
                value={typeof selectedNode.props.level === 'number' ? selectedNode.props.level : 1}
                onChange={(e) =>
                  updateSelectedProps({
                    level: Number(e.target.value) as 1 | 2 | 3 | 4 | 5 | 6
                  })
                }
              >
                {[1, 2, 3, 4, 5, 6].map((lvl) => (
                  <option key={lvl} value={lvl}>
                    Heading {lvl} (H{lvl})
                  </option>
                ))}
              </select>
            </div>
          )}

          {isTextNode && (
            <div className="field-group">
              <label htmlFor="inspector-text" className="field-label">
                Text
              </label>
              <textarea
                id="inspector-text"
                className="field-textarea"
                value={typeof selectedNode.props.text === 'string' ? selectedNode.props.text : ''}
                onChange={(e) => updateSelectedProps({ text: e.target.value })}
              />
            </div>
          )}

          {selectedNode.type === 'button' && (
            <>
              <div className="field-group">
                <label htmlFor="inspector-btn-label" className="field-label">
                  Label
                </label>
                <input
                  id="inspector-btn-label"
                  type="text"
                  className="field-input"
                  value={
                    typeof selectedNode.props.label === 'string' ? selectedNode.props.label : ''
                  }
                  onChange={(e) => updateSelectedProps({ label: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label htmlFor="inspector-btn-href" className="field-label">
                  Link URL
                </label>
                <input
                  id="inspector-btn-href"
                  type="text"
                  className="field-input"
                  value={typeof selectedNode.props.href === 'string' ? selectedNode.props.href : '#'}
                  onChange={(e) => updateSelectedProps({ href: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label htmlFor="inspector-btn-variant" className="field-label">
                  Variant
                </label>
                <select
                  id="inspector-btn-variant"
                  className="field-select"
                  value={
                    typeof selectedNode.props.variant === 'string'
                      ? selectedNode.props.variant
                      : 'primary'
                  }
                  onChange={(e) => updateSelectedProps({ variant: e.target.value })}
                >
                  <option value="primary">Primary</option>
                  <option value="secondary">Secondary</option>
                  <option value="outline">Outline</option>
                </select>
              </div>
            </>
          )}

          {selectedNode.type === 'image' && (
            <>
              <div className="field-group">
                <label htmlFor="inspector-img-src" className="field-label">
                  Image URL
                </label>
                <input
                  id="inspector-img-src"
                  type="text"
                  className="field-input"
                  value={typeof selectedNode.props.src === 'string' ? selectedNode.props.src : ''}
                  onChange={(e) => updateSelectedProps({ src: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label htmlFor="inspector-img-alt" className="field-label">
                  Alt Text
                </label>
                <input
                  id="inspector-img-alt"
                  type="text"
                  className="field-input"
                  value={typeof selectedNode.props.alt === 'string' ? selectedNode.props.alt : ''}
                  onChange={(e) => updateSelectedProps({ alt: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label htmlFor="inspector-img-fit" className="field-label">
                  Object Fit
                </label>
                <select
                  id="inspector-img-fit"
                  className="field-select"
                  value={
                    typeof selectedNode.props.objectFit === 'string'
                      ? selectedNode.props.objectFit
                      : 'cover'
                  }
                  onChange={(e) => updateSelectedProps({ objectFit: e.target.value })}
                >
                  <option value="cover">Cover</option>
                  <option value="contain">Contain</option>
                  <option value="fill">Fill</option>
                </select>
              </div>
            </>
          )}
        </PropertyGroup>
      )}

      {isStack && (
        <PropertyGroup title="Layout" defaultOpen>
          <div className="field-row">
            <div className="field-group">
              <label htmlFor="inspector-flex-dir" className="field-label">
                Direction
              </label>
              <select
                id="inspector-flex-dir"
                className="field-select"
                value={activeStyles.flexDirection ?? 'row'}
                onChange={(e) =>
                  updateSelectedStyles({
                    display: 'flex',
                    flexDirection: e.target.value as 'row' | 'column'
                  })
                }
              >
                <option value="row">Row</option>
                <option value="column">Column</option>
              </select>
            </div>
            <div className="field-group">
              <label htmlFor="inspector-gap" className="field-label">
                Gap
              </label>
              <input
                id="inspector-gap"
                type="text"
                className="field-input"
                value={activeStyles.gap ?? ''}
                placeholder="16px"
                onChange={(e) => updateSelectedStyles({ gap: e.target.value || undefined })}
              />
            </div>
          </div>
          <div className="field-row">
            <div className="field-group">
              <label htmlFor="inspector-align-items" className="field-label">
                Align
              </label>
              <select
                id="inspector-align-items"
                className="field-select"
                value={activeStyles.alignItems ?? 'center'}
                onChange={(e) => updateSelectedStyles({ alignItems: e.target.value })}
              >
                <option value="flex-start">Start</option>
                <option value="center">Center</option>
                <option value="flex-end">End</option>
                <option value="stretch">Stretch</option>
              </select>
            </div>
            <div className="field-group">
              <label htmlFor="inspector-justify" className="field-label">
                Justify
              </label>
              <select
                id="inspector-justify"
                className="field-select"
                value={activeStyles.justifyContent ?? 'flex-start'}
                onChange={(e) => updateSelectedStyles({ justifyContent: e.target.value })}
              >
                <option value="flex-start">Start</option>
                <option value="center">Center</option>
                <option value="flex-end">End</option>
                <option value="space-between">Space Between</option>
              </select>
            </div>
          </div>
        </PropertyGroup>
      )}

      <PropertyGroup title="Dimensions" defaultOpen={isRoot}>
        <div className="field-row">
          <div className="field-group">
            <label htmlFor="inspector-width" className="field-label">
              Width
            </label>
            <input
              id="inspector-width"
              type="text"
              className="field-input"
              value={activeStyles.width ?? ''}
              placeholder="auto"
              onChange={(e) => updateSelectedStyles({ width: e.target.value || undefined })}
            />
          </div>
          <div className="field-group">
            <label htmlFor="inspector-max-width" className="field-label">
              Max Width
            </label>
            <input
              id="inspector-max-width"
              type="text"
              className="field-input"
              value={activeStyles.maxWidth ?? ''}
              placeholder="none"
              onChange={(e) => updateSelectedStyles({ maxWidth: e.target.value || undefined })}
            />
          </div>
        </div>
        <div className="field-group">
          <label htmlFor="inspector-height" className="field-label">
            Height
          </label>
          <input
            id="inspector-height"
            type="text"
            className="field-input"
            value={activeStyles.height ?? ''}
            placeholder="auto"
            onChange={(e) => updateSelectedStyles({ height: e.target.value || undefined })}
          />
        </div>
      </PropertyGroup>

      <PropertyGroup title="Spacing" defaultOpen>
        {!isRoot && (
          <div className="field-row">
            <div className="field-group">
              <label htmlFor="inspector-mt" className="field-label">
                Margin Top
              </label>
              <input
                id="inspector-mt"
                type="text"
                className="field-input"
                value={activeStyles.marginTop ?? ''}
                placeholder="0px"
                onChange={(e) => updateSelectedStyles({ marginTop: e.target.value || undefined })}
              />
            </div>
            <div className="field-group">
              <label htmlFor="inspector-mb" className="field-label">
                Margin Bottom
              </label>
              <input
                id="inspector-mb"
                type="text"
                className="field-input"
                value={activeStyles.marginBottom ?? ''}
                placeholder="16px"
                onChange={(e) =>
                  updateSelectedStyles({ marginBottom: e.target.value || undefined })
                }
              />
            </div>
          </div>
        )}
        <div className="field-group">
          <label htmlFor="inspector-padding" className="field-label">
            Padding
          </label>
          <input
            id="inspector-padding"
            type="text"
            className="field-input"
            value={activeStyles.padding ?? ''}
            placeholder={isRoot ? '32px' : '0px'}
            onChange={(e) => updateSelectedStyles({ padding: e.target.value || undefined })}
          />
        </div>
      </PropertyGroup>

      {!isRoot && (
        <PropertyGroup title="Typography" defaultOpen={isTextNode}>
          <div className="field-row">
            <div className="field-group">
              <label htmlFor="inspector-font-size" className="field-label">
                Size
              </label>
              <input
                id="inspector-font-size"
                type="text"
                className="field-input"
                value={activeStyles.fontSize ?? ''}
                placeholder="16px"
                onChange={(e) => updateSelectedStyles({ fontSize: e.target.value || undefined })}
              />
            </div>
            <div className="field-group">
              <label htmlFor="inspector-font-weight" className="field-label">
                Weight
              </label>
              <select
                id="inspector-font-weight"
                className="field-select"
                value={activeStyles.fontWeight ?? '400'}
                onChange={(e) => updateSelectedStyles({ fontWeight: e.target.value })}
              >
                <option value="400">Regular</option>
                <option value="500">Medium</option>
                <option value="600">Semibold</option>
                <option value="700">Bold</option>
              </select>
            </div>
          </div>

          <div className="field-row">
            <div className="field-group">
              <label htmlFor="inspector-align" className="field-label">
                Align
              </label>
              <select
                id="inspector-align"
                className="field-select"
                value={activeStyles.textAlign ?? 'left'}
                onChange={(e) => updateSelectedStyles({ textAlign: e.target.value as TextAlign })}
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
            </div>
            <div className="field-group">
              <label htmlFor="inspector-line-height" className="field-label">
                Line Height
              </label>
              <input
                id="inspector-line-height"
                type="text"
                className="field-input"
                value={activeStyles.lineHeight ?? ''}
                placeholder="1.5"
                onChange={(e) =>
                  updateSelectedStyles({ lineHeight: e.target.value || undefined })
                }
              />
            </div>
          </div>
        </PropertyGroup>
      )}

      {!isRoot && (
        <PropertyGroup title="Appearance & Background" defaultOpen={false}>
          <div className="field-row">
            <div className="field-group">
              <label htmlFor="inspector-color" className="field-label">
                Text Color
              </label>
              <div className="color-input-row">
                <input
                  type="color"
                  aria-label="Text color picker"
                  className="color-swatch"
                  value={
                    /^#[0-9a-fA-F]{6}$/.test(activeStyles.color ?? '')
                      ? activeStyles.color
                      : '#171B24'
                  }
                  onChange={(e) => updateSelectedStyles({ color: e.target.value })}
                />
                <input
                  id="inspector-color"
                  type="text"
                  className="field-input"
                  value={activeStyles.color ?? ''}
                  placeholder="inherit"
                  onChange={(e) => updateSelectedStyles({ color: e.target.value || undefined })}
                />
              </div>
            </div>
            <div className="field-group">
              <label htmlFor="inspector-bg" className="field-label">
                Background
              </label>
              <div className="color-input-row">
                <input
                  type="color"
                  aria-label="Background color picker"
                  className="color-swatch"
                  value={
                    /^#[0-9a-fA-F]{6}$/.test(activeStyles.backgroundColor ?? '')
                      ? activeStyles.backgroundColor
                      : '#FFFFFF'
                  }
                  onChange={(e) => updateSelectedStyles({ backgroundColor: e.target.value })}
                />
                <input
                  id="inspector-bg"
                  type="text"
                  className="field-input"
                  value={activeStyles.backgroundColor ?? ''}
                  placeholder="transparent"
                  onChange={(e) =>
                    updateSelectedStyles({ backgroundColor: e.target.value || undefined })
                  }
                />
              </div>
            </div>
          </div>
        </PropertyGroup>
      )}

      <PropertyGroup title="Border" defaultOpen={false}>
        <div className="field-row">
          <div className="field-group">
            <label htmlFor="inspector-radius" className="field-label">
              Radius
            </label>
            <input
              id="inspector-radius"
              type="text"
              className="field-input"
              value={activeStyles.borderRadius ?? ''}
              placeholder="0px"
              onChange={(e) =>
                updateSelectedStyles({ borderRadius: e.target.value || undefined })
              }
            />
          </div>
          <div className="field-group">
            <label htmlFor="inspector-border" className="field-label">
              Border
            </label>
            <input
              id="inspector-border"
              type="text"
              className="field-input"
              value={activeStyles.border ?? ''}
              placeholder="none"
              onChange={(e) => updateSelectedStyles({ border: e.target.value || undefined })}
            />
          </div>
        </div>
      </PropertyGroup>

      <PropertyGroup title="Responsive Styles" defaultOpen={false}>
        <div className="inspector-meta">
          Editing target: <strong>{breakpoint}</strong>
        </div>
        <div className="ui-tabs compact" role="group" aria-label="Inspector breakpoint target">
          {(['desktop', 'tablet', 'mobile'] as const).map((bp) => (
            <button
              key={bp}
              type="button"
              className={`ui-tab ${breakpoint === bp ? 'is-active' : ''}`}
              onClick={() => setBreakpoint(bp)}
            >
              {bp === 'desktop'
                ? 'Base'
                : bp === 'tablet'
                  ? `Tablet (${tabletOverrideCount})`
                  : `Mobile (${mobileOverrideCount})`}
            </button>
          ))}
        </div>
      </PropertyGroup>

      {!isRoot && (
        <div className="panel-section">
          <Button variant="danger" onClick={removeSelectedNode}>
            <IconTrash size={14} />
            <span>Delete Element</span>
          </Button>
        </div>
      )}
    </aside>
  );
}
