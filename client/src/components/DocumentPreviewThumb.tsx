import { createElement, type CSSProperties } from 'react';
import { getActivePage, type NodeStyles, type PixelShiftDocument, type PixelShiftNode } from '@pixelshift/shared';

function toMiniCss(styles: NodeStyles): CSSProperties {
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

function renderRealPreviewNode(node: PixelShiftNode): React.ReactNode {
  const style = toMiniCss(node.styles);

  if (
    node.type === 'section' ||
    node.type === 'container' ||
    node.type === 'stack' ||
    node.type === 'card'
  ) {
    return (
      <div key={node.id} style={style}>
        {node.children.map((child) => renderRealPreviewNode(child))}
      </div>
    );
  }

  if (node.type === 'heading') {
    const level =
      typeof node.props.level === 'number' && node.props.level >= 1 && node.props.level <= 6
        ? node.props.level
        : 1;
    const text = typeof node.props.text === 'string' ? node.props.text : 'Heading';
    return createElement(`h${level}`, { key: node.id, style: { margin: 0, ...style } }, text);
  }

  if (node.type === 'paragraph') {
    const text = typeof node.props.text === 'string' ? node.props.text : '';
    return (
      <p key={node.id} style={{ margin: 0, ...style }}>
        {text}
      </p>
    );
  }

  if (node.type === 'button') {
    const label = typeof node.props.label === 'string' ? node.props.label : 'Button';
    const variant =
      node.props.variant === 'secondary' || node.props.variant === 'outline'
        ? node.props.variant
        : 'primary';
    return (
      <span key={node.id} className={`canvas-btn canvas-btn-${variant}`} style={style}>
        {label}
      </span>
    );
  }

  if (node.type === 'image') {
    const src = typeof node.props.src === 'string' ? node.props.src : '';
    const alt = typeof node.props.alt === 'string' ? node.props.alt : '';
    return (
      <img
        key={node.id}
        src={src}
        alt={alt}
        style={{ ...style, display: 'block', objectFit: 'cover' }}
      />
    );
  }

  if (node.type === 'divider') {
    return <hr key={node.id} className="canvas-divider" style={style} />;
  }

  return null;
}

export function DocumentPreviewThumb({
  document,
  variantIndex = 0
}: {
  document?: PixelShiftDocument;
  variantIndex?: number;
}) {
  if (document) {
    const page = getActivePage(document);
    const nodes = page.root.children;

    return (
      <div className="project-thumb is-live" aria-hidden="true">
        <div className="mini-browser-bar">
          <span />
          <span />
          <span />
          <div className="mini-url-pill">{page.slug}</div>
        </div>
        <div className="real-preview-viewport">
          {nodes.length === 0 ? (
            <div className="mini-empty-canvas">Blank Canvas</div>
          ) : (
            <div className="real-preview-scaled" style={toMiniCss(page.root.styles)}>
              {nodes.map((node) => renderRealPreviewNode(node))}
            </div>
          )}
        </div>
      </div>
    );
  }

  const mode = variantIndex % 6;
  return (
    <div className="project-thumb" aria-hidden="true">
      <div className="mini-browser-bar">
        <span />
        <span />
        <span />
      </div>
      <div className="real-preview-viewport">
        <div className="real-preview-fallback">
          {mode === 0 && (
            <div className="fallback-split">
              <div className="fallback-badge">01 // PORTFOLIO</div>
              <div className="fallback-h1">Selected Works &amp; Case Studies</div>
              <div className="fallback-grid">
                <span />
                <span />
                <span />
              </div>
            </div>
          )}
          {mode === 1 && (
            <div className="fallback-hero-card">
              <div className="fallback-badge">SAAS PLATFORM</div>
              <div className="fallback-h1">Ship interfaces faster</div>
              <div className="fallback-p">Design tokens, responsive breakpoints &amp; TSX</div>
              <div className="fallback-btn-row">
                <span className="fallback-btn primary">Start Trial</span>
                <span className="fallback-btn outline">Pricing</span>
              </div>
            </div>
          )}
          {mode === 2 && (
            <div className="fallback-split">
              <div className="fallback-badge">CREATIVE STUDIO</div>
              <div className="fallback-h1">Digital Craft &amp; Strategy</div>
              <div className="fallback-p">Editorial storytelling for modern brands</div>
              <span className="fallback-btn primary">View Reel</span>
            </div>
          )}
          {mode === 3 && (
            <div className="fallback-hero-card">
              <div className="fallback-badge">EARLY ACCESS</div>
              <div className="fallback-h1">Next-gen developer workflow</div>
              <div className="fallback-p">Zero-latency visual editing in the browser</div>
              <span className="fallback-btn primary">Join Waitlist</span>
            </div>
          )}
          {mode === 4 && (
            <div className="fallback-split">
              <div className="fallback-badge">PERSONAL</div>
              <div className="fallback-h1">Notes, Experiments &amp; Code</div>
              <div className="fallback-p">Independent builder based in Hyderabad</div>
              <span className="fallback-btn outline">Read Essays</span>
            </div>
          )}
          {mode === 5 && (
            <div className="fallback-split">
              <div className="fallback-badge">PRODUCT LAUNCH</div>
              <div className="fallback-h1">Precision Hardware &amp; UI</div>
              <div className="fallback-grid">
                <span />
                <span />
                <span />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
