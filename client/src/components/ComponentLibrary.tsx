import { useMemo, useState } from 'react';
import {
  getActivePage,
  getAddableComponents,
  type ComponentType,
  type PixelShiftNode
} from '@pixelshift/shared';
import { useEditorStore } from '../store/editorStore';
import {
  ComponentTypeIcon,
  IconArrowDown,
  IconArrowUp,
  IconClose,
  IconCopy,
  IconPlus,
  IconSearch,
  IconTrash
} from './ui/Icons';
import { EmptyState, IconButton, Tabs } from './ui/Primitives';

interface ComponentLibraryProps {
  drawerOpen: boolean;
  onCloseDrawer: () => void;
}

type LeftTab = 'components' | 'layers';

function getNodeLabel(node: PixelShiftNode): string {
  if (node.type === 'heading' || node.type === 'paragraph') {
    const t = typeof node.props.text === 'string' ? node.props.text : node.type;
    return t.length > 20 ? `${t.slice(0, 20)}…` : t || node.type;
  }
  if (node.type === 'button') {
    return typeof node.props.label === 'string' ? node.props.label : 'Button';
  }
  if (
    node.type === 'section' ||
    node.type === 'container' ||
    node.type === 'stack' ||
    node.type === 'card'
  ) {
    return typeof node.props.label === 'string' ? node.props.label : node.type;
  }
  return node.type;
}

function LayerItem({
  node,
  parentId,
  depth,
  index,
  siblingCount,
  selectedNodeId,
  hoveredNodeId,
  collapsedIds,
  draggedLayerId,
  dragOverLayerId,
  onSetDraggedLayerId,
  onSetDragOverLayerId,
  onDropReorder,
  onToggleCollapse,
  onSelect,
  onHover,
  onMove,
  onDuplicate,
  onRename,
  onRemove
}: {
  node: PixelShiftNode;
  parentId: string;
  depth: number;
  index: number;
  siblingCount: number;
  selectedNodeId: string | null;
  hoveredNodeId: string | null;
  collapsedIds: Record<string, boolean>;
  draggedLayerId: string | null;
  dragOverLayerId: string | null;
  onSetDraggedLayerId: (id: string | null) => void;
  onSetDragOverLayerId: (id: string | null) => void;
  onDropReorder: (sourceId: string, targetParentId: string, targetIndex: number) => void;
  onToggleCollapse: (id: string) => void;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  onMove: (id: string, dir: -1 | 1) => void;
  onDuplicate: (id: string) => void;
  onRename: (id: string, nextLabel: string) => void;
  onRemove: (id: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(getNodeLabel(node));

  const isRoot = node.type === 'root';
  const hasChildren = node.children.length > 0;
  const isCollapsed = Boolean(collapsedIds[node.id]);
  const isRenamable =
    node.type === 'section' ||
    node.type === 'container' ||
    node.type === 'stack' ||
    node.type === 'card';

  function commitRename() {
    setEditing(false);
    const trimmed = draft.trim();
    if (trimmed && isRenamable) {
      onRename(node.id, trimmed);
    }
  }

  return (
    <>
      <div
        data-layer-id={node.id}
        className={`layer-row ${selectedNodeId === node.id ? 'is-selected' : ''} ${
          hoveredNodeId === node.id ? 'is-hovered' : ''
        } ${dragOverLayerId === node.id ? 'is-drag-over' : ''}`}
        draggable={!isRoot && !editing}
        onMouseEnter={() => onHover(node.id)}
        onMouseLeave={() => onHover(null)}
        onDragStart={(e) => {
          if (isRoot) return;
          e.stopPropagation();
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', node.id);
          onSetDraggedLayerId(node.id);
        }}
        onDragEnd={() => {
          onSetDraggedLayerId(null);
          onSetDragOverLayerId(null);
        }}
        onDragOver={(e) => {
          if (!draggedLayerId || draggedLayerId === node.id) return;
          e.preventDefault();
          onSetDragOverLayerId(node.id);
        }}
        onDragLeave={() => onSetDragOverLayerId(null)}
        onDrop={(e) => {
          if (!draggedLayerId || draggedLayerId === node.id) return;
          e.preventDefault();
          e.stopPropagation();
          onSetDragOverLayerId(null);
          onDropReorder(draggedLayerId, isRoot ? node.id : parentId, isRoot ? 0 : index);
          onSetDraggedLayerId(null);
        }}
      >
        <div className="layer-left" style={{ paddingLeft: `${6 + depth * 12}px` }}>
          {hasChildren ? (
            <button
              type="button"
              className="layer-chevron-btn"
              aria-label={isCollapsed ? 'Expand layer' : 'Collapse layer'}
              onClick={() => onToggleCollapse(node.id)}
            >
              {isCollapsed ? '▸' : '▾'}
            </button>
          ) : (
            <span className="layer-chevron-spacer" aria-hidden="true" />
          )}

          {editing ? (
            <input
              type="text"
              className="layer-rename-input"
              value={draft}
              autoFocus
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commitRename}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitRename();
                if (e.key === 'Escape') setEditing(false);
              }}
            />
          ) : (
            <button
              type="button"
              className="layer-select-btn"
              onClick={() => onSelect(node.id)}
              onDoubleClick={() => {
                if (isRenamable) {
                  setDraft(getNodeLabel(node));
                  setEditing(true);
                }
              }}
              title={isRenamable ? 'Double-click to rename' : undefined}
            >
              <ComponentTypeIcon type={node.type} size={13} />
              <span className="layer-name">{getNodeLabel(node)}</span>
            </button>
          )}
        </div>

        {!isRoot && (
          <div className="layer-actions">
            <button
              type="button"
              className="layer-delete-btn"
              disabled={index === 0}
              aria-label={`Move ${node.type} up`}
              title="Move up"
              onClick={() => onMove(node.id, -1)}
            >
              <IconArrowUp size={11} />
            </button>
            <button
              type="button"
              className="layer-delete-btn"
              disabled={index === siblingCount - 1}
              aria-label={`Move ${node.type} down`}
              title="Move down"
              onClick={() => onMove(node.id, 1)}
            >
              <IconArrowDown size={11} />
            </button>
            <button
              type="button"
              className="layer-delete-btn"
              aria-label={`Duplicate ${node.type}`}
              title="Duplicate"
              onClick={() => onDuplicate(node.id)}
            >
              <IconCopy size={11} />
            </button>
            <button
              type="button"
              className="layer-delete-btn"
              aria-label={`Remove ${node.type}`}
              title={`Remove ${node.type}`}
              onClick={() => onRemove(node.id)}
            >
              <IconTrash size={11} />
            </button>
          </div>
        )}
      </div>
      {hasChildren &&
        !isCollapsed &&
        node.children.map((child, childIdx) => (
          <LayerItem
            key={child.id}
            node={child}
            parentId={node.id}
            depth={depth + 1}
            index={childIdx}
            siblingCount={node.children.length}
            selectedNodeId={selectedNodeId}
            hoveredNodeId={hoveredNodeId}
            collapsedIds={collapsedIds}
            draggedLayerId={draggedLayerId}
            dragOverLayerId={dragOverLayerId}
            onSetDraggedLayerId={onSetDraggedLayerId}
            onSetDragOverLayerId={onSetDragOverLayerId}
            onDropReorder={onDropReorder}
            onToggleCollapse={onToggleCollapse}
            onSelect={onSelect}
            onHover={onHover}
            onMove={onMove}
            onDuplicate={onDuplicate}
            onRename={onRename}
            onRemove={onRemove}
          />
        ))}
    </>
  );
}

