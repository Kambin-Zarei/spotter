import styles from './AuthPage.module.css';
import axios from 'axios';
import { Link } from 'react-router-dom';

export interface AuthPageProps {
  title: string;
  subtitle: string | null;
  buttonText: string;
  linkPrompt: string;
  linkLabel: string;
  linkTo: string;
  onSubmit: (e: React.SyntheticEvent<HTMLFormElement>) => void;
  email: string;
  setEmail: React.Dispatch<React.SetStateAction<string>>;
  password: string;
  setPassword: React.Dispatch<React.SetStateAction<string>>;
  error: string[] | null;
}

export function AuthPage(props: AuthPageProps) {
  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <h1 className={styles.title}>{props.title}</h1>
        <h2 className={styles.subtitle}>{props.subtitle}</h2>
        <form className={styles.form} onSubmit={props.onSubmit}>
          <input
            className={styles.input}
            type="email"
            value={props.email}
            placeholder="EMAIL"
            onChange={(e) => props.setEmail(e.target.value)}
          />
          <input
            className={styles.input}
            type="password"
            value={props.password}
            placeholder="PASSWORD"
            onChange={(e) => props.setPassword(e.target.value)}
          />
          <button type="submit" className={styles.button}>
            {props.buttonText}
          </button>
        </form>
        {props.error && props.error.length > 0 && (
          <ul className={styles.errorList}>
            {props.error.map((msg, i) => (
              <li key={i} className={styles.errorItem}>
                {msg}
              </li>
            ))}
          </ul>
        )}
        <p className={styles.linkPrompt}>
          {props.linkPrompt}
          <Link className={styles.linkLabel} to={props.linkTo}>
            {props.linkLabel}
          </Link>
        </p>
      </div>
    </div>
  );
}

export function extractErrorMessage(e: unknown): string[] {
  if (!axios.isAxiosError(e)) {
    return ['A problem has occurred, please try again later.'];
  }
  const data = e.response?.data as Record<string, unknown> | undefined;
  if (!data) {
    return ['A problem has occurred, please try again later.'];
  }
  if (typeof data.message === 'string') {
    return [data.message];
  }
  if (typeof data.errors === 'object' && data.errors) {
    const json = (data.errors as Record<string, unknown>).json;
    if (typeof json === 'object' && json) {
      const msgs = Object.values(json as Record<string, unknown>)
        .flat()
        .filter((m): m is string => typeof m === 'string');
      if (msgs.length > 0) {
        return msgs;
      }
    }
  }
  return ['A problem has occurred, please try again later.'];
}
