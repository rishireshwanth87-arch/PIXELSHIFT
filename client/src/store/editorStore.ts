import {
  addNode,
  addPage as addDocumentPage,
  createDefaultDocument,
  createNode,
  createTemplateDocument,
  deletePage as deleteDocumentPage,
  deserializeDocument,
  duplicateNode,
  findNode,
  findParentAndIndex,
  getActivePage,
  moveNode,
  removeNode,
  serializeDocument,
  switchPage as switchDocumentPage,
  updateNode,
  validateNesting,
  type ComponentType,
  type NodeStyles,
  type PixelShiftDocument,
  type TemplateId
} from '@pixelshift/shared';
import { create } from 'zustand';

export type ThemeMode = 'system' | 'light' | 'dark';
export type ViewportBreakpoint = 'desktop' | 'tablet' | 'mobile';
export type AppView = 'editor' | 'dashboard' | 'auth';
export type ZoomLevel = 75 | 100 | 125;
export type SaveStatus = 'local' | 'saving' | 'saved' | 'error';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';
const THEME_STORAGE_KEY = 'pixelshift-theme';
const DOC_STORAGE_KEY = 'pixelshift-autosave-doc';
const MAX_HISTORY = 40;

function loadInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return 'dark';
}

function loadInitialDocument(): PixelShiftDocument {
  try {
    const raw = window.localStorage.getItem(DOC_STORAGE_KEY);
    if (raw) {
      const parsed = deserializeDocument(raw);
      if (parsed.ok) return parsed.document;
    }
  } catch {
    // Ignore storage errors
  }
  return createDefaultDocument();
}

function persistDocument(doc: PixelShiftDocument) {
  try {
    window.localStorage.setItem(DOC_STORAGE_KEY, JSON.stringify(doc));
  } catch {
    // Ignore storage errors
  }
}

interface EditorState {
  document: PixelShiftDocument;
  past: PixelShiftDocument[];
  future: PixelShiftDocument[];
  selectedNodeId: string | null;
  hoveredNodeId: string | null;
  themeMode: ThemeMode;
  breakpoint: ViewportBreakpoint;
  view: AppView;
  previewMode: boolean;
  zoom: ZoomLevel;
  saveStatus: SaveStatus;
  toastMessage: string | null;
  user: AuthUser | null;
  draggedLibraryType: Exclude<ComponentType, 'root'> | null;
  draggedCanvasNodeId: string | null;

