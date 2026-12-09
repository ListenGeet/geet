'use client';

import { FullSearchTrigger } from 'fumadocs-ui/layouts/shared/slots/search-trigger';
import { GuideIcon } from './GuideIcon';

export function SearchButton({ compact = false }: { compact?: boolean }) {
  return (
    <FullSearchTrigger className={`search-trigger${compact ? ' search-trigger--compact' : ''}`}>
      <GuideIcon name="search" />
      <span>Search guides</span>
      {!compact ? <kbd aria-hidden="true">⌘ K</kbd> : null}
    </FullSearchTrigger>
  );
}
