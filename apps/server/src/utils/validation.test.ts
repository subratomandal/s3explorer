import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isValidBucketName } from './validation.js';
import { validateBucketName } from '../../../client/src/utils/validation.js';

describe('server isValidBucketName', () => {
  it('allows underscores and legacy uppercase in path-style mode (default)', () => {
    assert.equal(isValidBucketName('my_bucket'), true);
    assert.equal(isValidBucketName('my_bucket.2026-prod'), true);
    assert.equal(isValidBucketName('My_Legacy_Bucket'), true);
    assert.equal(isValidBucketName('my_bucket', { pathStyle: true }), true);
  });

  it('rejects underscores and uppercase in virtual-host (DNS) mode', () => {
    assert.equal(isValidBucketName('my_bucket', { pathStyle: false }), false);
    assert.equal(isValidBucketName('MyBucket', { pathStyle: false }), false);
    assert.equal(isValidBucketName('my-bucket.prod', { pathStyle: false }), true);
  });

  it('always blocks path traversal, delimiters, and invalid lengths', () => {
    for (const bad of ['ab', 'a'.repeat(64), '_bucket', 'bucket_', 'my..bucket', '../secret', 'a/b', 'a\\b', 'my bucket', 'a?b']) {
      assert.equal(isValidBucketName(bad, { pathStyle: true }), false, `expected pathStyle=true to reject ${bad}`);
      assert.equal(isValidBucketName(bad, { pathStyle: false }), false, `expected pathStyle=false to reject ${bad}`);
    }
  });
});

describe('client validateBucketName', () => {
  it('allows underscores only when pathStyle is true', () => {
    assert.equal(validateBucketName('my_bucket', { pathStyle: true }).valid, true);
    const dnsRes = validateBucketName('my_bucket', { pathStyle: false });
    assert.equal(dnsRes.valid, false);
    assert.match(dnsRes.error || '', /Path-style URLs/);
  });

  it('blocks consecutive periods and IP-formatted names in both modes', () => {
    assert.equal(validateBucketName('my..bucket', { pathStyle: true }).valid, false);
    assert.equal(validateBucketName('192.168.1.1', { pathStyle: true }).valid, false);
    assert.equal(validateBucketName('my--bucket', { pathStyle: false }).valid, true);
  });
});
