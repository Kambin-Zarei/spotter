import styles from './Auth.module.css';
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
