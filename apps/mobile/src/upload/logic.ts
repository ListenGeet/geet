export const FIELD_MAX = 120;
export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

export const limitField = (value: string): string => value.trim().slice(0, FIELD_MAX);

/** Same cleanup as the web upload page: strip extension and a leading or trailing track number. */
export function titleFromFilename(fileName: string): string {
  return limitField(
    fileName
      .replace(/\.[^.]+$/, '')
      .replace(/^\s*(?:\d{1,3}[\s._-]+|[[(]\d{1,3}[\])][\s._-]*)/, '')
      .replace(/[\s._-]+\d{1,3}\s*$/, '')
      .replace(/[._]+/g, ' ')
      .replace(/\s+/g, ' '),
  );
}

export interface UploadDetails {
  title: string;
  artist: string;
  album: string;
}

export function validateUpload(
  size: number | undefined,
  d: UploadDetails,
): 'ok' | 'too_big' | 'details' {
  if (size !== undefined && size > MAX_UPLOAD_BYTES) return 'too_big';
  if (!d.title.trim() || !d.artist.trim()) return 'details';
  return 'ok';
}

export type UploadStatus = 'uploading' | 'queued' | 'processing' | 'ready' | 'failed' | string;

/** Plain-words label for a status (doc 10 avoids raw codes). */
export function statusLabel(status: UploadStatus): string {
  switch (status) {
    case 'uploading':
      return 'Uploading';
    case 'queued':
      return 'Waiting to process';
    case 'processing':
    case 'transcoding':
      return 'Processing';
    case 'ready':
      return 'Ready';
    case 'failed':
      return 'Failed';
    default:
      return status;
  }
}

export const isFinal = (status: UploadStatus): boolean => status === 'ready' || status === 'failed';

export const POLL_MS = 2000;
export const POLL_MAX = 120;
