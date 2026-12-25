import { NavLink } from 'react-router-dom';
import { LogOut, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, isAuthenticated, openAuthModal, signOut } = useAuth();

  const navLinkClass = ({ isActive }) =>
    `h-full inline-flex items-center border-b-2 font-label text-label-lg transition-colors duration-120 ease-out ${
      isActive
        ? 'border-deep-teal text-on-surface'
        : 'border-transparent text-on-surface-muted hover:text-on-surface'
    }`;

  return (
    <header className="no-print h-14 shrink-0 bg-surface border-b border-border px-5 flex items-center justify-between z-30">
      <NavLink to="/" className="flex items-center gap-2 focus:outline-none">
        <svg
          className="w-7 h-7 text-deep-teal shrink-0"
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M14 3C9.029 3 5 7.029 5 12c0 6.25 7.62 12.14 8.48 12.78a.88.88 0 0 0 1.04 0C15.38 24.14 23 18.25 23 12c0-4.971-4.029-9-9-9Z"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path d="M14 8.5 17.5 12 14 15.5 10.5 12 14 8.5Z" fill="currentColor" />
        </svg>
        <span className="font-headline text-headline-lg text-on-surface tracking-tight">
          RouteCraft
        </span>
      </NavLink>

      <nav aria-label="Primary navigation" className="flex items-center gap-6 h-full">
        <NavLink to="/" end className={navLinkClass}>
          <span>Plan Trip</span>
        </NavLink>
        <NavLink to="/trips" className={navLinkClass}>
          <span>My Trips</span>
        </NavLink>

        {isAuthenticated ? (
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-md">
              <User className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>{user?.name || user?.email}</span>
            </span>
            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-control bg-surface border border-border hover:bg-canvas text-on-surface font-label text-label-lg transition-colors duration-120 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-teal"
            >
              <LogOut className="w-3.5 h-3.5 text-on-surface-muted" strokeWidth={1.75} />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => openAuthModal()}
            className="inline-flex items-center justify-center px-4 py-1.5 rounded-control bg-surface border border-border hover:bg-canvas text-on-surface font-label text-label-lg transition-colors duration-120 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-teal"
          >
            <span>Sign In</span>
          </button>
        )}
      </nav>
    </header>
  );
}
