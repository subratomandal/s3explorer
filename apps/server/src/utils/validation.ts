// Path-style URLs place the bucket in the URI path rather than a DNS subdomain,
// so underscores and legacy uppercase characters are valid and safe as long as
// path traversal / URI delimiters are blocked.
const PATH_STYLE_BUCKET_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{1,61}[A-Za-z0-9]$/;
const DNS_BUCKET_RE = /^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/;

export function isValidBucketName(name: string, options?: { pathStyle?: boolean }): boolean {
  if (name.includes('..')) return false;
  if (options?.pathStyle === false) return DNS_BUCKET_RE.test(name);
  return PATH_STYLE_BUCKET_RE.test(name);
}

// Regions aren't checked against a fixed list: SigV4 only embeds the value in the
// credential scope, and providers like Garage or Ceph use their own names ("garage").
export function isValidRegion(region: string): boolean {
  return /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(region);
}

export function isBucketAllowed(activeBucket: string | null, requested: string): boolean {
  if (!activeBucket) return true;
  return activeBucket === requested;
}
