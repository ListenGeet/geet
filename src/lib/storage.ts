/**
 * The ONLY module that knows where audio lives. Switch with STORAGE_PROVIDER=supabase|b2.
 * To add a provider: implement `Storage` below and return it from `getStorage()`.
 */
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectsCommand,
  HeadBucketCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { db } from './supabase-admin';
import { storageProvider } from './env';

export type UploadTarget =
  | { provider: 'supabase'; bucket: string; path: string; token: string }
  | { provider: 'b2'; url: string; headers: Record<string, string> };

export interface Storage {
  name: 'supabase' | 'b2';
  signedUpload(key: string, contentType: string): Promise<UploadTarget>;
  put(key: string, body: Buffer, contentType: string): Promise<void>;
  get(key: string): Promise<Buffer>;
  remove(keys: string[]): Promise<void>;
  signedRead(key: string, expiresSec: number): Promise<string>;
  /** Cheap reachability check for the health endpoint. Throws when the bucket cannot be reached. */
  ping(): Promise<void>;
}

const bucket = () => process.env.STORAGE_BUCKET || 'audio';

const supabaseStorage: Storage = {
  name: 'supabase',
  async signedUpload(key) {
    const { data, error } = await db().storage.from(bucket()).createSignedUploadUrl(key);
    if (error || !data) throw new Error(`Storage: ${error?.message ?? 'could not sign upload'}`);
    return { provider: 'supabase', bucket: bucket(), path: key, token: data.token };
  },
  async put(key, body, contentType) {
    const { error } = await db().storage.from(bucket()).upload(key, body, { contentType, upsert: true });
    if (error) throw new Error(`Storage: ${error.message}`);
  },
  async get(key) {
    const { data, error } = await db().storage.from(bucket()).download(key);
    if (error || !data) throw new Error(`Storage: ${error?.message ?? 'file missing'}`);
    return Buffer.from(await data.arrayBuffer());
  },
  async remove(keys) {
    if (!keys.length) return;
    const { error } = await db().storage.from(bucket()).remove(keys);
    if (error) throw new Error(`Storage: ${error.message}`);
  },
  async signedRead(key, expiresSec) {
    const { data, error } = await db().storage.from(bucket()).createSignedUrl(key, expiresSec);
    if (error || !data) throw new Error(`Storage: ${error?.message ?? 'could not sign'}`);
    return data.signedUrl;
  },
  async ping() {
    const { error } = await db().storage.from(bucket()).list('', { limit: 1 });
    if (error) throw new Error(`Storage: ${error.message}`);
  },
};

let s3: S3Client | null = null;
const b2Client = () => {
  if (!s3) {
    const endpoint = process.env.B2_ENDPOINT!;
    const region = endpoint.split('.')[1] || 'us-east-005';
    s3 = new S3Client({
      endpoint: `https://${endpoint}`,
      region,
      forcePathStyle: true,
      credentials: { accessKeyId: process.env.B2_KEY_ID!, secretAccessKey: process.env.B2_APPLICATION_KEY! },
    });
  }
  return s3;
};
const b2Bucket = () => process.env.B2_BUCKET!; // must be the bucket NAME, not the bucket ID

const b2Storage: Storage = {
  name: 'b2',
  async signedUpload(key, contentType) {
    const url = await getSignedUrl(
      b2Client(),
      new PutObjectCommand({ Bucket: b2Bucket(), Key: key, ContentType: contentType }),
      { expiresIn: 900 },
    );
    return { provider: 'b2', url, headers: { 'Content-Type': contentType } };
  },
  async put(key, body, contentType) {
    await b2Client().send(
      new PutObjectCommand({ Bucket: b2Bucket(), Key: key, Body: body, ContentType: contentType }),
    );
  },
  async get(key) {
    const res = await b2Client().send(new GetObjectCommand({ Bucket: b2Bucket(), Key: key }));
    const bytes = await res.Body!.transformToByteArray();
    return Buffer.from(bytes);
  },
  async remove(keys) {
    if (!keys.length) return;
    await b2Client().send(
      new DeleteObjectsCommand({ Bucket: b2Bucket(), Delete: { Objects: keys.map((Key) => ({ Key })) } }),
    );
  },
  async signedRead(key, expiresSec) {
    return getSignedUrl(b2Client(), new GetObjectCommand({ Bucket: b2Bucket(), Key: key }), {
      expiresIn: expiresSec,
    });
  },
  async ping() {
    await b2Client().send(new HeadBucketCommand({ Bucket: b2Bucket() }));
  },
};

export const getStorage = (): Storage => (storageProvider() === 'b2' ? b2Storage : supabaseStorage);
