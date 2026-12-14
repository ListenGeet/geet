import { docsLlms } from '@/lib/source';
import { homeMarkdown } from '@/lib/home-markdown';

export const revalidate = false;

export async function GET() {
  const content = await docsLlms.full();
  return new Response(`${homeMarkdown}\n\n${content}`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
