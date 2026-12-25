import { useState } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthModal() {
  const {
    isAuthModalOpen,
    authModalCity,
    authLoading,
    authError,
    closeAuthModal,
    signIn,
  } = useAuth();

  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  if (!isAuthModalOpen) return null;

  const heading = authModalCity
    ? `Save your ${authModalCity} itinerary`
    : 'Sign in to RouteCraft';

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await signIn(email, password, mode);
      setEmail('');
      setPassword('');
    } catch {
      // Error is handled and displayed via authError
    }
  };

  return (
    <div
      className="no-print fixed inset-0 bg-on-surface/40 backdrop-blur-sm z-[1000] flex items-center justify-center p-5"
      role="presentation"
      onClick={closeAuthModal}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-heading"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[420px] bg-surface border border-border rounded-2xl shadow-xl p-6 relative flex flex-col gap-4"
      >
        {/* Top-Right Close Button */}
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label="Close sign in dialog"
          className="absolute top-4 right-4 p-2 rounded-control text-on-surface-muted hover:text-on-surface hover:bg-canvas transition-colors duration-120 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-teal"
        >
          <X className="w-4 h-4" strokeWidth={2} />
        </button>

        {/* Logo + Heading + Subtitle */}
        <div className="flex flex-col items-center text-center gap-2 pt-1">
          <div className="w-11 h-11 rounded-card bg-primary-container border border-border flex items-center justify-center text-deep-teal">
            <svg className="w-6 h-6" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <path
                d="M14 3C9.029 3 5 7.029 5 12c0 6.25 7.62 12.14 8.48 12.78a.88.88 0 0 0 1.04 0C15.38 24.14 23 18.25 23 12c0-4.971-4.029-9-9-9Z"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M14 8.5 17.5 12 14 15.5 10.5 12 14 8.5Z"
                fill="currentColor"
              />
            </svg>
          </div>
          <h1
            id="auth-modal-heading"
            className="font-headline text-headline-lg text-on-surface"
          >
            {heading}
          </h1>
          <p className="font-body text-body-sm text-on-surface-muted">
            Sign in to keep your trips across devices. You can always plan as a guest.
          </p>
        </div>

        {/* Segmented Toggle: Sign In | Create Account */}
        <div
          role="tablist"
          aria-label="Authentication mode"
          className="grid grid-cols-2 gap-1 p-1 bg-canvas border border-border rounded-control"
        >
          <button
            role="tab"
            type="button"
            aria-selected={mode === 'signin'}
            onClick={() => setMode('signin')}
            className={`py-2 rounded-control font-label text-label-lg transition-colors duration-120 ease-out ${
              mode === 'signin'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-muted hover:text-on-surface'
            }`}
          >
            Sign In
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={mode === 'signup'}
            onClick={() => setMode('signup')}
            className={`py-2 rounded-control font-label text-label-lg transition-colors duration-120 ease-out ${
              mode === 'signup'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-muted hover:text-on-surface'
            }`}
          >
            Create Account
          </button>
        </div>

        {authError && (
          <div
            role="alert"
            className="bg-amber-bg border border-amber-border text-amber-text rounded-control px-3 py-2 font-body text-body-sm"
          >
            {authError}
          </div>
        )}

        {/* Form Fields */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <label
              htmlFor="auth-email"
              className="font-label text-label-lg text-on-surface"
            >
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3 py-2 bg-surface border border-border rounded-control font-body text-body-md text-on-surface placeholder:text-on-surface-muted focus:outline-none focus:border-deep-teal focus:ring-1 focus:ring-deep-teal"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="auth-password"
              className="font-label text-label-lg text-on-surface"
            >
              Password
            </label>
            <div className="relative flex items-center">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full pl-3 pr-10 py-2 bg-surface border border-border rounded-control font-body text-body-md text-on-surface placeholder:text-on-surface-muted focus:outline-none focus:border-deep-teal focus:ring-1 focus:ring-deep-teal"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2 p-1 rounded-control text-on-surface-muted hover:text-on-surface transition-colors duration-120 ease-out"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" strokeWidth={1.75} />
                ) : (
                  <Eye className="w-4 h-4" strokeWidth={1.75} />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={authLoading}
            className="mt-1 w-full inline-flex items-center justify-center px-5 py-3 rounded-control bg-primary hover:bg-deep-teal-hover disabled:opacity-60 text-on-primary font-label text-label-lg transition-colors duration-120 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-teal focus-visible:ring-offset-2"
          >
            {authLoading
              ? 'Signing in...'
              : mode === 'signin'
              ? authModalCity
                ? 'Sign In & Save Trip'
                : 'Sign In'
              : authModalCity
              ? 'Create Account & Save Trip'
              : 'Create Account'}
          </button>
        </form>

        {/* Subtle Divider + Guest Link */}
        <div className="flex flex-col items-center gap-3">
          <div className="w-full flex items-center gap-3">
            <div className="flex-1 border-t border-border" />
            <span className="font-label text-label-md text-on-surface-muted">or</span>
            <div className="flex-1 border-t border-border" />
          </div>

          <button
            type="button"
            onClick={closeAuthModal}
            className="font-label text-label-md text-on-surface-muted hover:text-on-surface transition-colors duration-120 ease-out"
          >
            Continue editing as guest
          </button>
        </div>
      </section>
    </div>
  );
}
