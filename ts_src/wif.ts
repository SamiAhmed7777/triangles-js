/**
 * Wallet Import Format for Triangles private keys.
 *
 * Layout: base58check(version || privkey || [0x01 if compressed]).
 * Mainnet version byte 0xc1 (193). Compressed keys are 33-byte payloads
 * (1 + 32 + 1) and encode to 52 characters.
 *
 * @packageDocumentation
 */
import { Network } from './networks.js';
import * as networks from './networks.js';
import bs58check from 'bs58check';
import * as tools from 'uint8array-tools';
import * as v from 'valibot';

export interface DecodedWIF {
  version: number;
  privateKey: Uint8Array;
  compressed: boolean;
}

/**
 * Encodes a 32-byte private key as a Triangles WIF string.
 *
 * @param privateKey - 32-byte private key.
 * @param network - Network (defaults to Triangles mainnet).
 * @param compressed - Whether the key is the compressed form (default true).
 */
export function encode(
  privateKey: Uint8Array,
  network: Network = networks.triangles,
  compressed: boolean = true,
): string {
  v.parse(v.pipe(v.instance(Uint8Array), v.length(32)), privateKey);

  const payload = new Uint8Array(compressed ? 34 : 33);
  tools.writeUInt8(payload, 0, network.wif);
  payload.set(privateKey, 1);
  if (compressed) tools.writeUInt8(payload, 33, 0x01);

  return bs58check.encode(payload);
}

/**
 * Decodes a Triangles WIF string.
 *
 * @param wif - Base58check WIF string.
 * @param network - Network (defaults to Triangles mainnet); the version byte must match.
 */
export function decode(
  wif: string,
  network: Network = networks.triangles,
): DecodedWIF {
  const payload = bs58check.decode(wif);
  const version = tools.readUInt8(payload, 0);

  if (version !== network.wif)
    throw new Error(
      'WIF version mismatch: expected ' + network.wif + ', got ' + version,
    );

  if (payload.length === 34 && payload[33] === 0x01) {
    return { version, privateKey: payload.slice(1, 33), compressed: true };
  }
  if (payload.length === 33) {
    return { version, privateKey: payload.slice(1, 33), compressed: false };
  }

  throw new Error('Invalid WIF payload length');
}
