import { docsLlms } from '@/lib/source';
import { homeMarkdown } from '@/lib/home-markdown';

export const revalidate = false;
// other paths are 404s, never cached responses
export const dynamicParams = false;

export async function GET(_req: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  if (path.join('/') === 'docs/index.md') {
    return new Response(homeMarkdown, {
      headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
    });
  }

  return (await docsLlms.serve(`/${path.join('/')}`)) ?? new Response(null, { status: 404 });
}

export async function generateStaticParams() {
  const params: { path: string[] }[] = [{ path: ['docs', 'index.md'] }];
  for (const file of await docsLlms.files()) {
    // `/llms.txt` and `/llms-full.txt` have their own routes
    if (!/^\/llms(-full)?\.txt$/.test(file))
      params.push({ path: decodeURI(file).slice(1).split('/') });
  }
  return params;
}
