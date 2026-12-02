import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

// Pharmacist photos in S3. The order requires them on the public page, so the bucket allows public reads of
// "pharmacists/*" only; uploads and deletes go through the server with the Amplify S3 integration's credentials
// (short-lived, scoped to the bucket; no keys stored anywhere).
//
// Configuration (set by the Amplify Gen 3 S3 integration): BUCKET_NAME, BUCKET_REGION.
// S3_ENDPOINT is for local testing against an S3-compatible server only.

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

type ImageType = { ext: "jpg" | "png" | "webp"; contentType: string };

/** The image type from the file's first bytes (never trust the browser's file name or type). */
export function detectImageType(bytes: Uint8Array): ImageType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { ext: "jpg", contentType: "image/jpeg" };
  if (bytes.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => bytes[i] === b)) return { ext: "png", contentType: "image/png" };
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") {
    return { ext: "webp", contentType: "image/webp" };
  }
  return null;
}

type Config = { bucket: string; region: string; endpoint?: string };

export function storageConfig(env: Record<string, string | undefined> = process.env): Config | null {
  const bucket = env.BUCKET_NAME?.trim();
  const region = (env.BUCKET_REGION ?? env.AWS_REGION)?.trim();
  if (!bucket || !region) return null;
  const endpoint = env.S3_ENDPOINT?.trim().replace(/\/$/, "") || undefined;
  return { bucket, region, endpoint };
}

export function photoUploadsEnabled(): boolean {
  return storageConfig() !== null;
}

/** Public web address of an object. */
export function publicUrl(cfg: Config, key: string): string {
  return cfg.endpoint ? `${cfg.endpoint}/${cfg.bucket}/${key}` : `https://${cfg.bucket}.s3.${cfg.region}.amazonaws.com/${key}`;
}

/** The object key behind one of our own photo URLs, or null for anything else (an external link, another bucket). */
export function keyFromUrl(cfg: Config, url: string): string | null {
  const prefix = publicUrl(cfg, "");
  if (!url.startsWith(prefix)) return null;
  const key = decodeURIComponent(url.slice(prefix.length));
  return /^pharmacists\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(key) ? key : null;
}

let client: { cfg: Config; s3: S3Client } | undefined;
function s3(cfg: Config): S3Client {
  if (!client || client.cfg.bucket !== cfg.bucket || client.cfg.region !== cfg.region || client.cfg.endpoint !== cfg.endpoint) {
    client = { cfg, s3: new S3Client({ region: cfg.region, ...(cfg.endpoint ? { endpoint: cfg.endpoint, forcePathStyle: true } : {}) }) };
  }
  return client.s3;
}

export type PhotoResult = { url: string } | { error: string };

/** Check and store a pharmacist photo. Returns its public URL, or a message for the form. */
export async function savePharmacistPhoto(pharmacyId: string, file: File): Promise<PhotoResult> {
  const cfg = storageConfig();
  if (!cfg) return { error: "Photo upload isn't set up yet. Ask your GoPharmacy administrator." };
  if (file.size > MAX_PHOTO_BYTES) return { error: "The photo is larger than 5 MB. Choose a smaller one." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectImageType(bytes);
  if (!type) return { error: "Choose a photo in JPG, PNG or WebP format." };

  const key = `pharmacists/${pharmacyId}/${crypto.randomUUID()}.${type.ext}`;
  await s3(cfg).send(
    new PutObjectCommand({
      Bucket: cfg.bucket,
      Key: key,
      Body: bytes,
      ContentType: type.contentType,
      // Each upload gets a new key, so browsers and CDNs may cache it for good.
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
  return { url: publicUrl(cfg, key) };
}

/** Delete a photo we stored (replaced or removed). Best effort: a leftover file is harmless, a failed save isn't. */
export async function deleteStoredPhoto(url: string | null | undefined): Promise<void> {
  const cfg = storageConfig();
  if (!cfg || !url) return;
  const key = keyFromUrl(cfg, url);
  if (!key) return;
  try {
    await s3(cfg).send(new DeleteObjectCommand({ Bucket: cfg.bucket, Key: key }));
  } catch (err) {
    console.error("[storage] couldn't delete old photo:", (err as Error).message);
  }
}
