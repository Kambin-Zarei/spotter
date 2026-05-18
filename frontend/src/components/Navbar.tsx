import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import styles from './Navbar.module.css';

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <nav className={styles.navbar}>
      <Link to="/" className={styles.logo}>
        Spotter
      </Link>
      <div className={styles.links}>
        {user ? (
          <>
            <Link to="/" className={styles.link}>
              Dashboard
            </Link>
            <Link to="/events/my-events" className={styles.link}>
              My Events
            </Link>
            <Link to="/events/create" className={styles.link}>
              Create Event
            </Link>
            <div className={styles.divider} />
            <button
              onClick={logout}
              className={`${styles.link} ${styles.logout}`}
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className={styles.link}>
              Login
            </Link>
            <Link to="/register" className={styles.link}>
              Register
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
