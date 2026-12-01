import { useCallback, useEffect, useState, type ReactNode } from 'react';
import type { User } from '../types/models';
import { authService, type LoginPayload } from '../services/authService';
import { ApiError } from '../services/ApiError';
import { APP_SESSION_KEY } from '../constants/brand';
import { findDemoAccount, findDemoAccountByEmail } from '../mocks/demoAccounts';
import { AuthContext } from './authContext';

function readStoredUser(): User | null {
  try {
    const raw = localStorage.getItem(APP_SESSION_KEY) ?? sessionStorage.getItem(APP_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as User;
    if (!parsed || typeof parsed !== 'object' || !parsed.id || !parsed.role) return null;
    return parsed;
  } catch {
    return null;
  }
}

function persistUser(user: User, remember = true): void {
  try {
    const target = remember ? localStorage : sessionStorage;
    const other = remember ? sessionStorage : localStorage;
    other.removeItem(APP_SESSION_KEY);
    target.setItem(APP_SESSION_KEY, JSON.stringify(user));
  } catch {
    // Stockage indisponible (navigation privée) : la session reste en mémoire.
  }
}

function clearStoredUser(): void {
  try {
    localStorage.removeItem(APP_SESSION_KEY);
    sessionStorage.removeItem(APP_SESSION_KEY);
  } catch {
    // Rien à faire.
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => readStoredUser());
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    const stored = readStoredUser();
    if (stored) {
      setUser(stored);
      return;
    }

    try {
      const me = await authService.me();
      setUser(me);
      persistUser(me);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    void (async () => {
      await refresh();
      setIsLoading(false);
    })();
  }, [refresh]);

  // Écoute l'événement global déclenché par l'intercepteur Axios sur 401
  useEffect(() => {
    const handler = () => {
      clearStoredUser();
      setUser(null);
    };
    window.addEventListener('auth:unauthorized', handler);
    return () => window.removeEventListener('auth:unauthorized', handler);
  }, []);

  const login = useCallback(async (payload: LoginPayload) => {
    const remember = payload.remember ?? true;
    try {
      const res = await authService.login(payload);
      setUser(res.user);
      persistUser(res.user, remember);
      return res.user;
    } catch (err) {
      // Mode démonstration : si l'API n'est pas disponible (ou refuse les
      // comptes de démo), on bascule sur le compte local correspondant.
      const demo = findDemoAccount(payload.email, payload.password);
      const canFallback =
        !!demo &&
        (!(err instanceof ApiError) || [0, 401, 404].includes(err.status));

      if (demo && canFallback) {
        setUser(demo.user);
        persistUser(demo.user, remember);
        return demo.user;
      }

      throw err;
    }
  }, []);

  const loginAsDemo = useCallback(async (email: string) => {
    const demo = findDemoAccountByEmail(email);
    if (!demo) {
      throw new ApiError('Compte de démonstration introuvable.', 404, 'NOT_FOUND');
    }
    setUser(demo.user);
    persistUser(demo.user);
    return demo.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Le backend peut être indisponible : on nettoie quand même la session.
    } finally {
      clearStoredUser();
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        loginAsDemo,
        logout,
        refresh,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
