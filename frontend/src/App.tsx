import { Navigate, Routes, Route } from 'react-router-dom';
import { useAuth } from './context/AuthContext.tsx';
import { Login } from './pages/Login.tsx';
import { Register } from './pages/Register.tsx';

export default function App() {
  const { user } = useAuth();
  return (
    <>
      <Routes>
        <Route
          path="/"
          element={user ? <h1>Home</h1> : <Navigate to="/login" />}
        />
        <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
        <Route
          path="/register"
          element={user ? <Navigate to="/" /> : <Register />}
        />
      </Routes>
    </>
  );
}
