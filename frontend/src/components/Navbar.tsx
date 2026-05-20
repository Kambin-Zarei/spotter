import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import { useState } from 'react';
import styles from './Navbar.module.css';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  function handleLinkClick() {
    setMenuOpen(false);
  }

  return (
    <nav className={styles.navbar}>
      <Link to="/" className={styles.logo} onClick={handleLinkClick}>
        Spotter
      </Link>
      <button
        className={`${styles.hamburger}${menuOpen ? ' ' + styles.hamburgerOpen : ''}`}
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="Toggle menu"
      >
        <span />
        <span />
        <span />
      </button>
      <div className={`${styles.links}${menuOpen ? ' ' + styles.linksOpen : ''}`}>
        {user ? (
          <>
            <Link to="/" className={styles.link} onClick={handleLinkClick}>
              Dashboard
            </Link>
            <Link to="/events/my-events" className={styles.link} onClick={handleLinkClick}>
              My Events
            </Link>
            <Link to="/events/create" className={styles.link} onClick={handleLinkClick}>
              Create Event
            </Link>
            <div className={styles.divider} />
            <button
              onClick={() => { logout(); setMenuOpen(false); }}
              className={`${styles.link} ${styles.logout}`}
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className={styles.link} onClick={handleLinkClick}>
              Login
            </Link>
            <Link to="/register" className={styles.link} onClick={handleLinkClick}>
              Register
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
