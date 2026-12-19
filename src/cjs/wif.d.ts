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
export declare function encode(privateKey: Uint8Array, network?: Network, compressed?: boolean): string;
/**
 * Decodes a Triangles WIF string.
 *
 * @param wif - Base58check WIF string.
 * @param network - Network (defaults to Triangles mainnet); the version byte must match.
 */
export declare function decode(wif: string, network?: Network): DecodedWIF;
