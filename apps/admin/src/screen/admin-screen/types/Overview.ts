/* eslint-disable */
// @ts-nocheck
type Overview = {
  songsReady: number;
  processing: number;
  failed: number;
  openReports: number;
  activeUsers7d: number;
  storage: { used: number; cap: number };
  egress: { used: number; cap: number; estimated: boolean };
  assistant: { today: number; limitPerUser: number };
  provider: string;
  bucket: string;
  needsAttention: { id: string; reason: string; created_at: string }[];
  audit: {
    id: string;
    action: string;
    target_type: string;
    target_id: string;
    created_at: string;
  }[];
};
