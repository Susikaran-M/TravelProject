import { createContext, useCallback, useContext, useState } from 'react';
import {
  clearStoredUser,
  getStoredUser,
  signIn as apiSignIn,
} from '../services/tripApi';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalCity, setAuthModalCity] = useState('');
  const [pendingSaveAction, setPendingSaveAction] = useState(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const openAuthModal = useCallback(({ cityName = '', onSuccess = null } = {}) => {
    setAuthModalCity(cityName);
    setPendingSaveAction(() => onSuccess);
    setAuthError('');
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
    setPendingSaveAction(null);
    setAuthError('');
  }, []);

  const signIn = useCallback(
    async (email, password, mode = 'signin') => {
      setAuthLoading(true);
      setAuthError('');
      try {
        const loggedInUser = await apiSignIn(email, password, mode);
        setUser(loggedInUser);
        setIsAuthModalOpen(false);
        const callback = pendingSaveAction;
        setPendingSaveAction(null);
        if (typeof callback === 'function') {
          await callback(loggedInUser);
        }
        return loggedInUser;
      } catch (err) {
        setAuthError(err?.message || 'Unable to sign in. Please try again.');
        throw err;
      } finally {
        setAuthLoading(false);
      }
    },
    [pendingSaveAction]
  );

  const signOut = useCallback(() => {
    clearStoredUser();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isAuthModalOpen,
        authModalCity,
        authLoading,
        authError,
        openAuthModal,
        closeAuthModal,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
