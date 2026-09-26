'use client';

import SearchWidget, { type SearchDefaults, type SearchTab } from '../home/search-widget';

/** Single-service search form for the flights, hotels and buses pages. */
export default function ServiceSearch({ tab, defaults }: { tab: SearchTab; defaults: SearchDefaults }) {
  return <SearchWidget tab={tab} single defaults={defaults} />;
}
