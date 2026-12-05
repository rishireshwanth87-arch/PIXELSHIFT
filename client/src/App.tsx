import { useEffect, useState } from 'react';
import { AuthPage } from './components/AuthPage';
import { Canvas } from './components/Canvas';
import { ComponentLibrary } from './components/ComponentLibrary';
import { Dashboard } from './components/Dashboard';
import { LegalModal, type LegalTab } from './components/LegalModal';
import { PropertyInspector } from './components/PropertyInspector';
import { SerializationModal } from './components/SerializationModal';
import { TopBar } from './components/TopBar';
import { Toast } from './components/ui/Primitives';
import { useEditorStore } from './store/editorStore';

export function App() {
  const themeMode = useEditorStore((s) => s.themeMode);
  const view = useEditorStore((s) => s.view);
  const toastMessage = useEditorStore((s) => s.toastMessage);
  const fetchMe = useEditorStore((s) => s.fetchMe);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);

  const [isExportOpen, setIsExportOpen] = useState(false);
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(false);
  const [rightDrawerOpen, setRightDrawerOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<{ open: boolean; tab: LegalTab }>({
    open: false,
    tab: 'privacy'
  });

  useEffect(() => {
    void fetchMe();
  }, [fetchMe]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    function applyResolvedTheme() {
      const resolved =
        themeMode === 'system' ? (media.matches ? 'dark' : 'light') : themeMode;
      document.documentElement.setAttribute('data-theme', resolved);
    }

    applyResolvedTheme();
    media.addEventListener('change', applyResolvedTheme);
    return () => media.removeEventListener('change', applyResolvedTheme);
  }, [themeMode]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isEditingText =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isEditingText) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo]);

  function openLegal(tab: LegalTab) {
    setLegalModal({ open: true, tab });
  }

  return (
    <>
      {view === 'auth' ? (
        <AuthPage onOpenLegal={openLegal} />
      ) : view === 'dashboard' ? (
        <Dashboard onOpenLegal={openLegal} />
      ) : (
        <div className="editor-shell">
          <TopBar
            onOpenExport={() => setIsExportOpen(true)}
            onToggleLeftDrawer={() => {
              setLeftDrawerOpen((v) => !v);
              setRightDrawerOpen(false);
            }}
            onToggleRightDrawer={() => {
              setRightDrawerOpen((v) => !v);
              setLeftDrawerOpen(false);
            }}
          />

          <div className="workspace-grid">
            <ComponentLibrary
              drawerOpen={leftDrawerOpen}
              onCloseDrawer={() => setLeftDrawerOpen(false)}
            />
            <Canvas />
            <PropertyInspector
              drawerOpen={rightDrawerOpen}
              onCloseDrawer={() => setRightDrawerOpen(false)}
            />
          </div>

          {(leftDrawerOpen || rightDrawerOpen) && (
            <div
              className="drawer-backdrop"
              aria-hidden="true"
              onClick={() => {
                setLeftDrawerOpen(false);
                setRightDrawerOpen(false);
              }}
            />
          )}

          <SerializationModal isOpen={isExportOpen} onClose={() => setIsExportOpen(false)} />
        </div>
      )}

      <LegalModal
        isOpen={legalModal.open}
        activeTab={legalModal.tab}
        onTabChange={(tab) => setLegalModal({ open: true, tab })}
        onClose={() => setLegalModal((prev) => ({ ...prev, open: false }))}
      />

      <Toast message={toastMessage} />
    </>
  );
}

export default App;