  fetchMe: () => Promise<void>;
  login: (email: string, password: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  signup: (input: {
    name: string;
    email: string;
    password: string;
    acceptedTerms: true;
  }) => Promise<{ ok: true } | { ok: false; error: string }>;
  logout: () => Promise<void>;
  setThemeMode: (mode: ThemeMode) => void;
  setBreakpoint: (bp: ViewportBreakpoint) => void;
  setView: (view: AppView) => void;
  setPreviewMode: (preview: boolean) => void;
  setZoom: (zoom: ZoomLevel) => void;
  showToast: (message: string) => void;
  saveToServer: () => Promise<void>;
  selectNode: (nodeId: string | null) => void;
  setHoveredNodeId: (nodeId: string | null) => void;
  setDraggedLibraryType: (type: Exclude<ComponentType, 'root'> | null) => void;
  setDraggedCanvasNodeId: (nodeId: string | null) => void;

  setDocumentTitle: (title: string) => void;
  addComponent: (
    type: Exclude<ComponentType, 'root'>,
    targetParentId?: string,
    index?: number
  ) => void;
  updateSelectedProps: (patch: Record<string, unknown>) => void;
  updateNodePropsById: (nodeId: string, patch: Record<string, unknown>) => void;
  updateSelectedStyles: (patch: Partial<NodeStyles>) => void;
  duplicateNodeById: (nodeId: string) => void;
  removeSelectedNode: () => void;
  removeNodeById: (nodeId: string) => void;
  moveNodeTo: (nodeId: string, targetParentId: string, targetIndex: number) => void;
  moveNodeStep: (nodeId: string, direction: -1 | 1) => void;

  addPage: (name: string) => void;
  switchPage: (pageId: string) => void;
  deletePage: (pageId: string) => void;

  undo: () => void;
  redo: () => void;

  exportJson: () => string;
  importJson: (rawJson: string) => { ok: true } | { ok: false; error: string };
  loadDocumentObject: (doc: PixelShiftDocument) => void;
  loadTemplate: (templateId: TemplateId) => void;
}

const initialDoc = loadInitialDocument();

export const useEditorStore = create<EditorState>((set, get) => {
  function commitDocument(nextDoc: PixelShiftDocument, nextSelectedId?: string | null) {
    const { document, past, selectedNodeId } = get();
    const nextPast = [...past, document].slice(-MAX_HISTORY);
    persistDocument(nextDoc);
    set({
      document: nextDoc,
      past: nextPast,
      future: [],
      saveStatus: 'local',
      selectedNodeId: nextSelectedId !== undefined ? nextSelectedId : selectedNodeId
    });
  }

  let toastTimer: number | undefined;

  return {
    document: initialDoc,
    past: [],
    future: [],
    selectedNodeId: getActivePage(initialDoc).root.children[0]?.id ?? getActivePage(initialDoc).root.id,
    hoveredNodeId: null,
    themeMode: loadInitialTheme(),
    breakpoint: 'desktop',
    view: 'dashboard',
    previewMode: false,
    zoom: 100,
    saveStatus: 'local',
    toastMessage: null,
    user: null,
    draggedLibraryType: null,
    draggedCanvasNodeId: null,

    fetchMe: async () => {
      try {
        const res = await fetch(`${API_BASE}/api/auth/me`, { credentials: 'include' });
        if (!res.ok) return;
        const data = (await res.json()) as { user: AuthUser | null };
        set({ user: data.user });
      } catch {
        // Offline local mode
      }
    },

    login: async (email, password) => {
      try {
        const res = await fetch(`${API_BASE}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ email, password })
        });
        const data = (await res.json()) as { user?: AuthUser; error?: string };
        if (!res.ok || !data.user) {
          return { ok: false, error: data.error ?? 'Sign in failed.' };
        }
        set({ user: data.user, view: 'dashboard' });
        get().showToast(`Signed in as ${data.user.name}`);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Backend server unreachable.' };
      }
    },

    signup: async (input) => {
      try {
        const res = await fetch(`${API_BASE}/api/auth/signup`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(input)
        });
        const data = (await res.json()) as { user?: AuthUser; error?: string };
        if (!res.ok || !data.user) {
          return { ok: false, error: data.error ?? 'Account creation failed.' };
        }
        set({ user: data.user, view: 'dashboard' });
        get().showToast(`Welcome, ${data.user.name}`);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Backend server unreachable.' };
      }
    },

    logout: async () => {
      try {
        await fetch(`${API_BASE}/api/auth/logout`, {
          method: 'POST',
          credentials: 'include'
        });
      } catch {
        // Ignore network errors
      }
      set({ user: null });
      get().showToast('Signed out');
    },

    setThemeMode: (mode) => {
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, mode);
      } catch {
        // Ignore storage errors
      }
      set({ themeMode: mode });
    },

    setBreakpoint: (breakpoint) => set({ breakpoint }),

    setView: (view) => set({ view }),

    setPreviewMode: (previewMode) => set({ previewMode }),

    setZoom: (zoom) => set({ zoom }),

    showToast: (message) => {
      if (toastTimer) window.clearTimeout(toastTimer);
      set({ toastMessage: message });
      toastTimer = window.setTimeout(() => {
        set({ toastMessage: null });
      }, 2400);
    },

    saveToServer: async () => {
      const { document, showToast } = get();
      set({ saveStatus: 'saving' });
      try {
        const res = await fetch(`${API_BASE}/api/projects`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(document)
        });
        if (!res.ok) throw new Error('Save failed');
        set({ saveStatus: 'saved' });
        showToast(`Saved "${document.title}"`);
      } catch {
        set({ saveStatus: 'error' });
        showToast('Could not reach backend server. Changes kept locally.');
      }
    },

    selectNode: (nodeId) => set({ selectedNodeId: nodeId }),

    setHoveredNodeId: (nodeId) => set({ hoveredNodeId: nodeId }),

    setDraggedLibraryType: (type) => set({ draggedLibraryType: type }),

    setDraggedCanvasNodeId: (nodeId) => set({ draggedCanvasNodeId: nodeId }),

    setDocumentTitle: (title) => {
      const nextDoc: PixelShiftDocument = {
        ...get().document,
        title: title.slice(0, 160) || 'Untitled Project',
        updatedAt: new Date().toISOString()
      };
      commitDocument(nextDoc);
    },

    addComponent: (type, explicitParentId, index) => {
      const { document, selectedNodeId } = get();
      const page = getActivePage(document);

      let parentId = explicitParentId;
      if (!parentId && selectedNodeId) {
        const selected = findNode(page.root, selectedNodeId);
        if (selected && validateNesting(selected.type, type)) {
          parentId = selected.id;
        }
      }
      if (!parentId || !validateNesting(findNode(page.root, parentId)?.type ?? 'root', type)) {
        parentId = page.root.id;
      }

      const node = createNode(type);
      const nextDoc = addNode(document, parentId, node, index);
      commitDocument(nextDoc, node.id);
    },

    updateSelectedProps: (patch) => {
      const { document, selectedNodeId } = get();
      if (!selectedNodeId) return;
      const nextDoc = updateNode(document, selectedNodeId, { props: patch });
      commitDocument(nextDoc);
    },

    updateNodePropsById: (nodeId, patch) => {
      const nextDoc = updateNode(get().document, nodeId, { props: patch });
      commitDocument(nextDoc);
    },

    updateSelectedStyles: (patch) => {
      const { document, selectedNodeId, breakpoint } = get();
      if (!selectedNodeId) return;

      const nextDoc =
        breakpoint === 'desktop'
          ? updateNode(document, selectedNodeId, { styles: patch })
          : updateNode(document, selectedNodeId, {
              responsiveStyles: {
                [breakpoint]: patch
              }
            });

      commitDocument(nextDoc);
    },

    duplicateNodeById: (nodeId) => {
      try {
        const { document: nextDoc, duplicatedId } = duplicateNode(get().document, nodeId);
        commitDocument(nextDoc, duplicatedId);
        get().showToast('Element duplicated');
      } catch {
        // Ignore root duplication
      }
    },

    removeSelectedNode: () => {
      const { selectedNodeId } = get();
      if (!selectedNodeId) return;
      get().removeNodeById(selectedNodeId);
    },

    removeNodeById: (nodeId) => {
      const { document, selectedNodeId } = get();
      const page = getActivePage(document);
      if (page.root.id === nodeId) return;

      const nextDoc = removeNode(document, nodeId);
      const nextPage = getActivePage(nextDoc);
      const stillSelected =
        selectedNodeId && selectedNodeId !== nodeId && findNode(nextPage.root, selectedNodeId);

      commitDocument(
        nextDoc,
        stillSelected ? selectedNodeId : nextPage.root.children[0]?.id ?? nextPage.root.id
      );
    },

    moveNodeTo: (nodeId, targetParentId, targetIndex) => {
      const { document } = get();
      try {
        const nextDoc = moveNode(document, nodeId, targetParentId, targetIndex);
        commitDocument(nextDoc, nodeId);
      } catch {
        // Ignore invalid drop targets
      }
    },

    moveNodeStep: (nodeId, direction) => {
      const { document } = get();
      const page = getActivePage(document);
      const loc = findParentAndIndex(page.root, nodeId);
      if (!loc) return;

      const targetIndex =
        direction === -1
          ? Math.max(0, loc.index - 1)
          : Math.min(loc.parent.children.length, loc.index + 2);

      const nextDoc = moveNode(document, nodeId, loc.parent.id, targetIndex);
      commitDocument(nextDoc, nodeId);
    },

    addPage: (name) => {
      const nextDoc = addDocumentPage(get().document, name);
      const page = getActivePage(nextDoc);
      commitDocument(nextDoc, page.root.children[0]?.id ?? page.root.id);
    },

    switchPage: (pageId) => {
      const nextDoc = switchDocumentPage(get().document, pageId);
      const page = getActivePage(nextDoc);
      persistDocument(nextDoc);
      set({
        document: nextDoc,
        selectedNodeId: page.root.children[0]?.id ?? page.root.id
      });
    },

    deletePage: (pageId) => {
      const nextDoc = deleteDocumentPage(get().document, pageId);
      const page = getActivePage(nextDoc);
      commitDocument(nextDoc, page.root.children[0]?.id ?? page.root.id);
    },

    undo: () => {
      const { past, document, future } = get();
      if (past.length === 0) return;
      const previous = past[past.length - 1]!;
      const nextPast = past.slice(0, -1);
      const page = getActivePage(previous);
      persistDocument(previous);
      set({
        document: previous,
        past: nextPast,
        future: [document, ...future].slice(0, MAX_HISTORY),
        selectedNodeId: page.root.children[0]?.id ?? page.root.id
      });
    },

    redo: () => {
      const { past, document, future } = get();
      if (future.length === 0) return;
      const next = future[0]!;
      const nextFuture = future.slice(1);
      const page = getActivePage(next);
      persistDocument(next);
      set({
        document: next,
        past: [...past, document].slice(-MAX_HISTORY),
        future: nextFuture,
        selectedNodeId: page.root.children[0]?.id ?? page.root.id
      });
    },

    exportJson: () => serializeDocument(get().document),

    importJson: (rawJson) => {
      const result = deserializeDocument(rawJson);
      if (!result.ok) {
        return { ok: false, error: result.error };
      }
      const page = getActivePage(result.document);
      commitDocument(result.document, page.root.children[0]?.id ?? page.root.id);
      return { ok: true };
    },

    loadDocumentObject: (doc) => {
      const page = getActivePage(doc);
      commitDocument(doc, page.root.children[0]?.id ?? page.root.id);
    },

    loadTemplate: (templateId) => {
      const fresh = createTemplateDocument(templateId);
      const page = getActivePage(fresh);
      commitDocument(fresh, page.root.children[0]?.id ?? page.root.id);
    }
  };
});
