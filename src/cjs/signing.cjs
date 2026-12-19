'use strict';
var __createBinding =
  (this && this.__createBinding) ||
  (Object.create
    ? function (o, m, k, k2) {
        if (k2 === undefined) k2 = k;
        var desc = Object.getOwnPropertyDescriptor(m, k);
        if (
          !desc ||
          ('get' in desc ? !m.__esModule : desc.writable || desc.configurable)
        ) {
          desc = {
            enumerable: true,
            get: function () {
              return m[k];
            },
          };
        }
        Object.defineProperty(o, k2, desc);
      }
    : function (o, m, k, k2) {
        if (k2 === undefined) k2 = k;
        o[k2] = m[k];
      });
var __setModuleDefault =
  (this && this.__setModuleDefault) ||
  (Object.create
    ? function (o, v) {
        Object.defineProperty(o, 'default', { enumerable: true, value: v });
      }
    : function (o, v) {
        o['default'] = v;
      });
var __importStar =
  (this && this.__importStar) ||
  function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null)
      for (var k in mod)
        if (k !== 'default' && Object.prototype.hasOwnProperty.call(mod, k))
          __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
  };
Object.defineProperty(exports, '__esModule', { value: true });
exports.COIN = void 0;
exports.publicKey = publicKey;
exports.signHash = signHash;
exports.verifyHash = verifyHash;
exports.signP2PKH = signP2PKH;
exports.verifyP2PKH = verifyP2PKH;
exports.signP2SHMultisig = signP2SHMultisig;
exports.verifyP2SHMultisig = verifyP2SHMultisig;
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
const secp256k1_1 = require('@noble/curves/secp256k1');
const payments = __importStar(require('./payments/index.cjs'));
const bscript = __importStar(require('./script.cjs'));
const transaction_js_1 = require('./transaction.cjs');
const tools = __importStar(require('uint8array-tools'));
const v = __importStar(require('valibot'));
/** Base units per TRI: 1 TRI = 1,000,000 (6 decimals). */
exports.COIN = 1000000n;
const OP_1 = 0x51;
/**
 * Derives the compressed (default) or uncompressed public key for a 32-byte private key.
 */
function publicKey(privateKey, compressed = true) {
  v.parse(v.pipe(v.instance(Uint8Array), v.length(32)), privateKey);
  return secp256k1_1.secp256k1.getPublicKey(privateKey, compressed);
}
/**
 * Signs a 32-byte sighash and returns a canonical DER signature with the
 * SIGHASH type byte appended (the scriptSig signature format).
 */
function signHash(
  hash,
  privateKey,
  hashType = transaction_js_1.Transaction.SIGHASH_ALL,
) {
  v.parse(
    v.tuple([
      v.pipe(v.instance(Uint8Array), v.length(32)),
      v.pipe(v.instance(Uint8Array), v.length(32)),
      v.number(),
    ]),
    [hash, privateKey, hashType],
  );
  const der = secp256k1_1.secp256k1
    .sign(hash, privateKey, { lowS: true })
    .toDERRawBytes();
  return tools.concat([der, Uint8Array.of(hashType)]);
}
/**
 * Verifies a DER+hashType script signature against a sighash and public key.
 */
function verifyHash(signature, hash, pubkey) {
  if (!bscript.isCanonicalScriptSignature(signature)) return false;
  try {
    const der = signature.slice(0, -1);
    return secp256k1_1.secp256k1.verify(
      secp256k1_1.secp256k1.Signature.fromDER(der),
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
function signP2PKH(
  tx,
  inIndex,
  privateKey,
  prevOutScript,
  hashType = transaction_js_1.Transaction.SIGHASH_ALL,
  compressed = true,
) {
  const pubkey = publicKey(privateKey, compressed);
  const hash = tx.hashForSignature(inIndex, prevOutScript, hashType);
  const signature = signHash(hash, privateKey, hashType);
  const signed = payments.p2pkh({ pubkey, signature });
  tx.setInputScript(inIndex, signed.input);
}
/**
 * Verifies a P2PKH input's scriptSig against the pubkey hash in `prevOutScript`.
 */
function verifyP2PKH(tx, inIndex, prevOutScript) {
  let chunks;
  try {
    chunks = bscript.decompile(tx.ins[inIndex].script);
  } catch (e) {
    return false;
  }
  if (!chunks || chunks.length !== 2) return false;
  const [signature, pubkey] = chunks;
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
function parseRedeemScript(redeemScript) {
  const chunks = bscript.decompile(redeemScript);
  if (!chunks || chunks.length < 3)
    throw new Error('Invalid multisig redeem script');
  const last = chunks[chunks.length - 1];
  if (last !== bscript.OPS.OP_CHECKMULTISIG)
    throw new Error('Redeem script is not multisig');
  const m = chunks[0] - OP_1 + 1;
  const n = chunks[chunks.length - 2] - OP_1 + 1;
  const pubkeys = chunks.slice(1, chunks.length - 2);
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
function signP2SHMultisig(
  tx,
  inIndex,
  privateKeys,
  redeemScript,
  hashType = transaction_js_1.Transaction.SIGHASH_ALL,
) {
  const { m, n, pubkeys } = parseRedeemScript(redeemScript);
  const hash = tx.hashForSignature(inIndex, redeemScript, hashType);
  const byPubkey = new Map();
  for (const privateKey of privateKeys) {
    const compressed = publicKey(privateKey, true);
    byPubkey.set(tools.toHex(compressed), privateKey);
    const uncompressed = publicKey(privateKey, false);
    byPubkey.set(tools.toHex(uncompressed), privateKey);
  }
  const signatures = [];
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
  tx.setInputScript(inIndex, input.input);
}
/**
 * Verifies a P2SH multisig input's scriptSig: every signature must verify
 * against the redeem script's pubkeys in order and the redeem script must
 * hash to the P2SH scriptPubKey.
 */
function verifyP2SHMultisig(tx, inIndex, prevOutScript) {
  let chunks;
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
  const signatures = chunks.slice(1, chunks.length - 1);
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
