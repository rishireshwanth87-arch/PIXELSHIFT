import { useEffect } from 'react';
import { Button, Tabs } from './ui/Primitives';

export type LegalTab = 'privacy' | 'terms' | 'security';

interface LegalModalProps {
  isOpen: boolean;
  activeTab: LegalTab;
  onTabChange: (tab: LegalTab) => void;
  onClose: () => void;
}

export function LegalModal({ isOpen, activeTab, onTabChange, onClose }: LegalModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="legal-modal-title" className="modal-title">
            PIXELSHIFT Policies &amp; Legal
          </h2>
          <Button variant="default" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>

        <div className="modal-body legal-body">
          <Tabs
            ariaLabel="Policy sections"
            value={activeTab}
            onChange={onTabChange}
            options={[
              { value: 'privacy', label: 'Privacy Policy' },
              { value: 'terms', label: 'Terms & Conditions' },
              { value: 'security', label: 'Security Policy' }
            ]}
          />

          {activeTab === 'privacy' && (
            <div className="legal-prose">
              <h3>Privacy Policy</h3>
              <p>
                <strong>Effective Date:</strong> December 2026
              </p>
              <p>
                PIXELSHIFT is a local-first visual website prototyping platform. We collect only the
                minimum information required to operate your workspace:
              </p>
              <ul>
                <li>
                  <strong>Account Data (Optional):</strong> If you create an account, we store your
                  display name, email address, and a salted <code>scrypt</code> cryptographic hash
                  of your password in local server storage. Plaintext passwords are never stored.
                </li>
                <li>
                  <strong>Workspace &amp; Preferences:</strong> Your active document, theme
                  preference (System/Light/Dark), and saved projects are stored locally in your
                  browser (<code>localStorage</code>) and, when saved to the local backend, in
                  local server JSON storage.
                </li>
                <li>
                  <strong>Zero Third-Party Tracking:</strong> PIXELSHIFT does not use advertising
                  trackers, third-party analytics cookies, or sell user data.
                </li>
                <li>
                  <strong>Session Cookies:</strong> Authentication uses a single signed{' '}
                  <code>HttpOnly</code>, <code>SameSite=Lax</code> session cookie solely to
                  maintain your login state.
                </li>
              </ul>
            </div>
          )}

          {activeTab === 'terms' && (
            <div className="legal-prose">
              <h3>Terms &amp; Conditions</h3>
              <p>
                <strong>Effective Date:</strong> December 2026
              </p>
              <ul>
                <li>
                  <strong>Permitted Use:</strong> PIXELSHIFT is provided for designing, prototyping,
                  and exporting frontend HTML/CSS and React/TypeScript code. You retain full
                  ownership of all documents and exported code you create.
                </li>
                <li>
                  <strong>Acceptable Use:</strong> You agree not to use PIXELSHIFT to generate
                  phishing pages, malicious scripts, or attempt unauthorized access, brute-force
                  attacks, or denial-of-service against the application or its APIs.
                </li>
                <li>
                  <strong>Local Persistence &amp; Backups:</strong> Because PIXELSHIFT operates with
                  local browser and file-backed storage, you are responsible for exporting backups
                  of important project JSON files.
                </li>
                <li>
                  <strong>Warranty Disclaimer:</strong> PIXELSHIFT is provided &ldquo;as is&rdquo;
                  without warranties of any kind.
                </li>
              </ul>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="legal-prose">
              <h3>Security Architecture &amp; Intruder Protection</h3>
              <p>
                PIXELSHIFT implements defense-in-depth protections across the frontend, API, and
                document engine:
              </p>
              <ul>
                <li>
                  <strong>Password Cryptography:</strong> Passwords are hashed with Node.js{' '}
                  <code>scrypt</code> using unique 16-byte per-user random salts and verified with
                  constant-time <code>timingSafeEqual</code> comparisons.
                </li>
                <li>
                  <strong>Session Hardening:</strong> Sessions use HMAC-SHA256 signed tokens stored
                  in <code>HttpOnly</code>, <code>SameSite=Lax</code> cookies (with{' '}
                  <code>Secure</code> enabled in production HTTPS).
                </li>
                <li>
                  <strong>Brute-Force &amp; DoS Rate Limiting:</strong> Authentication endpoints are
                  rate-limited (15 attempts per 15-minute window per IP), and API routes enforce
                  sliding-window limits and a 1 MB JSON payload cap.
                </li>
                <li>
                  <strong>HTTP Security Headers:</strong> Strict <code>Content-Security-Policy</code>
                  , <code>X-Frame-Options: DENY</code>, <code>X-Content-Type-Options: nosniff</code>
                  , <code>Referrer-Policy</code>, <code>Permissions-Policy</code>,{' '}
                  <code>Cross-Origin-Opener-Policy</code>, and CSRF Origin validation.
                </li>
                <li>
                  <strong>XSS &amp; Injection Prevention:</strong> All documents are validated by
                  strict Zod schemas, exported HTML/JSX escapes all text/attributes, and dangerous
                  URL schemes (such as <code>javascript:</code>) are stripped.
                </li>
              </ul>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <Button variant="primary" onClick={onClose}>
            I Understand
          </Button>
        </div>
      </div>
    </div>
  );
}
