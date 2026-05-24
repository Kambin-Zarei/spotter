import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import { useState } from 'react';
import styles from './Navbar.module.css';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [dark, setDark] = useState(
    () => localStorage.getItem('theme') !== 'light',
  );

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    localStorage.setItem('theme', next ? 'dark' : 'light');
    document.documentElement.setAttribute(
      'data-theme',
      next ? 'dark' : 'light',
    );
  }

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
      <div
        className={`${styles.links}${menuOpen ? ' ' + styles.linksOpen : ''}`}
      >
        {user ? (
          <>
            <Link
              to="/"
              className={
                styles.link + (pathname === '/' ? ' ' + styles.linkActive : '')
              }
              onClick={handleLinkClick}
            >
              Dashboard
            </Link>
            <Link
              to="/events/my-events"
              className={
                styles.link +
                (pathname.startsWith('/events/my-events')
                  ? ' ' + styles.linkActive
                  : '')
              }
              onClick={handleLinkClick}
            >
              My Events
            </Link>
            <Link
              to="/events/create"
              className={
                styles.link +
                (pathname.startsWith('/events/create')
                  ? ' ' + styles.linkActive
                  : '')
              }
              onClick={handleLinkClick}
            >
              Create Event
            </Link>
            <div className={styles.divider} />
            <button
              onClick={() => {
                logout();
                setMenuOpen(false);
              }}
              className={`${styles.link} ${styles.logout}`}
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <Link
              to="/login"
              className={
                styles.link +
                (pathname.startsWith('/login') ? ' ' + styles.linkActive : '')
              }
              onClick={handleLinkClick}
            >
              Login
            </Link>
            <Link
              to="/register"
              className={
                styles.link +
                (pathname.startsWith('/register')
                  ? ' ' + styles.linkActive
                  : '')
              }
              onClick={handleLinkClick}
            >
              Register
            </Link>
          </>
        )}
        <div className={styles.divider} />
        <div className={styles.themeToggle}>
          <button
            className={`${styles.link} ${dark ? styles.linkActive : ''}`}
            onClick={() => {
              if (!dark) toggleTheme();
            }}
          >
            Dark
          </button>
          <button
            className={`${styles.link} ${!dark ? styles.linkActive : ''}`}
            onClick={() => {
              if (dark) toggleTheme();
            }}
          >
            Light
          </button>
        </div>
      </div>
    </nav>
  );
}
