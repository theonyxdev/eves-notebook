import { Link } from 'react-router-dom';
import styles from './LinkCard.module.css';

interface LinkCardProps {
  to: string;
  /** Kicker line above the title, in one of the character colours. */
  kicker: string;
  tone: 'x' | 'c' | 'ev';
  title: string;
  text: string;
  /** A plain link outside the app (the static lab), not a route. */
  external?: boolean;
}

export function LinkCard({ to, kicker, tone, title, text, external }: LinkCardProps) {
  const body = (
    <>
      <div className={`${styles.kicker} ${tone}`}>{kicker}</div>
      <h3>{title}</h3>
      <p>{text}</p>
    </>
  );
  return external
    ? <a className={styles.card} href={to}>{body}</a>
    : <Link className={styles.card} to={to}>{body}</Link>;
}

export function LinkCards({ children }: { children: React.ReactNode }) {
  return <div className={styles.grid}>{children}</div>;
}
