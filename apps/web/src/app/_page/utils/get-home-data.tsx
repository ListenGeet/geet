/* eslint-disable */
// @ts-nocheck
async function getHomeData(token: string | null, authenticated: boolean): Promise<HomeData | null> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '');
  if (!apiUrl || (authenticated && !token)) return null;

  try {
    const response = token
      ? await fetch(`${apiUrl}/api/home`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        })
      : await fetch(`${apiUrl}/api/home`, { next: { revalidate: 60 } });
    if (!response.ok) return null;
    return (await response.json()) as HomeData;
  } catch {
    return null;
  }
}
