import { useState } from 'react';
import { useEditorStore } from '../store/editorStore';
import type { LegalTab } from './LegalModal';
import { Button, Tabs } from './ui/Primitives';

interface AuthPageProps {
  onOpenLegal: (tab: LegalTab) => void;
}

export function AuthPage({ onOpenLegal }: AuthPageProps) {
  const login = useEditorStore((s) => s.login);
  const signup = useEditorStore((s) => s.signup);
  const setView = useEditorStore((s) => s.setView);

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);

    try {
      if (mode === 'login') {
        const res = await login(email, password);
        if (!res.ok) setError(res.error);
      } else {
        if (!acceptedTerms) {
          setError('Please accept the Privacy Policy and Terms & Conditions.');
          setBusy(false);
          return;
        }
        const res = await signup({ name, email, password, acceptedTerms: true });
        if (!res.ok) setError(res.error);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-brand-header">
          <img src="/favicon.jpg" alt="PIXELSHIFT logo" className="auth-logo-img" />
          <div>
            <h1 className="auth-title">PIXELSHIFT</h1>
            <p className="auth-tagline">Design visually. Build intelligently. Export freely.</p>
          </div>
        </div>

        <Tabs
          ariaLabel="Authentication mode"
          value={mode}
          onChange={(next) => {
            setMode(next);
            setError(null);
          }}
          options={[
            { value: 'login', label: 'Sign In' },
            { value: 'signup', label: 'Create Account' }
          ]}
        />

        <form className="auth-form" onSubmit={(e) => void handleSubmit(e)}>
          {mode === 'signup' && (
            <div className="field-group">
              <label htmlFor="auth-name" className="field-label">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                className="field-input"
                required
                minLength={2}
                placeholder="T. Reshwanth"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
              />
            </div>
          )}

          <div className="field-group">
            <label htmlFor="auth-email" className="field-label">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              className="field-input"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>

          <div className="field-group">
            <label htmlFor="auth-password" className="field-label">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              className="field-input"
              required
              minLength={mode === 'signup' ? 8 : 1}
              placeholder={mode === 'signup' ? 'Min 8 chars, letters + numbers' : 'Enter password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            />
          </div>

          {mode === 'signup' && (
            <label className="auth-checkbox-row">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
              />
              <span>
                I agree to the{' '}
                <button
                  type="button"
                  className="dash-link-btn"
                  onClick={() => onOpenLegal('privacy')}
                >
                  Privacy Policy
                </button>{' '}
                and{' '}
                <button
                  type="button"
                  className="dash-link-btn"
                  onClick={() => onOpenLegal('terms')}
                >
                  Terms &amp; Conditions
                </button>
                .
              </span>
            </label>
          )}

          {error && <div className="modal-error">{error}</div>}

          <Button type="submit" variant="primary" disabled={busy} className="auth-submit-btn">
            {busy ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </Button>
        </form>

        <div className="auth-footer">
          <button type="button" className="dash-link-btn" onClick={() => setView('dashboard')}>
            Continue in Local Mode
          </button>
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
      </div>
    </div>
  );
}
