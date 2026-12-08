import type { ComponentType, LazyExoticComponent } from 'react';
import secrets from './01-secrets';

/** One page of Eve's notebook = one episode of the series. Its routes live under /<id>/. */
export interface Episode {
  /** Two digits, also the URL segment: /01, /01/theory. */
  id: string;
  title: string;
  blurb: string;
  /** Sub-path → page. '' is the episode's main page. */
  pages: Record<string, LazyExoticComponent<ComponentType>>;
}

/** New episode: add a folder next to 01-secrets and list it here. The hub and the router pick it up. */
export const EPISODES: Episode[] = [secrets];
