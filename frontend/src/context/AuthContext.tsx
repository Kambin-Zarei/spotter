import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

import {
  type AuthData,
  login as auth_login,
  register as auth_register,
} from '../api/auth.ts';

interface User {
  id: number;
  email: string;
  role: string | null;
}

interface AuthContract {
  user: User | null;
  token: string | null;
  loading: boolean;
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
    const t = localStorage.getItem('access_token');
    if (!t) return null;
    return decodeUser(t);
  });
  const [token, setToken] = useState(localStorage.getItem('access_token'));
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    const onStorage = () => {
      const t = localStorage.getItem('access_token');
      if (!t) {
        setToken(null);
        setUser(null);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  async function login(data: AuthData) {
    setLoading(true);
    try {
      const res = await auth_login(data);
      localStorage.setItem('access_token', res.access_token);
      setToken(res.access_token);
      setUser(decodeUser(res.access_token));
    } finally {
      setLoading(false);
    }
  }

  async function register(data: AuthData) {
    setLoading(true);
    try {
      const res = await auth_register(data);
      localStorage.setItem('access_token', res.access_token);
      setToken(res.access_token);
      setUser(decodeUser(res.access_token));
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem('access_token');
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{ user, token, loading, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}
