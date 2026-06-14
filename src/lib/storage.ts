/**
 * Storage adapter.
 *
 * In production set USE_S3=true and supply the S3-compatible env vars.
 * Supabase Storage exposes an S3-compatible API, so this same adapter works
 * with it directly:
 *   AWS_ENDPOINT_URL    = https://<project-ref>.supabase.co/storage/v1/s3
 *   AWS_REGION          = region shown in Supabase Storage S3 settings
 *   AWS_ACCESS_KEY_ID   / AWS_SECRET_ACCESS_KEY = generated in Storage > S3 Access Keys
 *   S3_AUDIO_BUCKET     / S3_EPHEMERAL_BUCKET   = bucket names created in Supabase Storage
 *
 * Without USE_S3, the adapter falls back to local filesystem under public/uploads/
 * (and .ephemeral/ for face images) — used for local dev only, since serverless
 * deployments have no persistent disk.
 */

import fs from 'fs/promises'
import path from 'path'

const USE_S3 = process.env.USE_S3 === 'true'
const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'

// ─── Local filesystem adapter ─────────────────────────────────────────────────

async function ensureDir(dir: string) {
  await fs.mkdir(dir, { recursive: true })
}

async function writeLocal(key: string, body: Buffer): Promise<string> {
  const dest = path.join(process.cwd(), 'public', 'uploads', key)
  await ensureDir(path.dirname(dest))
  await fs.writeFile(dest, body)
  return `${BASE_URL}/uploads/${key}`
}

// ─── S3 adapter (loaded lazily so missing AWS SDK doesn't break local dev) ───

async function writeS3(
  bucket: string,
  key: string,
  body: Buffer,
  contentType: string
): Promise<string> {
  const { S3Client, PutObjectCommand } = await import('@aws-sdk/client-s3')
  const { getSignedUrl } = await import('@aws-sdk/s3-request-presigner')
  const { GetObjectCommand } = await import('@aws-sdk/client-s3')

  const s3 = new S3Client({
    region: process.env.AWS_REGION ?? 'ap-south-1',
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
    ...(process.env.AWS_ENDPOINT_URL
      ? { endpoint: process.env.AWS_ENDPOINT_URL, forcePathStyle: true }
      : {}),
  })

  await s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType }))
  return getSignedUrl(s3, new GetObjectCommand({ Bucket: bucket, Key: key }), { expiresIn: 86400 })
}

// ─── Public API ───────────────────────────────────────────────────────────────

export async function uploadToAudioBucket(key: string, body: Buffer, contentType: string): Promise<string> {
  if (USE_S3) return writeS3(process.env.S3_AUDIO_BUCKET!, key, body, contentType)
  return writeLocal(key, body)
}

export async function uploadToEphemeralBucket(key: string, body: Buffer, _contentType: string): Promise<void> {
  if (USE_S3) {
    await writeS3(process.env.S3_EPHEMERAL_BUCKET!, key, body, _contentType)
    return
  }
  // Local: write to a temp dir that is not served publicly
  const dest = path.join(process.cwd(), '.ephemeral', key)
  await ensureDir(path.dirname(dest))
  await fs.writeFile(dest, body)
}
