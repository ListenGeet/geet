import { romanizeIndic } from './transliteration';

export function slugify(value: string): string {
  const romanized = romanizeIndic(value) ?? value;
  const slug = romanized
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase('en')
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-+|-+$/gu, '');
  return slug || 'item';
}

export function slugWithId(value: string, id: string): string {
  if (!/^[a-z0-9]{12}$/.test(id))
    throw new Error('Entity ID must be 12 lowercase letters or digits');
  return `${slugify(value)}-${id}`;
}

export function entityIdFromSlug(value: string): string | null {
  const match = /(?:^|-)([a-z0-9]{12})$/.exec(value);
  return match?.[1] ?? null;
}
