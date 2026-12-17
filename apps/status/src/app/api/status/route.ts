import { liveSnapshot } from '@/lib/snapshot';

export const dynamic = 'force-dynamic';

/** Machine-readable status: { overall, components: [{ id, name, status, latencyMs, uptime90 }] }. */
export async function GET() {
  const snapshot = await liveSnapshot();
  const body = {
    generatedAt: snapshot.generatedAt,
    overall: snapshot.overall,
    components: snapshot.components.map((component) => ({
      id: component.target.id,
      name: component.target.name,
      status: component.result.status,
      latencyMs: component.result.latencyMs,
      uptime90: component.uptime90,
    })),
  };
  return Response.json(body, {
    status: 200,
    headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' },
  });
}
