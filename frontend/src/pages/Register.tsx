import { useAuth } from '../context/AuthContext.tsx';
import { AuthPage, type AuthPageProps } from './AuthPage.tsx';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export function Register() {
  const { register } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();
  async function onSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    await register({ email, password });
    navigate('/');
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
  };
  return <AuthPage {...props} />;
}
