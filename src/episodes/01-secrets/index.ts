import { lazy } from 'react';
import type { Episode } from '../registry';

/** Page 1 of Eve's notebook: Schnorr identification. */
const secrets: Episode = {
  id: '01',
  title: 'Секреты',
  blurb: 'Как доказать, что знаешь секрет, не показав его. Протокол Шнорра.',
  pages: {
    '': lazy(() => import('./Round')),
    theory: lazy(() => import('./Theory')),
    eve: lazy(() => import('./PlayEve')),
    lab: lazy(() => import('./lab/Lab')),
  },
};

export default secrets;
