import { docsLlms } from '@/lib/source';
import { homeIndexEntry } from '@/lib/home-markdown';

export const revalidate = false;

export async function GET() {
  const response = await docsLlms.serve('/llms.txt');
  if (!response) throw new Error('Failed to render the LLM index.');

  const index = await response.text();
  return new Response(`${index}\n\n${homeIndexEntry}`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
