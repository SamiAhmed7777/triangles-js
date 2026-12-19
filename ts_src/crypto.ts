/**
 * A module for hashing functions.
 * include ripemd160, sha1, sha256, hash160, hash256
 *
 * @packageDocumentation
 */
import { ripemd160 } from '@noble/hashes/ripemd160';
import { sha256 } from '@noble/hashes/sha256';

export { ripemd160, sha256 };
export { sha1 } from '@noble/hashes/sha1';

/**
 * Computes the HASH160 (RIPEMD-160 after SHA-256) of the given buffer.
 *
 * @param buffer - The input data to be hashed.
 * @returns The HASH160 of the input buffer.
 */
export function hash160(buffer: Uint8Array): Uint8Array {
  return ripemd160(sha256(buffer));
}

/**
 * Computes the double SHA-256 hash of the given buffer.
 *
 * @param buffer - The input data to be hashed.
 * @returns The double SHA-256 hash of the input buffer.
 */
export function hash256(buffer: Uint8Array): Uint8Array {
  return sha256(sha256(buffer));
}
