import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'crypto';
import { Readable } from 'stream';
import { S3Client, DeleteObjectsCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { attachDeleteObjectsMd5Middleware } from './s3Middleware.js';

interface CapturedRequest {
  headers: Record<string, string>;
  body?: unknown;
}

function createTestClient(onRequest: (req: CapturedRequest) => void): S3Client {
  const client = new S3Client({
    endpoint: 'https://s3.example.com',
    region: 'us-east-1',
    credentials: { accessKeyId: 'test', secretAccessKey: 'test' },
    forcePathStyle: true,
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
    requestHandler: {
      handle: async (request: CapturedRequest) => {
        onRequest(request);
        return {
          response: {
            statusCode: 200,
            headers: {},
            body: Readable.from(['<DeleteResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/"></DeleteResult>']),
          },
        };
      },
    } as never,
  });
  return attachDeleteObjectsMd5Middleware(client);
}

describe('attachDeleteObjectsMd5Middleware', () => {
  it('adds Content-MD5 and includes it in SigV4 signed headers for DeleteObjectsCommand', async () => {
    let captured: CapturedRequest | undefined;
    const client = createTestClient(req => { captured = req; });

    await client.send(new DeleteObjectsCommand({
      Bucket: 'my_bucket',
      Delete: { Objects: [{ Key: 'folder/file.txt' }], Quiet: true },
    }));

    assert.ok(captured, 'expected request to be captured');
    assert.equal(typeof captured.body, 'string');
    const expectedMd5 = crypto.createHash('md5').update(captured.body as string, 'utf8').digest('base64');
    assert.equal(captured.headers['content-md5'], expectedMd5);
    assert.match(captured.headers['authorization'] || '', /SignedHeaders=[^,]*content-md5/);
  });

  it('does not add Content-MD5 for DeleteObjectCommand', async () => {
    let captured: CapturedRequest | undefined;
    const client = createTestClient(req => { captured = req; });

    await client.send(new DeleteObjectCommand({
      Bucket: 'my_bucket',
      Key: 'folder/file.txt',
    }));

    assert.ok(captured, 'expected request to be captured');
    assert.equal(captured.headers['content-md5'], undefined);
  });
});
