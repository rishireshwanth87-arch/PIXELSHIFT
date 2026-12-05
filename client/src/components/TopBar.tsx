import { useEffect, useState } from 'react';
import { useEditorStore, type ThemeMode } from '../store/editorStore';
import {
  IconArrowLeft,
  IconCode,
  IconLayers,
  IconMoon,
  IconRedo,
  IconSave,
  IconSliders,
  IconSun,
  IconUndo
} from './ui/Icons';
import { Button, IconButton } from './ui/Primitives';

interface TopBarProps {
  onOpenExport: () => void;
  onToggleLeftDrawer: () => void;
  onToggleRightDrawer: () => void;
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';

export function TopBar({
  onOpenExport,
  onToggleLeftDrawer,
  onToggleRightDrawer
}: TopBarProps) {
  const documentTitle = useEditorStore((s) => s.document.title);
  const setDocumentTitle = useEditorStore((s) => s.setDocumentTitle);
  const themeMode = useEditorStore((s) => s.themeMode);
  const setThemeMode = useEditorStore((s) => s.setThemeMode);
  const saveStatus = useEditorStore((s) => s.saveStatus);
  const saveToServer = useEditorStore((s) => s.saveToServer);
  const setView = useEditorStore((s) => s.setView);
  const canUndo = useEditorStore((s) => s.past.length > 0);
  const canRedo = useEditorStore((s) => s.future.length > 0);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);

  const [apiOnline, setApiOnline] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    fetch(`${API_BASE}/api/health`, { signal: controller.signal })
      .then((res) => {
        if (active) setApiOnline(res.ok);
      })
      .catch(() => {
        if (active) setApiOnline(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const themes: { value: ThemeMode; label: string }[] = [
    { value: 'system', label: 'System' },
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' }
  ];

  return (
    <header className="topbar">
      <div className="topbar-group">
        <div className="mobile-drawer-triggers">
          <IconButton label="Toggle components & layers" onClick={onToggleLeftDrawer}>
            <IconLayers />
          </IconButton>
        </div>

        <IconButton label="Back to Projects Dashboard" onClick={() => setView('dashboard')}>
          <IconArrowLeft />
        </IconButton>

        <img src="/favicon.jpg" alt="PIXELSHIFT" className="topbar-logo-img" />

        <input
          type="text"
          className="project-title-input"
          aria-label="Project name"
          value={documentTitle}
          onChange={(e) => setDocumentTitle(e.target.value)}
        />

        <span
          className={`status-dot-pill ${apiOnline === false ? 'is-offline' : 'is-ok'}`}
          title={apiOnline ? 'Local API connected' : 'Local-only mode'}
        >
          <span className="status-dot" aria-hidden="true" />
          <span>
            {saveStatus === 'saving'
              ? 'Saving…'
              : saveStatus === 'saved'
                ? 'Saved'
                : 'Autosaved locally'}
          </span>
        </span>
      </div>

      <div className="topbar-group">
        <div className="ui-segmented" role="group" aria-label="History">
          <IconButton label="Undo (Ctrl+Z)" disabled={!canUndo} onClick={undo}>
            <IconUndo />
          </IconButton>
          <IconButton label="Redo (Ctrl+Shift+Z)" disabled={!canRedo} onClick={redo}>
            <IconRedo />
          </IconButton>
        </div>

        <div className="ui-tabs compact" role="group" aria-label="Theme mode">
          {themes.map((t) => (
            <button
              key={t.value}
              type="button"
              className={`ui-tab ${themeMode === t.value ? 'is-active' : ''}`}
              aria-pressed={themeMode === t.value}
              onClick={() => setThemeMode(t.value)}
            >
              {t.value === 'light' && <IconSun size={12} />}
              {t.value === 'dark' && <IconMoon size={12} />}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <Button
          variant="default"
          size="sm"
          disabled={saveStatus === 'saving'}
          onClick={() => void saveToServer()}
        >
          <IconSave size={14} />
          <span>Save</span>
        </Button>

        <Button variant="primary" size="sm" onClick={onOpenExport}>
          <IconCode size={14} />
          <span>Export</span>
        </Button>

        <div className="mobile-drawer-triggers">
          <IconButton label="Toggle property inspector" onClick={onToggleRightDrawer}>
            <IconSliders />
          </IconButton>
        </div>
      </div>
    </header>
  );
}