export function ComponentLibrary({ drawerOpen, onCloseDrawer }: ComponentLibraryProps) {
  const document = useEditorStore((s) => s.document);
  const selectedNodeId = useEditorStore((s) => s.selectedNodeId);
  const hoveredNodeId = useEditorStore((s) => s.hoveredNodeId);
  const addComponent = useEditorStore((s) => s.addComponent);
  const selectNode = useEditorStore((s) => s.selectNode);
  const setHoveredNodeId = useEditorStore((s) => s.setHoveredNodeId);
  const moveNodeStep = useEditorStore((s) => s.moveNodeStep);
  const moveNodeTo = useEditorStore((s) => s.moveNodeTo);
  const duplicateNodeById = useEditorStore((s) => s.duplicateNodeById);
  const updateNodePropsById = useEditorStore((s) => s.updateNodePropsById);
  const removeNodeById = useEditorStore((s) => s.removeNodeById);
  const setDraggedLibraryType = useEditorStore((s) => s.setDraggedLibraryType);
  const addPage = useEditorStore((s) => s.addPage);
  const switchPage = useEditorStore((s) => s.switchPage);
  const deletePage = useEditorStore((s) => s.deletePage);

  const [activeTab, setActiveTab] = useState<LeftTab>('components');
  const [query, setQuery] = useState('');
  const [newPageName, setNewPageName] = useState('');
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [draggedLayerId, setDraggedLayerId] = useState<string | null>(null);
  const [dragOverLayerId, setDragOverLayerId] = useState<string | null>(null);

  const allComponents = getAddableComponents();
  const activePage = getActivePage(document);

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = allComponents.filter(
      (c) => c.label.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)
    );
    return {
      layout: filtered.filter((c) => c.category === 'layout'),
      typography: filtered.filter((c) => c.category === 'typography'),
      elements: filtered.filter((c) => c.category === 'action' || c.category === 'media')
    };
  }, [allComponents, query]);

  function handleAddPage(e: React.FormEvent) {
    e.preventDefault();
    addPage(newPageName || `Page ${document.pages.length + 1}`);
    setNewPageName('');
  }

  function handleToggleCollapse(id: string) {
    setCollapsedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function handleRenameLayer(id: string, nextLabel: string) {
    updateNodePropsById(id, { label: nextLabel });
  }

  return (
    <aside
      className={`panel panel-left ${drawerOpen ? 'is-drawer-open' : ''}`}
      aria-label="Components and Layers"
    >
      <div className="panel-top-tabs">
        <Tabs
          ariaLabel="Left panel sections"
          value={activeTab}
          onChange={setActiveTab}
          options={[
            { value: 'components', label: 'Components' },
            { value: 'layers', label: 'Layers' }
          ]}
        />
        <div className="drawer-close-only">
          <IconButton label="Close panel" onClick={onCloseDrawer}>
            <IconClose size={14} />
          </IconButton>
        </div>
      </div>

      {activeTab === 'components' ? (
        <div className="panel-scroll">
          <div className="panel-section">
            <div className="search-input-wrap">
              <IconSearch size={13} />
              <input
                type="search"
                className="field-input search-input"
                placeholder="Search components…"
                aria-label="Search components"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>

          {[
            { title: 'Layout', items: grouped.layout },
            { title: 'Typography', items: grouped.typography },
            { title: 'Action & Media', items: grouped.elements }
          ].map(
            (group) =>
              group.items.length > 0 && (
                <details key={group.title} className="inspector-group" open>
                  <summary className="inspector-group-summary">{group.title}</summary>
                  <div className="inspector-group-body">
                    <div className="compact-component-grid">
                      {group.items.map((item) => {
                        const addableType = item.type as Exclude<ComponentType, 'root'>;
                        return (
                          <button
                            key={item.type}
                            type="button"
                            data-component-type={item.type}
                            className="compact-comp-item"
                            title={item.description}
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.effectAllowed = 'copy';
                              e.dataTransfer.setData('text/plain', item.type);
                              setDraggedLibraryType(addableType);
                            }}
                            onDragEnd={() => setDraggedLibraryType(null)}
                            onClick={() => {
                              addComponent(addableType);
                              onCloseDrawer();
                            }}
                          >
                            <span className="comp-icon-box">
                              <ComponentTypeIcon type={item.type} size={15} />
                            </span>
                            <span className="comp-label">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </details>
              )
          )}

          {grouped.layout.length === 0 &&
            grouped.typography.length === 0 &&
            grouped.elements.length === 0 && (
              <div className="panel-section">
                <EmptyState
                  title="No matching components"
                  description="Clear the search filter to view all available blocks."
                />
              </div>
            )}
        </div>
      ) : (
        <div className="panel-scroll">
          <div className="panel-section">
            <h2 className="panel-heading">Pages ({document.pages.length})</h2>
            <div className="outline-list">
              {document.pages.map((page) => (
                <div key={page.id} className="page-row">
                  <button
                    type="button"
                    className={`outline-item ${page.id === document.activePageId ? 'is-selected' : ''}`}
                    onClick={() => switchPage(page.id)}
                  >
                    <span>{page.name}</span>
                    <span className="outline-type">{page.slug}</span>
                  </button>
                  {document.pages.length > 1 && (
                    <button
                      type="button"
                      className="layer-delete-btn"
                      aria-label={`Delete ${page.name}`}
                      onClick={() => deletePage(page.id)}
                    >
                      <IconTrash size={12} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <form className="page-add-form" onSubmit={handleAddPage}>
              <input
                type="text"
                className="field-input"
                placeholder="New page name"
                value={newPageName}
                onChange={(e) => setNewPageName(e.target.value)}
              />
              <button type="submit" className="ui-btn ui-btn-default ui-btn-sm">
                <IconPlus size={12} />
                <span>Add</span>
              </button>
            </form>
          </div>

          <div className="panel-section">
            <h2 className="panel-heading">Document Layers</h2>
            <div className="outline-list" role="tree" aria-label="Document node layers">
              <LayerItem
                node={activePage.root}
                parentId={activePage.root.id}
                depth={0}
                index={0}
                siblingCount={1}
                selectedNodeId={selectedNodeId}
                hoveredNodeId={hoveredNodeId}
                collapsedIds={collapsedIds}
                draggedLayerId={draggedLayerId}
                dragOverLayerId={dragOverLayerId}
                onSetDraggedLayerId={setDraggedLayerId}
                onSetDragOverLayerId={setDragOverLayerId}
                onDropReorder={moveNodeTo}
                onToggleCollapse={handleToggleCollapse}
                onSelect={(id) => {
                  selectNode(id);
                  onCloseDrawer();
                }}
                onHover={setHoveredNodeId}
                onMove={moveNodeStep}
                onDuplicate={duplicateNodeById}
                onRename={handleRenameLayer}
                onRemove={removeNodeById}
              />
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
