/* eslint-disable */
// @ts-nocheck
type Report = {
  id: string;
  track_id: string | null;
  kind: string;
  reason: string;
  note: string | null;
  claimant: Record<string, unknown> | null;
  status: string;
  created_at: string;
  tracks: { id: string; title: string; artist: string; status: string } | null;
};
