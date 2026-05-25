import { type AuthData } from '../api/auth.ts';
import { createContext } from 'react';

const AuthContext = createContext<AuthContract | null>(null);

interface AuthContract {
  user: User | null;
  sessionLoading: boolean;
  login: (data: AuthData) => Promise<void>;
  register: (data: AuthData) => Promise<void>;
  logout: () => void;
}

function decodeUser(token: string): User | null {
  const payload = JSON.parse(atob(token.split('.')[1]));
  return {
    id: Number(payload.sub),
    email: payload.email,
    role: payload.role ?? null,
  };
}

interface User {
  id: number;
  email: string;
  role: string | null;
}

export { AuthContext, type AuthContract, decodeUser, type User };
