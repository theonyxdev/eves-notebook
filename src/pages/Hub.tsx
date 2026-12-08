import { EPISODES } from '../episodes/registry';
import { LinkCard, LinkCards } from '../ui/LinkCard';
import { Page } from '../ui/Page';
import { Stage } from '../ui/Stage';
import { useDirector } from '../world/World';
import styles from './Hub.module.css';

/** The cover of Eve's notebook: meet the characters, pick a page. */
export default function Hub() {
  const director = useDirector();
  return (
    <Page
      crumbs={[{ label: 'The Onyx Dev · Alice & Bob' }]}
      title={<>Блокнот <span className="ev">Евы</span></>}
      lead="Алиса доказывает, Боб проверяет, Ева подслушивает. Каждая серия добавляет страницу в блокнот Евы: что она услышала и почему этого не хватило."
    >
      <section className={`wrap ${styles.cast}`}>
        <Stage director={director} withHabits label="Алиса и Боб по разные стороны линии связи, Ева наблюдает сверху справа. Нажми на героя." />
      </section>
      <section className="wrap section">
        <h2>Страницы</h2>
        <LinkCards>
          {EPISODES.map(ep => (
            <LinkCard key={ep.id} to={`/${ep.id}`} tone="ev" kicker={`Страница ${Number(ep.id)} · серия ${Number(ep.id)}`} title={ep.title} text={ep.blurb} />
          ))}
        </LinkCards>
      </section>
    </Page>
  );
}
