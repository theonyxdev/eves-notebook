import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import styles from './Page.module.css';

export interface Crumb {
  label: string;
  to?: string;
}

interface PageProps {
  crumbs: Crumb[];
  title: ReactNode;
  lead?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

/** Every page: breadcrumbs, a big title, a lead line, content, and the series footer. */
export function Page({ crumbs, title, lead, children, footer }: PageProps) {
  return (
    <>
      <header className="wrap">
        <nav className={styles.crumbs} aria-label="Где ты">
          {crumbs.map((c, i) => (
            <span key={c.label}>
              {i > 0 && ' · '}
              {c.to ? <Link to={c.to}>{c.label}</Link> : c.label}
            </span>
          ))}
        </nav>
        <h1>{title}</h1>
        {lead && <p className={styles.lead}>{lead}</p>}
      </header>
      {children}
      <footer className={styles.footer}>
        <div className="wrap">
          {footer}
          The Onyx Dev · Alice &amp; Bob. Учебный код под лицензией MIT, не для паролей и кошельков.
          {__REPO_URL__ && <> · <a href={__REPO_URL__}>Код на GitHub</a></>}
        </div>
      </footer>
    </>
  );
}
