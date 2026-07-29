import { createContext, useContext, useState, useCallback } from 'react';

// Lightweight UI coordination: lets any component open the auth modal or
// raise a transient toast without prop-drilling.
const UIContext = createContext(null);

export function UIProvider({ children }) {
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [toast, setToast] = useState(null);

  const openAuth = useCallback((mode = 'login') => {
    setAuthMode(mode);
    setAuthOpen(true);
  }, []);
  const closeAuth = useCallback(() => setAuthOpen(false), []);

  const showToast = useCallback((message, kind = 'success') => {
    setToast({ message, kind, id: Date.now() });
    setTimeout(() => setToast(null), 3200);
  }, []);

  return (
    <UIContext.Provider
      value={{ authOpen, authMode, openAuth, closeAuth, toast, showToast }}
    >
      {children}
    </UIContext.Provider>
  );
}

export const useUI = () => useContext(UIContext);
