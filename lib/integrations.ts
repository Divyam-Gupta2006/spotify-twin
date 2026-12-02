// ---- PLACEHOLDERS for third-party APIs. Wire these up when needed. ----
export async function rateLimit(_ip: string): Promise<boolean> {
  // TODO: Upstash Redis (UPSTASH_REDIS_URL / UPSTASH_REDIS_TOKEN). true = allowed
  return true;
}
export async function uploadShareCard(_png: Buffer, _name: string): Promise<string | null> {
  // TODO: S3 / Cloudflare R2 (S3_BUCKET, S3_ACCESS_KEY, S3_SECRET_KEY) -> public URL
  return null;
}
export function track(_event: string, _props?: Record<string, unknown>) {
  // TODO: PostHog (POSTHOG_KEY)
}
export async function moderateName(_name: string): Promise<boolean> {
  // TODO: moderation API for display names. true = ok
  return true;
}
