import { docsLlms } from '@/lib/source';

export const revalidate = false;

export async function GET() {
  const response = await docsLlms.serve('/llms.txt');
  if (!response) throw new Error('Failed to render the LLM index.');

  return new Response(await response.text(), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
