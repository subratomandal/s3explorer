import crypto from 'crypto';
import type { S3Client } from '@aws-sdk/client-s3';

// @aws-sdk/client-s3 v3.729+ replaced Content-MD5 with x-amz-checksum-crc32 on
// DeleteObjects, which older S3-compatible servers (MinIO, Ceph RGW, SeaweedFS,
// GCS interop) reject with "Missing required header for this request: Content-MD5".
// Computing Content-MD5 in the build step ensures it is also covered by SigV4 signing.
export function attachDeleteObjectsMd5Middleware(client: S3Client): S3Client {
  client.middlewareStack.add(
    (next, context) => async (args) => {
      if (context.commandName !== 'DeleteObjectsCommand') return next(args);
      const request = args.request as { headers?: Record<string, string>; body?: unknown };
      if (!request?.headers) return next(args);

      const hasContentMd5 = Object.keys(request.headers).some(k => k.toLowerCase() === 'content-md5');
      if (hasContentMd5) return next(args);

      const { body } = request;
      if (typeof body !== 'string' && !Buffer.isBuffer(body) && !(body instanceof Uint8Array)) {
        return next(args);
      }

      const payload = typeof body === 'string' ? Buffer.from(body, 'utf8') : body;
      request.headers['content-md5'] = crypto.createHash('md5').update(payload).digest('base64');
      return next(args);
    },
    {
      step: 'build',
      name: 'deleteObjectsContentMd5Middleware',
      priority: 'low',
    }
  );
  return client;
}
