export const CDN_BASE_URL = 'https://cdn.listengeet.com';

export function cdnAsset(path: string): string {
  return `${CDN_BASE_URL}${path}`;
}
