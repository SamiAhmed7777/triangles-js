import * as networks from './networks.js';
import * as payments from './payments/index.js';
import * as bscript from './script.js';
import { Hash160bitSchema, UInt8Schema } from './types.js';
import bs58check from 'bs58check';
import * as tools from 'uint8array-tools';
import * as v from 'valibot';
/**
 * Decodes a base58check encoded Triangles address and returns the version and hash.
 *
 * @param address - The base58check encoded Triangles address to decode.
 * @returns An object containing the version and hash of the decoded address.
 * @throws {TypeError} If the address is too short or too long.
 */
export function fromBase58Check(address) {
  const payload = bs58check.decode(address);
  if (payload.length < 21) throw new TypeError(address + ' is too short');
  if (payload.length > 21) throw new TypeError(address + ' is too long');
  const version = tools.readUInt8(payload, 0);
  const hash = payload.slice(1);
  return { version, hash };
}
/**
 * Converts a hash to a Base58Check-encoded string.
 *
 * @param hash - The hash to be encoded.
 * @param version - The version byte to be prepended to the encoded string.
 * @returns The Base58Check-encoded string.
 */
export function toBase58Check(hash, version) {
  v.parse(v.tuple([Hash160bitSchema, UInt8Schema]), [hash, version]);
  const payload = new Uint8Array(21);
  tools.writeUInt8(payload, 0, version);
  payload.set(hash, 1);
  return bs58check.encode(payload);
}
/**
 * Converts an output script to a Triangles address.
 *
 * @param output - The output script as a Buffer.
 * @param network - The Triangles network (optional, defaults to mainnet).
 * @returns The address corresponding to the output script.
 * @throws If the output script has no matching address.
 */
export function fromOutputScript(output, network) {
  network = network || networks.triangles;
  try {
    return payments.p2pkh({ output, network }).address;
  } catch (e) {}
  try {
    return payments.p2sh({ output, network }).address;
  } catch (e) {}
  throw new Error(bscript.toASM(output) + ' has no matching Address');
}
/**
 * Converts a Triangles address to its corresponding output script.
 *
 * @param address - The Triangles address to convert.
 * @param network - The Triangles network to use. Defaults to mainnet.
 * @returns The corresponding output script as a Buffer.
 * @throws If the address has an invalid prefix or no matching script.
 */
export function toOutputScript(address, network) {
  network = network || networks.triangles;
  let decodeBase58;
  try {
    decodeBase58 = fromBase58Check(address);
  } catch (e) {}
  if (decodeBase58) {
    if (decodeBase58.version === network.pubKeyHash)
      return payments.p2pkh({ hash: decodeBase58.hash }).output;
    if (decodeBase58.version === network.scriptHash)
      return payments.p2sh({ hash: decodeBase58.hash }).output;
  }
  throw new Error(address + ' has no matching Script');
}
