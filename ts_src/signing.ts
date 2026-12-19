/**
 * Signing and verification helpers for Triangles transactions.
 *
 * Triangles has no segwit: inputs are P2PKH or P2SH multisig signed with the
 * original ECDSA + SIGHASH algorithm over the nTime-carrying transaction
 * serialization. These helpers use `@noble/curves` (pure JS, no WASM) so the
 * library can sign and verify in a browser or Node without a native module.
 *
 * @packageDocumentation
 */
import { secp256k1 } from '@noble/curves/secp256k1';
import * as payments from './payments/index.js';
import * as bscript from './script.js';
import { Transaction } from './transaction.js';
import * as tools from 'uint8array-tools';
import * as v from 'valibot';

/** Base units per TRI: 1 TRI = 1,000,000 (6 decimals). */
export const COIN = 1000000n;

const OP_1 = 0x51;

/**
 * Derives the compressed (default) or uncompressed public key for a 32-byte private key.
 */
export function publicKey(
  privateKey: Uint8Array,
  compressed: boolean = true,
): Uint8Array {
  v.parse(v.pipe(v.instance(Uint8Array), v.length(32)), privateKey);
  return secp256k1.getPublicKey(privateKey, compressed);
}

/**
 * Signs a 32-byte sighash and returns a canonical DER signature with the
 * SIGHASH type byte appended (the scriptSig signature format).
 */
export function signHash(
  hash: Uint8Array,
  privateKey: Uint8Array,
  hashType: number = Transaction.SIGHASH_ALL,
): Uint8Array {
  v.parse(
    v.tuple([
      v.pipe(v.instance(Uint8Array), v.length(32)),
      v.pipe(v.instance(Uint8Array), v.length(32)),
      v.number(),
    ]),
    [hash, privateKey, hashType],
  );
  const der = secp256k1.sign(hash, privateKey, { lowS: true }).toDERRawBytes();
  return tools.concat([der, Uint8Array.of(hashType)]);
}

/**
 * Verifies a DER+hashType script signature against a sighash and public key.
 */
export function verifyHash(
  signature: Uint8Array,
  hash: Uint8Array,
  pubkey: Uint8Array,
): boolean {
  if (!bscript.isCanonicalScriptSignature(signature)) return false;
  try {
    const der = signature.slice(0, -1);
    return secp256k1.verify(
      secp256k1.Signature.fromDER(der) as any,
      hash,
      pubkey,
    );
  } catch (e) {
    return false;
  }
}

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
export function signP2PKH(
  tx: Transaction,
  inIndex: number,
  privateKey: Uint8Array,
  prevOutScript: Uint8Array,
  hashType: number = Transaction.SIGHASH_ALL,
  compressed: boolean = true,
): void {
  const pubkey = publicKey(privateKey, compressed);
  const hash = tx.hashForSignature(inIndex, prevOutScript, hashType);
  const signature = signHash(hash, privateKey, hashType);
  const signed = payments.p2pkh({ pubkey, signature });
  tx.setInputScript(inIndex, signed.input!);
}

/**
 * Verifies a P2PKH input's scriptSig against the pubkey hash in `prevOutScript`.
 */
export function verifyP2PKH(
  tx: Transaction,
  inIndex: number,
  prevOutScript: Uint8Array,
): boolean {
  let chunks: any;
  try {
    chunks = bscript.decompile(tx.ins[inIndex].script);
  } catch (e) {
    return false;
  }
  if (!chunks || chunks.length !== 2) return false;
  const [signature, pubkey] = chunks as [Uint8Array, Uint8Array];
  if (!(signature instanceof Uint8Array) || !(pubkey instanceof Uint8Array))
    return false;

  const expected = payments.p2pkh({ pubkey });
  if (!expected.output) return false;
  if (tools.compare(expected.output, prevOutScript) !== 0) return false;

  const hashType = signature[signature.length - 1];
  if (!bscript.isDefinedHashType(hashType)) return false;
  const hash = tx.hashForSignature(inIndex, prevOutScript, hashType);
  return verifyHash(signature, hash, pubkey);
}

