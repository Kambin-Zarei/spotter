import {
  type AuthData,
  login as auth_login,
  register as auth_register,
} from '../api/auth.ts';

import { accessToken, client, setAccessToken } from '../api/client.ts';

import { AuthContext, decodeUser, type User } from './auth.ts';

import { useEffect, useState, type ReactNode } from 'react';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    if (!accessToken) return null;
    return decodeUser(accessToken);
  });
  const [sessionLoading, setSessionLoading] = useState<boolean>(true);

  useEffect(() => {
    async function restoreSession() {
      try {
        const res = await client.post('/auth/refresh');
        setAccessToken(res.data.access_token);
        const me = await client.get('/auth/me');
        setUser(me.data);
      } catch {
        setUser(null);
      } finally {
        setSessionLoading(false);
      }
    }

    restoreSession();
  }, []);

  async function login(data: AuthData) {
    const res = await auth_login(data);
    setAccessToken(res.access_token);
    setUser(decodeUser(res.access_token));
  }

  async function register(data: AuthData) {
    const res = await auth_register(data);
    setAccessToken(res.access_token);
    setUser(decodeUser(res.access_token));
  }

  function logout() {
    client.delete('/auth/logout');
    setAccessToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{ user, sessionLoading, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}
