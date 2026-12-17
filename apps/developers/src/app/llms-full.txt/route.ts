import { docsLlms } from '@/lib/source';

export const revalidate = false;

export async function GET() {
  const content = await docsLlms.full();
  return new Response(content, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
