'use strict';
Object.defineProperty(exports, '__esModule', { value: true });
exports.sha1 = exports.sha256 = exports.ripemd160 = void 0;
exports.hash160 = hash160;
exports.hash256 = hash256;
/**
 * A module for hashing functions.
 * include ripemd160, sha1, sha256, hash160, hash256
 *
 * @packageDocumentation
 */
const ripemd160_1 = require('@noble/hashes/ripemd160');
Object.defineProperty(exports, 'ripemd160', {
  enumerable: true,
  get: function () {
    return ripemd160_1.ripemd160;
  },
});
const sha256_1 = require('@noble/hashes/sha256');
Object.defineProperty(exports, 'sha256', {
  enumerable: true,
  get: function () {
    return sha256_1.sha256;
  },
});
var sha1_1 = require('@noble/hashes/sha1');
Object.defineProperty(exports, 'sha1', {
  enumerable: true,
  get: function () {
    return sha1_1.sha1;
  },
});
/**
 * Computes the HASH160 (RIPEMD-160 after SHA-256) of the given buffer.
 *
 * @param buffer - The input data to be hashed.
 * @returns The HASH160 of the input buffer.
 */
function hash160(buffer) {
  return (0, ripemd160_1.ripemd160)((0, sha256_1.sha256)(buffer));
}
/**
 * Computes the double SHA-256 hash of the given buffer.
 *
 * @param buffer - The input data to be hashed.
 * @returns The double SHA-256 hash of the input buffer.
 */
function hash256(buffer) {
  return (0, sha256_1.sha256)((0, sha256_1.sha256)(buffer));
}
