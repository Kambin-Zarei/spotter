import { Navigate, Outlet } from 'react-router-dom';
import useAuth from '../context/useAuth.ts';

export default function EventsLayout() {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" />;

  return <Outlet />;
}
