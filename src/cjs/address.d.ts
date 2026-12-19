/**
 * Triangles address decode and encode tools.
 *
 * Triangles has no segwit and no bech32: every address is base58check with a
 * 21-byte payload (version byte + 20-byte hash160). Mainnet version bytes:
 * P2PKH 0x41, P2SH 0x1c. A mainnet P2PKH address is always 34 characters.
 *
 * @packageDocumentation
 */
import { Network } from './networks.js';
/** base58check decode result */
export interface Base58CheckResult {
    /** address hash */
    hash: Uint8Array;
    /** address version: 0x41 for P2PKH, 0x1c for P2SH */
    version: number;
}
/**
 * Decodes a base58check encoded Triangles address and returns the version and hash.
 *
 * @param address - The base58check encoded Triangles address to decode.
 * @returns An object containing the version and hash of the decoded address.
 * @throws {TypeError} If the address is too short or too long.
 */
export declare function fromBase58Check(address: string): Base58CheckResult;
/**
 * Converts a hash to a Base58Check-encoded string.
 *
 * @param hash - The hash to be encoded.
 * @param version - The version byte to be prepended to the encoded string.
 * @returns The Base58Check-encoded string.
 */
export declare function toBase58Check(hash: Uint8Array, version: number): string;
/**
 * Converts an output script to a Triangles address.
 *
 * @param output - The output script as a Buffer.
 * @param network - The Triangles network (optional, defaults to mainnet).
 * @returns The address corresponding to the output script.
 * @throws If the output script has no matching address.
 */
export declare function fromOutputScript(output: Uint8Array, network?: Network): string;
/**
 * Converts a Triangles address to its corresponding output script.
 *
 * @param address - The Triangles address to convert.
 * @param network - The Triangles network to use. Defaults to mainnet.
 * @returns The corresponding output script as a Buffer.
 * @throws If the address has an invalid prefix or no matching script.
 */
export declare function toOutputScript(address: string, network?: Network): Uint8Array;
