import EventsLayout from './components/EventsLayout.tsx';
import Navbar from './components/Navbar.tsx';
import { useAuth } from './context/AuthContext.tsx';
import { setNavigate } from './lib/navigate.ts';
import { CreateEvent } from './pages/CreateEvent.tsx';
import { Dashboard } from './pages/Dashboard.tsx';
import { Login } from './pages/Login.tsx';
import { MyEvents } from './pages/MyEvents.tsx';
import { Register } from './pages/Register.tsx';
import { useEffect } from 'react';
import { Navigate, Routes, Route, useNavigate } from 'react-router-dom';

export default function App() {
  const { sessionLoading, user } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    setNavigate(navigate);
  }, []);

  if (sessionLoading) return null;
  return (
    <>
      <Navbar />
      <Routes>
        <Route
          path="/"
          element={user ? <Dashboard /> : <Navigate to="/login" />}
        />
        <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
        <Route
          path="/register"
          element={user ? <Navigate to="/" /> : <Register />}
        />
        <Route path="events" element={<EventsLayout />}>
          <Route path="my-events" element={<MyEvents />} />
          <Route path="create" element={<CreateEvent />} />
        </Route>
      </Routes>
    </>
  );
}
