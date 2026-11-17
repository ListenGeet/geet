export type Track = {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration_s: number;
  cover_path: string | null;
  uploader: string;
  status: string;
  plays: number;
  created_at: string;
};
export type Profile = {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  role: 'user' | 'admin';
  language?: string | null;
  favorite_artists?: string[];
  onboarded?: boolean;
};
export type Playlist = {
  id: string;
  owner: string;
  name: string;
  cover_path: string | null;
  share_code: string;
  shared: boolean;
};
export type Friendship = {
  id: string;
  requester: string;
  addressee: string;
  status: 'pending' | 'accepted' | 'declined' | 'blocked';
};
export type Message = {
  id: string;
  conversation_id: string;
  sender: string;
  type: 'text' | 'track' | 'jam';
  body: string;
  track_id: string | null;
  jam_id: string | null;
  created_at: string;
};
export type Jam = {
  id: string;
  host: string;
  name: string;
  track_id: string | null;
  is_playing: boolean;
  position_ms: number;
  updated_at: string;
  ended: boolean;
  rev?: number;
};
export type Promo = { id: string; title: string; image_url: string; link_url: string; active: boolean };
export const TRACK_COLS = 'id,title,artist,album,duration_s,cover_path,uploader,status,plays,created_at';

export type HistoryRow = { id: string; played_at: string; track: Track | null };
export type LyricLine = { t: number | null; text: string };
export type Lyrics = { lines: LyricLine[]; synced: boolean; preview: boolean; source: string } | null;

/** A recommended song plus the main reason it was picked (artist, similar, friends, album, time, language, popular, sequence). */
export type Rec = Track & { reason?: string };
export type HomeRecs = {
  madeForYou: Rec[];
  because: { seed: Track; tracks: Rec[] }[];
  dailyMix: { id: string; name: string; tracks: Track[] } | null;
};
