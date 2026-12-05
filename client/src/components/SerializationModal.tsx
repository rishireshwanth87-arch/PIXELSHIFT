import { useEffect, useMemo, useState } from 'react';
import { generateHtmlCss, generateReactTsx } from '@pixelshift/shared';
import { useEditorStore } from '../store/editorStore';

interface SerializationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type ExportTab = 'html' | 'react' | 'json';

export function SerializationModal({ isOpen, onClose }: SerializationModalProps) {
  const document = useEditorStore((s) => s.document);
  const exportJson = useEditorStore((s) => s.exportJson);
  const importJson = useEditorStore((s) => s.importJson);

  const [activeTab, setActiveTab] = useState<ExportTab>('html');
  const [jsonText, setJsonText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const htmlCss = useMemo(() => generateHtmlCss(document), [document]);
  const reactTsx = useMemo(() => generateReactTsx(document), [document]);

  useEffect(() => {
    if (isOpen) {
      setJsonText(exportJson());
      setError(null);
      setCopied(false);
    }
  }, [isOpen, exportJson]);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeContent =
    activeTab === 'html'
      ? htmlCss.combinedHtml
      : activeTab === 'react'
        ? `${reactTsx.tsx}\n/* --- Stylesheet --- */\n${reactTsx.css}`
        : jsonText;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(activeContent);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Clipboard access unavailable in this browser context.');
    }
  }

  function handleDownload() {
    const filename =
      activeTab === 'html'
        ? 'pixelshift-export.html'
        : activeTab === 'react'
          ? 'GeneratedPage.tsx'
          : 'pixelshift-document.json';
    const content =
      activeTab === 'html'
        ? htmlCss.combinedHtml
        : activeTab === 'react'
          ? reactTsx.tsx
          : jsonText;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = window.document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleLoad() {
    const result = importJson(jsonText);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    onClose();
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="serialization-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="serialization-modal-title" className="modal-title">
            Export Code &amp; Document JSON
          </h2>
          <button type="button" className="btn" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="modal-body">
          <div className="theme-segmented" role="tablist" aria-label="Export format">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'html'}
              className={`theme-btn ${activeTab === 'html' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('html')}
            >
              HTML + CSS
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'react'}
              className={`theme-btn ${activeTab === 'react' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('react')}
            >
              React + TSX
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'json'}
              className={`theme-btn ${activeTab === 'json' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('json')}
            >
              JSON Document
            </button>
          </div>

          <textarea
            id="document-json-textarea"
            className="json-editor"
            value={activeContent}
            readOnly={activeTab !== 'json'}
            onChange={(e) => {
              if (activeTab === 'json') setJsonText(e.target.value);
            }}
            spellCheck={false}
          />
          {error && <div className="modal-error">{error}</div>}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn" onClick={handleDownload}>
            Download
          </button>
          <button type="button" className="btn" onClick={handleCopy}>
            {copied ? 'Copied' : 'Copy'}
          </button>
          {activeTab === 'json' && (
            <button type="button" className="btn btn-primary" onClick={handleLoad}>
              Load Document
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
