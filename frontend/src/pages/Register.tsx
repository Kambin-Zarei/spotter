import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuth from '../context/useAuth.ts';
import { extractErrorMessage } from './AuthPage.tsx';
import styles from './AuthPage.module.css';

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    setErrors([]);
    setLoading(true);
    try {
      await register({ email, password });
      navigate('/');
    } catch (err) {
      setErrors(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.mark}>— ◆ —</div>
        <h1 className={styles.title}>Register</h1>
        <p className={styles.sub}>Create an account.</p>
        <div className={styles.divider}>· · · · ·</div>

        {errors.length > 0 && (
          <ul className={styles.errorList}>
            {errors.map((e, i) => (
              <li key={i} className={styles.errorItem}>
                {e}
              </li>
            ))}
          </ul>
        )}

        <div className={styles.form}>
          <div className={styles.field}>
            <label className={styles.label}>Email</label>
            <input
              className={`${styles.input}${errors.length > 0 ? ' ' + styles.inputError : ''}`}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@school.edu"
              disabled={loading}
            />
          </div>
          <div className={styles.field}>
            <label className={styles.label}>Password</label>
            <input
              className={`${styles.input}${errors.length > 0 ? ' ' + styles.inputError : ''}`}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              disabled={loading}
            />
          </div>
        </div>

        {loading ? (
          <button className={styles.btnLoading} disabled>
            <span className={styles.dots}>
              <span className={styles.dot} />
              <span className={styles.dot} />
              <span className={styles.dot} />
            </span>
          </button>
        ) : (
          <button className={styles.btn} onClick={handleSubmit}>
            Continue →
          </button>
        )}

        <div className={styles.divider}>· · · · ·</div>
        <p className={styles.linkPrompt}>
          Already have an account?{' '}
          <Link to="/login" className={styles.linkLabel}>
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}
