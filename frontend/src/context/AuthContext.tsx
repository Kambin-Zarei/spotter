import {
  type AuthData,
  login as auth_login,
  register as auth_register,
} from '../api/auth.ts';

import { accessToken, client, setAccessToken } from '../api/client.ts';

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

interface User {
  id: number;
  email: string;
  role: string | null;
}

interface AuthContract {
  user: User | null;
  loading: boolean;
  sessionLoading: boolean;
  login: (data: AuthData) => Promise<void>;
  register: (data: AuthData) => Promise<void>;
  logout: () => void;
}
const AuthContext = createContext<AuthContract | null>(null);

function decodeUser(token: string): User | null {
  const payload = JSON.parse(atob(token.split('.')[1]));
  return {
    id: Number(payload.sub),
    email: payload.email,
    role: payload.role ?? null,
  };
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    if (!accessToken) return null;
    return decodeUser(accessToken);
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [sessionLoading, setSessionLoading] = useState<boolean>(true);

  useEffect(() => {
    async function restoreSession() {
      try {
        const res = await client.get('/auth/me');
        setUser(res.data);
      } catch {
        setUser(null);
      } finally {
        setSessionLoading(false);
      }
    }

    restoreSession();
  }, []);

  async function login(data: AuthData) {
    setLoading(true);
    try {
      const res = await auth_login(data);
      setAccessToken(res.access_token);
      setUser(decodeUser(res.access_token));
    } finally {
      setLoading(false);
    }
  }

  async function register(data: AuthData) {
    setLoading(true);
    try {
      const res = await auth_register(data);
      setAccessToken(res.access_token);
      setUser(decodeUser(res.access_token));
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    client.delete('/auth/logout');
    setAccessToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, sessionLoading, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}
