import { Transaction } from './transaction.js';
/** Base units per TRI: 1 TRI = 1,000,000 (6 decimals). */
export declare const COIN = 1000000n;
/**
 * Derives the compressed (default) or uncompressed public key for a 32-byte private key.
 */
export declare function publicKey(privateKey: Uint8Array, compressed?: boolean): Uint8Array;
/**
 * Signs a 32-byte sighash and returns a canonical DER signature with the
 * SIGHASH type byte appended (the scriptSig signature format).
 */
export declare function signHash(hash: Uint8Array, privateKey: Uint8Array, hashType?: number): Uint8Array;
/**
 * Verifies a DER+hashType script signature against a sighash and public key.
 */
export declare function verifyHash(signature: Uint8Array, hash: Uint8Array, pubkey: Uint8Array): boolean;
/**
 * Signs input `inIndex` of a P2PKH spend and writes the scriptSig.
 *
 * @param tx - Transaction to sign in place.
 * @param inIndex - Input index.
 * @param privateKey - 32-byte private key of the address being spent.
 * @param prevOutScript - The P2PKH scriptPubKey being spent.
 * @param hashType - SIGHASH type (default SIGHASH_ALL).
 * @param compressed - Whether the key is compressed (default true).
 */
export declare function signP2PKH(tx: Transaction, inIndex: number, privateKey: Uint8Array, prevOutScript: Uint8Array, hashType?: number, compressed?: boolean): void;
/**
 * Verifies a P2PKH input's scriptSig against the pubkey hash in `prevOutScript`.
 */
export declare function verifyP2PKH(tx: Transaction, inIndex: number, prevOutScript: Uint8Array): boolean;
/**
 * Signs input `inIndex` of a P2SH multisig spend (P2SH-wrapped P2MS).
 *
 * @param tx - Transaction to sign in place.
 * @param inIndex - Input index.
 * @param privateKeys - Private keys to sign with; keys whose pubkey is not in the redeem script are ignored.
 * @param redeemScript - The multisig redeem script (the P2SH preimage).
 * @param hashType - SIGHASH type (default SIGHASH_ALL).
 */
export declare function signP2SHMultisig(tx: Transaction, inIndex: number, privateKeys: Uint8Array[], redeemScript: Uint8Array, hashType?: number): void;
/**
 * Verifies a P2SH multisig input's scriptSig: every signature must verify
 * against the redeem script's pubkeys in order and the redeem script must
 * hash to the P2SH scriptPubKey.
 */
export declare function verifyP2SHMultisig(tx: Transaction, inIndex: number, prevOutScript: Uint8Array): boolean;
