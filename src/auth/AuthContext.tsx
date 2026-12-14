import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { authApi } from '../api/auth.api';
import {
  endSession,
  errorMessage,
  restoreSession,
  startSession,
  statusOf,
  subscribeToSessionInvalidation,
} from '../api/client';
import type { User } from '../api/models';

type AuthState =
  | { status: 'loading'; user: null }
  | { status: 'signedOut'; user: null }
  | { status: 'offline'; user: null; message: string }
  | { status: 'signedIn'; user: User };

interface AuthContextValue {
  state: AuthState;
  retry: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<User>;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const signedOut: AuthState = { status: 'signedOut', user: null };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    status: 'loading',
    user: null,
  });

  const refreshUser = useCallback(async () => {
    const user = await authApi.me();
    setState({ status: 'signedIn', user });
    return user;
  }, []);

  const retry = useCallback(async () => {
    setState({ status: 'loading', user: null });
    try {
      if (await restoreSession()) {
        await refreshUser();
      } else {
        setState(signedOut);
      }
    } catch (error) {
      if (statusOf(error) === 401 || statusOf(error) === 403) {
        await endSession().catch(() => {});
        setState(signedOut);
      } else {
        setState({
          status: 'offline',
          user: null,
          message: errorMessage(error),
        });
      }
    }
  }, [refreshUser]);

  useEffect(() => {
    const unsubscribe = subscribeToSessionInvalidation(() =>
      setState(signedOut),
    );
    retry();
    return unsubscribe;
  }, [retry]);

  const signIn = async (email: string, password: string) => {
    const tokens = await authApi.login(email, password);
    try {
      await startSession(tokens);
      await refreshUser();
    } catch (error) {
      const removed = await endSession().catch(() => null);
      authApi
        .logout(removed?.refreshToken ?? tokens.refreshToken)
        .catch(() => {});
      throw new Error(errorMessage(error));
    }
  };

  const signOut = async () => {
    const removal = endSession();
    setState(signedOut);
    const tokens = await removal;
    if (tokens) {
      authApi.logout(tokens.refreshToken).catch(() => {});
    }
  };

  return (
    <AuthContext.Provider
      value={{ state, retry, signIn, signOut, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('AuthProvider is missing.');
  }
  return context;
}
