import { useAuth } from '../context/AuthContext.tsx';
import { AuthPage, type AuthPageProps } from './AuthPage.tsx';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();
  async function onSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    await login({ email, password });
    navigate('/');
  }

  const props: AuthPageProps = {
    title: 'Sign In',
    subtitle: 'Welcome back!',
    buttonText: 'CONTINUE',
    linkPrompt: "Don't have an account?",
    linkLabel: 'Register',
    linkTo: '/register',
    onSubmit,
    email,
    setEmail,
    password,
    setPassword,
  };
  return <AuthPage {...props} />;
}
