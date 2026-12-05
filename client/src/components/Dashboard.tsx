import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createNodeId,
  createTemplateDocument,
  type PixelShiftDocument,
  type TemplateId
} from '@pixelshift/shared';
import { useEditorStore, type ThemeMode } from '../store/editorStore';
import { DocumentPreviewThumb } from './DocumentPreviewThumb';
import {
  IconArrowLeft,
  IconBook,
  IconClose,
  IconCode,
  IconFolder,
  IconGrid,
  IconLayers,
  IconList,
  IconMenu,
  IconMoon,
  IconMore,
  IconPlus,
  IconSearch,
  IconSliders,
  IconSun
} from './ui/Icons';
import type { LegalTab } from './LegalModal';
import { Button, ContextMenu, IconButton, type ContextMenuItem } from './ui/Primitives';

interface SavedProjectSummary {
  id: string;
  title: string;
  updatedAt: string;
  pageCount: number;
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';

type SidebarTab = 'projects' | 'templates' | 'settings' | 'guide';

interface CardMenuState {
  x: number;
  y: number;
  items: ContextMenuItem[];
}

export function Dashboard({ onOpenLegal }: { onOpenLegal: (tab: LegalTab) => void }) {
  const currentDoc = useEditorStore((s) => s.document);
  const user = useEditorStore((s) => s.user);
  const logout = useEditorStore((s) => s.logout);
  const themeMode = useEditorStore((s) => s.themeMode);
  const setThemeMode = useEditorStore((s) => s.setThemeMode);
  const setView = useEditorStore((s) => s.setView);
  const setDocumentTitle = useEditorStore((s) => s.setDocumentTitle);
  const loadDocumentObject = useEditorStore((s) => s.loadDocumentObject);
  const loadTemplate = useEditorStore((s) => s.loadTemplate);
  const saveToServer = useEditorStore((s) => s.saveToServer);
  const showToast = useEditorStore((s) => s.showToast);

  const [tab, setTab] = useState<SidebarTab>('projects');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [projects, setProjects] = useState<SavedProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [serverOffline, setServerOffline] = useState(false);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'updated' | 'name'>('updated');
  const [layoutMode, setLayoutMode] = useState<'grid' | 'list'>('grid');
  const [cardMenu, setCardMenu] = useState<CardMenuState | null>(null);
  const [renamingTarget, setRenamingTarget] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setServerOffline(false);
    try {
      const res = await fetch(`${API_BASE}/api/projects`);
      if (!res.ok) throw new Error('Failed to load projects');
      const data = (await res.json()) as { projects: SavedProjectSummary[] };
      setProjects(data.projects);
    } catch {
      setServerOffline(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const templatePreviews = useMemo(
    () => ({
      landing: createTemplateDocument('landing'),
      portfolio: createTemplateDocument('portfolio'),
      saas: createTemplateDocument('saas'),
      agency: createTemplateDocument('agency'),
      startup: createTemplateDocument('startup'),
      personal: createTemplateDocument('personal'),
      product: createTemplateDocument('product'),
      starter: createTemplateDocument('starter'),
      blank: createTemplateDocument('blank')
    }),
    []
  );

  const query = search.trim().toLowerCase();

  const currentMatchesSearch = useMemo(
    () => !query || currentDoc.title.toLowerCase().includes(query),
    [currentDoc.title, query]
  );

  const filteredSavedProjects = useMemo(() => {
    const list = projects.filter((p) => p.title.toLowerCase().includes(query));
    return [...list].sort((a, b) =>
      sortBy === 'name'
        ? a.title.localeCompare(b.title)
        : b.updatedAt.localeCompare(a.updatedAt)
    );
  }, [projects, query, sortBy]);

  async function handleOpenSaved(id: string) {
    try {
      const res = await fetch(`${API_BASE}/api/projects/${encodeURIComponent(id)}`);
      if (!res.ok) throw new Error('Failed to load project');
      const data = (await res.json()) as { project: PixelShiftDocument };
      loadDocumentObject(data.project);
      setView('editor');
    } catch {
      showToast('Could not open project from backend.');
    }
  }

  async function handleDeleteSaved(id: string, title: string) {
    try {
      const res = await fetch(`${API_BASE}/api/projects/${encodeURIComponent(id)}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Delete failed');
      showToast(`Deleted "${title}"`);
      fetchProjects();
    } catch {
      showToast('Could not delete project.');
    }
  }

  async function handleSaveActiveToServer() {
    await saveToServer();
    fetchProjects();
  }

  function handleDuplicateActive() {
    const copy: PixelShiftDocument = {
      ...currentDoc,
      id: createNodeId('doc'),
      title: `${currentDoc.title} (Copy)`,
      updatedAt: new Date().toISOString()
    };
    loadDocumentObject(copy);
    showToast(`Duplicated "${currentDoc.title}"`);
  }

  async function handleDuplicateSaved(id: string) {
    try {
      const res = await fetch(`${API_BASE}/api/projects/${encodeURIComponent(id)}`);
      if (!res.ok) throw new Error('Load failed');
      const data = (await res.json()) as { project: PixelShiftDocument };
      const copy: PixelShiftDocument = {
        ...data.project,
        id: createNodeId('doc'),
        title: `${data.project.title} (Copy)`,
        updatedAt: new Date().toISOString()
      };
      await fetch(`${API_BASE}/api/projects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(copy)
      });
      showToast(`Duplicated "${data.project.title}"`);
      fetchProjects();
    } catch {
      showToast('Could not duplicate project.');
    }
  }

  async function handleCommitRenameSaved(id: string) {
    const clean = renameDraft.trim();
    setRenamingTarget(null);
    if (!clean) return;
    try {
      const res = await fetch(`${API_BASE}/api/projects/${encodeURIComponent(id)}`);
      if (!res.ok) throw new Error('Load failed');
      const data = (await res.json()) as { project: PixelShiftDocument };
      const updated: PixelShiftDocument = {
        ...data.project,
        title: clean,
        updatedAt: new Date().toISOString()
      };
      await fetch(`${API_BASE}/api/projects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated)
      });
      showToast(`Renamed to "${clean}"`);
      fetchProjects();
    } catch {
      showToast('Could not rename saved project.');
    }
  }

  function handleStartTemplate(templateId: TemplateId) {
    loadTemplate(templateId);
    setView('editor');
  }

  function selectTab(next: SidebarTab) {
    setTab(next);
    setSidebarOpen(false);
  }

  const workingTemplates: {
    id: TemplateId;
    name: string;
    category: string;
    desc: string;
    doc: PixelShiftDocument;
  }[] = [
    {
      id: 'landing',
      name: 'Landing Hero',
      category: 'Hero',
      desc: 'Hero section with headline, supporting copy, and Flex Stack CTA buttons.',
      doc: templatePreviews.landing
    },
    {
      id: 'portfolio',
      name: 'Portfolio',
      category: 'Portfolio',
      desc: 'Creative developer hero and 2-column project showcase cards.',
      doc: templatePreviews.portfolio
    },
    {
      id: 'saas',
      name: 'SaaS Landing Page',
      category: 'SaaS',
      desc: 'Centered SaaS hero headline, value proposition, and dual CTA row.',
      doc: templatePreviews.saas
    },
    {
      id: 'agency',
      name: 'Agency',
      category: 'Studio',
      desc: 'Bold studio statement, divider, and project inquiry CTA.',
      doc: templatePreviews.agency
    },
    {
      id: 'startup',
      name: 'Startup',
      category: 'Launch',
      desc: 'Product launch narrative with early-access waitlist action.',
      doc: templatePreviews.startup
    },
    {
      id: 'personal',
      name: 'Personal Website',
      category: 'Editorial',
      desc: 'Focused bio container with reading typography and contact link.',
      doc: templatePreviews.personal
    },
    {
      id: 'product',
      name: 'Product Landing Page',
      category: 'Product',
      desc: 'Product showcase section with image preview and order CTA.',
      doc: templatePreviews.product
    },
    {
      id: 'starter',
      name: 'Starter Document',
      category: 'Baseline',
      desc: 'Clean heading and paragraph baseline ready for structured styling.',
      doc: templatePreviews.starter
    },
    {
      id: 'blank',
      name: 'Blank Canvas',
      category: 'Custom',
      desc: 'Empty root container to compose sections, stacks, and blocks from scratch.',
      doc: templatePreviews.blank
    }
  ];

  const hasAnySearchMatch = currentMatchesSearch || filteredSavedProjects.length > 0;

  return (
    <div className="dashboard-shell">
      <aside
        className={`dash-sidebar ${sidebarOpen ? 'is-open' : ''}`}
        aria-label="Workspace navigation"
      >
        <div className="dash-sidebar-top">
          <div className="dash-brand">
            <img src="/favicon.jpg" alt="PIXELSHIFT" className="dash-logo-img" />
            <div>
              <div className="brand-name">PIXELSHIFT</div>
              <div className="brand-tagline">Design visually. Build intelligently.</div>
            </div>
          </div>
          <div className="dash-mobile-close">
            <IconButton label="Close sidebar" onClick={() => setSidebarOpen(false)}>
              <IconClose size={14} />
            </IconButton>
          </div>
        </div>

        <Button
          variant="primary"
          className="dash-new-btn"
          onClick={() => handleStartTemplate('blank')}
        >
          <IconPlus size={14} />
          <span>New Project</span>
        </Button>

        <nav className="dash-nav" aria-label="Dashboard sections">
          <div className="dash-nav-label">Workspace</div>
          <button
            type="button"
            className={`dash-nav-item ${tab === 'projects' ? 'is-active' : ''}`}
            onClick={() => selectTab('projects')}
          >
            <IconFolder size={14} />
            <span>Projects</span>
          </button>
          <button
            type="button"
            className={`dash-nav-item ${tab === 'templates' ? 'is-active' : ''}`}
            onClick={() => selectTab('templates')}
          >
            <IconLayers size={14} />
            <span>Templates</span>
          </button>

          <div className="dash-nav-label">Preferences</div>
          <button
            type="button"
            className={`dash-nav-item ${tab === 'settings' ? 'is-active' : ''}`}
            onClick={() => selectTab('settings')}
          >
            <IconSliders size={14} />
            <span>Appearance</span>
          </button>
          <button
            type="button"
            className={`dash-nav-item ${tab === 'guide' ? 'is-active' : ''}`}
            onClick={() => selectTab('guide')}
          >
            <IconBook size={14} />
            <span>Editor Guide</span>
          </button>
        </nav>

        <div className="dash-sidebar-foot">
          {user ? (
            <div className="dash-account-box">
              <div className="dash-account-name">{user.name}</div>
              <div className="dash-account-email">{user.email}</div>
              <Button variant="ghost" size="sm" onClick={() => void logout()}>
                Sign Out
              </Button>
            </div>
          ) : (
            <Button variant="default" className="dash-back-btn" onClick={() => setView('auth')}>
              Sign In / Sign Up
            </Button>
          )}
          <div className="dash-storage-note">
            <span className={`status-dot ${serverOffline ? '' : 'is-online'}`} aria-hidden="true" />
            <span>{serverOffline ? 'Local browser storage' : 'Local Express store online'}</span>
          </div>
          <Button variant="default" className="dash-back-btn" onClick={() => setView('editor')}>
            <IconArrowLeft size={14} />
            <span>Back to Editor</span>
          </Button>
          <div className="auth-legal-links">
            <button type="button" className="dash-link-btn" onClick={() => onOpenLegal('privacy')}>
              Privacy
            </button>
            <span>·</span>
            <button type="button" className="dash-link-btn" onClick={() => onOpenLegal('terms')}>
              Terms
            </button>
            <span>·</span>
            <button type="button" className="dash-link-btn" onClick={() => onOpenLegal('security')}>
              Security
            </button>
          </div>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="dash-sidebar-backdrop"
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <main className="dash-main">
        <div className="dash-mobile-topbar">
          <IconButton label="Open workspace menu" onClick={() => setSidebarOpen(true)}>
            <IconMenu size={16} />
          </IconButton>
          <span className="brand-name">PIXELSHIFT</span>
          <Button variant="primary" size="sm" onClick={() => handleStartTemplate('blank')}>
            <IconPlus size={13} />
            <span>New</span>
          </Button>
        </div>

        {tab === 'projects' && (
          <>
            {/* Workspace Header */}
            <header className="dash-header">
              <div>
                <h1 className="dash-title">Your creative workspace</h1>
                <p className="dash-subtitle">
                  Everything you&apos;re building, in one place.
                </p>
              </div>
              <div className="dash-controls">
                <div className="search-input-wrap">
                  <IconSearch size={14} />
                  <input
                    type="search"
                    className="field-input search-input"
                    placeholder="Search projects…"
                    aria-label="Search projects"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <select
                  className="field-select dash-sort"
                  aria-label="Sort projects"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'updated' | 'name')}
                >
                  <option value="updated">Last Edited</option>
                  <option value="name">Name (A–Z)</option>
                </select>
                <div className="ui-segmented" role="group" aria-label="View mode">
                  <IconButton
                    label="Grid view"
                    active={layoutMode === 'grid'}
                    onClick={() => setLayoutMode('grid')}
                  >
                    <IconGrid size={14} />
                  </IconButton>
                  <IconButton
                    label="List view"
                    active={layoutMode === 'list'}
                    onClick={() => setLayoutMode('list')}
                  >
                    <IconList size={14} />
                  </IconButton>
                </div>
                <Button variant="primary" onClick={() => handleStartTemplate('blank')}>
                  <IconPlus size={14} />
                  <span>New Project</span>
                </Button>
              </div>
            </header>

            {/* Welcome / Hero Composition */}
            <section className="dash-hero" aria-label="Workspace introduction">
              <div className="dash-hero-copy">
                <span className="dash-eyebrow">VISUAL WEBSITE BUILDER</span>
                <h2 className="dash-hero-title">Bring your next idea to life.</h2>
                <p className="dash-hero-desc">
                  Start with a blank canvas or turn an idea into a website using visual building
                  tools.
                </p>
                <div className="dash-hero-actions">
                  <Button variant="primary" onClick={() => handleStartTemplate('blank')}>
                    <IconPlus size={14} />
                    <span>Create New Project</span>
                  </Button>
                  <Button variant="default" onClick={() => selectTab('templates')}>
                    <IconLayers size={14} />
                    <span>Explore Templates</span>
                  </Button>
                </div>
              </div>

              <div className="dash-hero-visual" aria-hidden="true">
                <div className="hero-editor-mock">
                  <div className="mock-topbar">
                    <span className="mock-dots">
                      <i />
                      <i />
                      <i />
                    </span>
                    <span className="mock-pill" />
                  </div>
                  <div className="mock-body">
                    <div className="mock-sidebar">
                      <span className="mock-item active" />
                      <span className="mock-item" />
                      <span className="mock-item" />
                    </div>
                    <div className="mock-canvas">
                      <div className="mock-card-block">
                        <span className="mock-h1" />
                        <span className="mock-p" />
                        <span className="mock-p short" />
                        <span className="mock-cta" />
                      </div>
                    </div>
                    <div className="mock-inspector">
                      <span className="mock-prop" />
                      <span className="mock-prop" />
                      <span className="mock-prop short" />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Active & Saved Projects */}
            <section className="dash-section ps-reveal" aria-labelledby="projects-section-heading">
              <div className="dash-section-head">
                <h2 id="projects-section-heading" className="dash-section-title">
                  <span className="dash-section-index">01 //</span> Your projects
                </h2>
                <div className="dash-section-right">
                  {!loading && projects.length === 0 && !serverOffline && (
                    <button
                      type="button"
                      className="dash-link-btn"
                      onClick={() => void handleSaveActiveToServer()}
                    >
                      + Save active to server
                    </button>
                  )}
                  <span className="dash-section-meta">
                    {1 + filteredSavedProjects.length} item
                    {filteredSavedProjects.length === 0 ? '' : 's'}
                  </span>
                </div>
              </div>

              {!hasAnySearchMatch ? (
                <div className="dash-empty-card">
                  <div className="empty-ui-illustration" aria-hidden="true">
                    <IconSearch size={20} />
                  </div>
                  <h3>No matching projects</h3>
                  <p>
                    No projects matched &ldquo;{search}&rdquo;. Try another title or clear the search
                    filter.
                  </p>
                  <Button variant="default" onClick={() => setSearch('')}>
                    Clear Search
                  </Button>
                </div>
              ) : (
                <div className={layoutMode === 'grid' ? 'project-grid' : 'project-list'}>
                  {currentMatchesSearch && (
                    <article
                      className={`project-card is-current ${layoutMode === 'list' ? 'is-list' : ''}`}
                      onClick={() => setView('editor')}
                    >
                      <DocumentPreviewThumb document={currentDoc} />
                      <div className="project-card-body">
                        <div className="project-card-title-row">
                          {renamingTarget === '__active__' ? (
                            <input
                              type="text"
                              className="field-input"
                              value={renameDraft}
                              autoFocus
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              onBlur={() => {
                                if (renameDraft.trim()) setDocumentTitle(renameDraft.trim());
                                setRenamingTarget(null);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  if (renameDraft.trim()) setDocumentTitle(renameDraft.trim());
                                  setRenamingTarget(null);
                                }
                                if (e.key === 'Escape') setRenamingTarget(null);
                              }}
                            />
                          ) : (
                            <h3 className="project-card-title">{currentDoc.title}</h3>
                          )}
                          <span className="version-pill is-accent">Active</span>
                        </div>
                        <p className="project-card-meta">
                          {currentDoc.pages.length} page{currentDoc.pages.length === 1 ? '' : 's'} ·
                          Edited {new Date(currentDoc.updatedAt).toLocaleString()}
                        </p>
                      </div>
                      <div
                        className="project-card-actions"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button variant="primary" size="sm" onClick={() => setView('editor')}>
                          Resume Editing
                        </Button>
                        <IconButton
                          label={`More actions for ${currentDoc.title}`}
                          onClick={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            setCardMenu({
                              x: Math.min(rect.left, window.innerWidth - 180),
                              y: rect.bottom + 6,
                              items: [
                                {
                                  label: 'Open in Editor',
                                  onSelect: () => setView('editor')
                                },
                                {
                                  label: 'Rename',
                                  onSelect: () => {
                                    setRenameDraft(currentDoc.title);
                                    setRenamingTarget('__active__');
                                  }
                                },
                                {
                                  label: 'Duplicate',
                                  onSelect: handleDuplicateActive
                                },
                                {
                                  label: 'Save to Local Server',
                                  disabled: serverOffline,
                                  onSelect: () => void handleSaveActiveToServer()
                                }
                              ]
                            });
                          }}
                        >
                          <IconMore size={14} />
                        </IconButton>
                      </div>
                    </article>
                  )}

                  {filteredSavedProjects.map((proj, idx) => (
                    <article
                      key={proj.id}
                      className={`project-card ${layoutMode === 'list' ? 'is-list' : ''}`}
                      onClick={() => void handleOpenSaved(proj.id)}
                    >
                      <DocumentPreviewThumb variantIndex={idx} />
                      <div className="project-card-body">
                        <div className="project-card-title-row">
                          {renamingTarget === proj.id ? (
                            <input
                              type="text"
                              className="field-input"
                              value={renameDraft}
                              autoFocus
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              onBlur={() => void handleCommitRenameSaved(proj.id)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') void handleCommitRenameSaved(proj.id);
                                if (e.key === 'Escape') setRenamingTarget(null);
                              }}
                            />
                          ) : (
                            <h3 className="project-card-title">{proj.title}</h3>
                          )}
                          <span className="version-pill">Saved</span>
                        </div>
                        <p className="project-card-meta">
                          {proj.pageCount} page{proj.pageCount === 1 ? '' : 's'} ·{' '}
                          {new Date(proj.updatedAt).toLocaleString()}
                        </p>
                      </div>
                      <div
                        className="project-card-actions"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => void handleOpenSaved(proj.id)}
                        >
                          Open
                        </Button>
                        <IconButton
                          label={`More actions for ${proj.title}`}
                          onClick={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            setCardMenu({
                              x: Math.min(rect.left, window.innerWidth - 180),
                              y: rect.bottom + 6,
                              items: [
                                {
                                  label: 'Open in Editor',
                                  onSelect: () => void handleOpenSaved(proj.id)
                                },
                                {
                                  label: 'Rename',
                                  onSelect: () => {
                                    setRenameDraft(proj.title);
                                    setRenamingTarget(proj.id);
                                  }
                                },
                                {
                                  label: 'Duplicate',
                                  onSelect: () => void handleDuplicateSaved(proj.id)
                                },
                                {
                                  label: 'Delete Project',
                                  danger: true,
                                  onSelect: () => void handleDeleteSaved(proj.id, proj.title)
                                }
                              ]
                            });
                          }}
                        >
                          <IconMore size={14} />
                        </IconButton>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Template Discovery */}
            <section className="dash-section ps-reveal" aria-labelledby="templates-section-heading">
              <div className="dash-section-head">
                <h2 id="templates-section-heading" className="dash-section-title">
                  <span className="dash-section-index">02 //</span> Start with a template
                </h2>
                <button
                  type="button"
                  className="dash-link-btn"
                  onClick={() => selectTab('templates')}
                >
                  View all templates
                </button>
              </div>

              <div className="project-grid">
                {workingTemplates.slice(0, 3).map((tpl) => (
                  <article key={tpl.id} className="project-card">
                    <DocumentPreviewThumb document={tpl.doc} />
                    <div className="project-card-body">
                      <div className="project-card-title-row">
                        <h3 className="project-card-title">{tpl.name}</h3>
                        <span className="version-pill">{tpl.category}</span>
                      </div>
                      <p className="project-card-meta">{tpl.desc}</p>
                    </div>
                    <div className="project-card-actions">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleStartTemplate(tpl.id)}
                      >
                        Use Template
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* Quick Start */}
            <section className="dash-section ps-reveal" aria-labelledby="quickstart-heading">
              <div className="dash-section-head">
                <h2 id="quickstart-heading" className="dash-section-title">
                  <span className="dash-section-index">03 //</span> Build something new
                </h2>
              </div>
              <div className="quickstart-grid">
                <button
                  type="button"
                  className="quickstart-card"
                  onClick={() => handleStartTemplate('blank')}
                >
                  <span className="quickstart-icon">
                    <IconPlus size={16} />
                  </span>
                  <div>
                    <strong>Start from blank canvas</strong>
                    <span>Create an empty document and compose your own layout.</span>
                  </div>
                </button>

                <button
                  type="button"
                  className="quickstart-card"
                  onClick={() => selectTab('templates')}
                >
                  <span className="quickstart-icon">
                    <IconLayers size={16} />
                  </span>
                  <div>
                    <strong>Browse templates</strong>
                    <span>Pick a ready-made Hero or Starter layout preset.</span>
                  </div>
                </button>

                <button
                  type="button"
                  className="quickstart-card"
                  onClick={() => selectTab('guide')}
                >
                  <span className="quickstart-icon">
                    <IconCode size={16} />
                  </span>
                  <div>
                    <strong>Learn the editor basics</strong>
                    <span>Keyboard shortcuts, responsive overrides, and code export.</span>
                  </div>
                </button>
              </div>
            </section>
          </>
        )}

        {tab === 'templates' && (
          <>
            <header className="dash-header">
              <div>
                <h1 className="dash-title">Templates</h1>
                <p className="dash-subtitle">
                  Start from any of the 9 ready-to-edit PIXELSHIFT templates.
                </p>
              </div>
            </header>

            <section className="dash-section">
              <div className="dash-section-head">
                <h2 className="dash-section-title">
                  <span className="dash-section-index">01 //</span> All Templates ({workingTemplates.length})
                </h2>
              </div>
              <div className="project-grid">
                {workingTemplates.map((tpl) => (
                  <article
                    key={tpl.id}
                    className="project-card"
                    onClick={() => handleStartTemplate(tpl.id)}
                  >
                    <DocumentPreviewThumb document={tpl.doc} />
                    <div className="project-card-body">
                      <div className="project-card-title-row">
                        <h3 className="project-card-title">{tpl.name}</h3>
                        <span className="version-pill">{tpl.category}</span>
                      </div>
                      <p className="project-card-meta">{tpl.desc}</p>
                    </div>
                    <div
                      className="project-card-actions"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleStartTemplate(tpl.id)}
                      >
                        Use Template
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}

        {tab === 'settings' && (
          <>
            <header className="dash-header">
              <div>
                <h1 className="dash-title">Appearance</h1>
                <p className="dash-subtitle">
                  Midnight Studio design system — choose how PIXELSHIFT adapts to your workspace.
                </p>
              </div>
            </header>

            <section className="dash-section">
              <div className="dash-section-head">
                <h2 className="dash-section-title">Interface Theme</h2>
                <span className="dash-section-meta">Persisted locally · Zero-flash startup</span>
              </div>

              <div className="theme-preview-grid" role="radiogroup" aria-label="Appearance mode">
                {[
                  {
                    mode: 'system' as ThemeMode,
                    title: 'System',
                    desc: 'Automatically matches your OS light or dark preference.',
                    previewClass: 'preview-system'
                  },
                  {
                    mode: 'light' as ThemeMode,
                    title: 'Light',
                    desc: 'Clean neutral surfaces (#F5F7FA) with crisp contrast.',
                    previewClass: 'preview-light'
                  },
                  {
                    mode: 'dark' as ThemeMode,
                    title: 'Dark (Midnight Studio)',
                    desc: 'Deep charcoal layers (#111318) with electric-blue focus.',
                    previewClass: 'preview-dark'
                  }
                ].map((item) => {
                  const isActive = themeMode === item.mode;
                  return (
                    <button
                      key={item.mode}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      className={`theme-preview-card ${isActive ? 'is-active' : ''}`}
                      onClick={() => setThemeMode(item.mode)}
                    >
                      <div className={`theme-mini-ui ${item.previewClass}`} aria-hidden="true">
                        <div className="tm-bar">
                          <span className="tm-dot" />
                          <span className="tm-dot" />
                          <span className="tm-accent-pill" />
                        </div>
                        <div className="tm-body">
                          <div className="tm-side">
                            <span />
                            <span className="active" />
                            <span />
                          </div>
                          <div className="tm-canvas">
                            <div className="tm-card">
                              <span className="tm-h" />
                              <span className="tm-p" />
                              <span className="tm-btn" />
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="theme-card-meta">
                        <div className="project-card-title-row">
                          <strong className="theme-card-title">
                            {item.mode === 'light' && <IconSun size={14} />}
                            {item.mode === 'dark' && <IconMoon size={14} />}
                            <span>{item.title}</span>
                          </strong>
                          {isActive && <span className="version-pill is-accent">Active</span>}
                        </div>
                        <p className="project-card-meta">{item.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {tab === 'guide' && (
          <>
            <header className="dash-header">
              <div>
                <h1 className="dash-title">Editor Guide</h1>
                <p className="dash-subtitle">
                  Essential workflows and keyboard shortcuts inside PIXELSHIFT.
                </p>
              </div>
            </header>
            <div className="quickstart-grid">
              <div className="settings-card">
                <strong>Undo &amp; Redo</strong>
                <p className="project-card-meta">
                  Use <code>Ctrl+Z</code> / <code>Cmd+Z</code> to undo and{' '}
                  <code>Ctrl+Shift+Z</code> to redo up to 40 document states.
                </p>
              </div>
              <div className="settings-card">
                <strong>Responsive Overrides</strong>
                <p className="project-card-meta">
                  Switch between Desktop, Tablet, and Mobile in the top bar—inspector edits
                  automatically target that breakpoint.
                </p>
              </div>
              <div className="settings-card">
                <strong>Code Export</strong>
                <p className="project-card-meta">
                  Open <strong>Export</strong> in the editor to copy or download standalone
                  HTML+CSS, React+TSX, or validated JSON.
                </p>
              </div>
            </div>
          </>
        )}
      </main>

      {cardMenu && (
        <ContextMenu
          x={cardMenu.x}
          y={cardMenu.y}
          items={cardMenu.items}
          onClose={() => setCardMenu(null)}
        />
      )}
    </div>
  );
}
