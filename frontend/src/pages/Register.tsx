import { useAuth } from '../context/AuthContext.tsx';
import {
  AuthPage,
  type AuthPageProps,
  extractErrorMessage,
} from './AuthPage.tsx';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export function Register() {
  const { register } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string[] | null>(null);
  const navigate = useNavigate();
  async function onSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    try {
      await register({ email, password });
      navigate('/');
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  const props: AuthPageProps = {
    title: 'Register',
    subtitle: 'Create an account!',
    buttonText: 'CONTINUE',
    linkPrompt: 'Already have an account?',
    linkLabel: 'Login',
    linkTo: '/login',
    onSubmit,
    email,
    setEmail,
    password,
    setPassword,
    error,
  };
  return <AuthPage {...props} />;
}