function parseRedeemScript(redeemScript: Uint8Array): {
  m: number;
  n: number;
  pubkeys: Uint8Array[];
} {
  const chunks = bscript.decompile(redeemScript);
  if (!chunks || chunks.length < 3)
    throw new Error('Invalid multisig redeem script');
  const last = chunks[chunks.length - 1];
  if (last !== bscript.OPS.OP_CHECKMULTISIG)
    throw new Error('Redeem script is not multisig');

  const m = (chunks[0] as number) - OP_1 + 1;
  const n = (chunks[chunks.length - 2] as number) - OP_1 + 1;
  const pubkeys = chunks.slice(1, chunks.length - 2) as Uint8Array[];
  if (
    !Number.isInteger(m) ||
    !Number.isInteger(n) ||
    pubkeys.length !== n ||
    m < 1 ||
    m > n
  )
    throw new Error('Invalid multisig redeem script');
  return { m, n, pubkeys };
}

/**
 * Signs input `inIndex` of a P2SH multisig spend (P2SH-wrapped P2MS).
 *
 * @param tx - Transaction to sign in place.
 * @param inIndex - Input index.
 * @param privateKeys - Private keys to sign with; keys whose pubkey is not in the redeem script are ignored.
 * @param redeemScript - The multisig redeem script (the P2SH preimage).
 * @param hashType - SIGHASH type (default SIGHASH_ALL).
 */
export function signP2SHMultisig(
  tx: Transaction,
  inIndex: number,
  privateKeys: Uint8Array[],
  redeemScript: Uint8Array,
  hashType: number = Transaction.SIGHASH_ALL,
): void {
  const { m, n, pubkeys } = parseRedeemScript(redeemScript);
  const hash = tx.hashForSignature(inIndex, redeemScript, hashType);

  const byPubkey = new Map<string, Uint8Array>();
  for (const privateKey of privateKeys) {
    const compressed = publicKey(privateKey, true);
    byPubkey.set(tools.toHex(compressed), privateKey);
    const uncompressed = publicKey(privateKey, false);
    byPubkey.set(tools.toHex(uncompressed), privateKey);
  }

  const signatures: Uint8Array[] = [];
  for (const pubkey of pubkeys) {
    const privateKey = byPubkey.get(tools.toHex(pubkey));
    if (!privateKey) continue;
    signatures.push(signHash(hash, privateKey, hashType));
    if (signatures.length === m) break;
  }
  if (signatures.length < m)
    throw new Error(`Need ${m} signatures, got ${signatures.length}`);

  const redeemSig = payments.p2ms({ m, n, pubkeys, signatures });
  const input = payments.p2sh({
    redeem: { output: redeemScript, input: redeemSig.input },
  });
  tx.setInputScript(inIndex, input.input!);
}

/**
 * Verifies a P2SH multisig input's scriptSig: every signature must verify
 * against the redeem script's pubkeys in order and the redeem script must
 * hash to the P2SH scriptPubKey.
 */
export function verifyP2SHMultisig(
  tx: Transaction,
  inIndex: number,
  prevOutScript: Uint8Array,
): boolean {
  let chunks: any;
  try {
    chunks = bscript.decompile(tx.ins[inIndex].script);
  } catch (e) {
    return false;
  }
  if (!chunks || chunks.length < 2) return false;
  if (chunks[0] !== bscript.OPS.OP_0) return false;

  const redeemScript = chunks[chunks.length - 1];
  if (!(redeemScript instanceof Uint8Array)) return false;

  const p2sh = payments.p2sh({ redeem: { output: redeemScript } });
  if (!p2sh.output || tools.compare(p2sh.output, prevOutScript) !== 0)
    return false;

  const signatures = chunks.slice(1, chunks.length - 1) as Uint8Array[];
  const { m, pubkeys } = parseRedeemScript(redeemScript);
  if (signatures.length !== m) return false;

  const hashType = signatures[0][signatures[0].length - 1];
  if (!bscript.isDefinedHashType(hashType)) return false;
  for (const signature of signatures) {
    if (signature[signature.length - 1] !== hashType) return false;
  }
  const hash = tx.hashForSignature(inIndex, redeemScript, hashType);

  let sigIndex = 0;
  for (const pubkey of pubkeys) {
    if (sigIndex >= signatures.length) break;
    if (verifyHash(signatures[sigIndex], hash, pubkey)) sigIndex++;
  }
  return sigIndex === signatures.length;
}
