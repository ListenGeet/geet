export async function getPublicCatalogue<T>(path: string): Promise<T> {
  const api = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '');
  if (!api) throw new Error('NEXT_PUBLIC_API_URL is required for public catalogue pages.');
  const response = await fetch(`${api}${path}`, { next: { revalidate: 300 } });
  if (!response.ok) throw new Error(`Public catalogue request failed: ${response.status}`);
  return (await response.json()) as T;
}
