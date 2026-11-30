import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { api, setUnauthorizedHandler } from '../api/client';
import { ApiError, toNetworkError, unwrap } from '../api/errors';
import { queryClient } from '../api/query-client';
import { isSupportedMobileRole, type User } from '../api/types';
import { withTimeout } from '../lib/with-timeout';
import { clearToken, getToken, loadUser, saveToken, saveUser } from './token-store';

/** A cold start on a dead gateway must not leave the splash gate spinning forever. */
const SESSION_RESTORE_TIMEOUT_MS = 8_000;

type AuthStatus = 'restoring' | 'signedOut' | 'signedIn';

type AuthState = {
  status: AuthStatus;
  user: User | null;
};

type AuthContextValue = AuthState & {
  login: (email: string, password: string) => Promise<User>;
  register: (fullName: string, email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'restoring', user: null });

  useEffect(() => {
    let cancelled = false;

    async function restore() {
      try {
        const token = await getToken();
        if (!token) {
          if (!cancelled) setState({ status: 'signedOut', user: null });
          return;
        }

        const cachedUser = await loadUser<User>();

        try {
          const result = await withTimeout(
            api.GET('/api/auth/me'),
            SESSION_RESTORE_TIMEOUT_MS,
            'Hết thời gian kiểm tra phiên đăng nhập.'
          );
          const data = unwrap(result);
          const user = data.user as User;

          if (!isSupportedMobileRole(user.role)) {
            await clearToken();
            if (!cancelled) setState({ status: 'signedOut', user: null });
            return;
          }

          await saveUser(user);
          if (!cancelled) setState({ status: 'signedIn', user });
        } catch (error) {
          // Offline or backend hiccup: keep a cached session so the gate stays
          // usable; only an explicit auth rejection clears it.
          const rejected =
            error instanceof ApiError && (error.status === 401 || error.status === 403);
          if (cachedUser && isSupportedMobileRole(cachedUser.role) && !rejected) {
            if (!cancelled) setState({ status: 'signedIn', user: cachedUser });
            return;
          }
          if (rejected) {
            await clearToken();
          }
          if (!cancelled) setState({ status: 'signedOut', user: null });
        }
      } catch {
        // SecureStore can reject when the device keystore is unavailable.
        if (!cancelled) setState({ status: 'signedOut', user: null });
      }
    }

    restore();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const result = await api.POST('/api/auth/login', {
        body: { email: email.trim().toLowerCase(), password },
      });
      const data = unwrap(result);
      const user = data.user as User;

      if (!isSupportedMobileRole(user.role)) {
        throw new ApiError(
          403,
          'ROLE_NOT_SUPPORTED',
          'Tài khoản này không dùng được ứng dụng di động.'
        );
      }

      await saveToken(data.token);
      await saveUser(user);
      queryClient.clear();
      setState({ status: 'signedIn', user });
      return user;
    } catch (error) {
      throw toNetworkError(error);
    }
  }, []);

  const register = useCallback(async (fullName: string, email: string, password: string) => {
    try {
      const result = await api.POST('/api/auth/register', {
        body: { fullName: fullName.trim(), email: email.trim().toLowerCase(), password },
      });
      const data = unwrap(result);
      const user = data.user as User;
      await saveToken(data.token);
      await saveUser(user);
      queryClient.clear();
      setState({ status: 'signedIn', user });
      return user;
    } catch (error) {
      throw toNetworkError(error);
    }
  }, []);

  const logout = useCallback(async () => {
    await clearToken();
    queryClient.clear();
    setState({ status: 'signedOut', user: null });
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      void logout();
    });
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const value = useMemo<AuthContextValue>(
    () => ({ ...state, login, register, logout }),
    [state, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>');
  return value;
}
