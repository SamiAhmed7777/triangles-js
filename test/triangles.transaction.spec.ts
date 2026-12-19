import * as assert from 'assert';
import { describe, it } from 'mocha';
import {
  COIN,
  Transaction,
  address,
  payments,
  script as bscript,
  signing,
} from 'triangles-js';
import { secp256k1 } from '@noble/curves/secp256k1';
import * as tools from 'uint8array-tools';
import nodeDecoded from './fixtures/decoderawtransaction.json';

const PRIV1 = tools.fromHex('11'.repeat(32));
const PRIV2 = tools.fromHex('22'.repeat(32));
const PUB1 = secp256k1.getPublicKey(PRIV1, true);
const PUB2 = secp256k1.getPublicKey(PRIV2, true);
const PREV_TXID = tools.fromHex('ab'.repeat(32));

describe('Triangles transactions', () => {
  it('exports the 6-decimal base unit', () => {
    assert.strictEqual(COIN, 1000000n);
  });

  it('serializes nTime between version and inputs and includes it in the txid', () => {
    const tx = new Transaction();
    tx.version = 1;
    tx.time = 1797677114;
    tx.addInput(PREV_TXID, 0);
    tx.addOutput(payments.p2pkh({ pubkey: PUB1 }).output!, 1000000n);

    const raw = tx.toHex();
    assert.strictEqual(raw.slice(0, 8), '01000000');
    assert.strictEqual(raw.slice(8, 16), '3a60266b');
    assert.strictEqual(tx.byteLength(), raw.length / 2);
    assert.strictEqual(Transaction.fromHex(raw).time, 1797677114);
    assert.strictEqual(Transaction.fromHex(raw).getId(), tx.getId());

    const sameWithoutTime = tx.clone();
    sameWithoutTime.time = 0;
    assert.notStrictEqual(sameWithoutTime.getId(), tx.getId());

    const cloned = tx.clone();
    assert.strictEqual(cloned.time, tx.time);
    assert.strictEqual(cloned.getId(), tx.getId());
  });

  it('rejects trailing bytes', () => {
    const tx = new Transaction();
    tx.addInput(PREV_TXID, 0);
    tx.addOutput(payments.p2pkh({ pubkey: PUB1 }).output!, 1n);
    const withJunk = tools.concat([tx.toBuffer(), Uint8Array.of(0)]);

    assert.throws(() => Transaction.fromBuffer(withJunk));
  });

  it('signs a P2PKH spend the Triangles node decodes to the same txid', () => {
    const prevOut = payments.p2pkh({ pubkey: PUB1 });
    const tx = new Transaction();
    tx.version = 1;
    tx.time = 1797677114;
    tx.addInput(PREV_TXID, 0);
    tx.addOutput(prevOut.output!, 1000000n);

    signing.signP2PKH(tx, 0, PRIV1, prevOut.output!);
    assert.strictEqual(signing.verifyP2PKH(tx, 0, prevOut.output!), true);

    // The node's own decoderawtransaction response for this exact hex is pinned in
    // test/fixtures/decoderawtransaction.json (captured from a live Triangles node).
    assert.strictEqual(nodeDecoded.raw, tx.toHex());
    assert.strictEqual(nodeDecoded.decoded.txid, tx.getId());
    assert.strictEqual(nodeDecoded.decoded.time, tx.time);
    assert.strictEqual(nodeDecoded.decoded.version, tx.version);
    assert.strictEqual(nodeDecoded.decoded.locktime, tx.locktime);
    assert.strictEqual(nodeDecoded.decoded.size, tx.byteLength());
    assert.strictEqual(
      nodeDecoded.decoded.vout[0].scriptPubKey.addresses[0],
      address.fromOutputScript(tx.outs[0].script),
    );

    const decoded = Transaction.fromHex(nodeDecoded.raw);
    assert.strictEqual(decoded.ins[0].script.length, 0x6a);
    assert.strictEqual(
      address.fromOutputScript(decoded.outs[0].script),
      prevOut.address,
    );
  });

  it('rejects a P2PKH signature over a different prevOutScript or altered tx', () => {
    const prevOut = payments.p2pkh({ pubkey: PUB1 });
    const other = payments.p2pkh({ pubkey: PUB2 });
    const tx = new Transaction();
    tx.time = 1797677114;
    tx.addInput(PREV_TXID, 0);
    tx.addOutput(prevOut.output!, 1000000n);

    signing.signP2PKH(tx, 0, PRIV1, prevOut.output!);
    assert.strictEqual(signing.verifyP2PKH(tx, 0, prevOut.output!), true);
    assert.strictEqual(signing.verifyP2PKH(tx, 0, other.output!), false);

    const tampered = tx.clone();
    tampered.time = 1797677115;
    assert.strictEqual(
      signing.verifyP2PKH(tampered, 0, prevOut.output!),
      false,
    );
  });

  it('covers every SIGHASH type and rejects an out-of-range SIGHASH_SINGLE', () => {
    const prevOut = payments.p2pkh({ pubkey: PUB1 });
    const tx = new Transaction();
    tx.time = 42;
    tx.addInput(PREV_TXID, 0);
    tx.addInput(PREV_TXID, 1);
    tx.addOutput(prevOut.output!, 1000n);
    tx.addOutput(prevOut.output!, 2000n);

    const hashes = [
      Transaction.SIGHASH_ALL,
      Transaction.SIGHASH_NONE,
      Transaction.SIGHASH_SINGLE,
      Transaction.SIGHASH_ALL | Transaction.SIGHASH_ANYONECANPAY,
      Transaction.SIGHASH_NONE | Transaction.SIGHASH_ANYONECANPAY,
      Transaction.SIGHASH_SINGLE | Transaction.SIGHASH_ANYONECANPAY,
    ].map(hashType => {
      const hash = tx.hashForSignature(1, prevOut.output!, hashType);
      const sig = signing.signHash(hash, PRIV1, hashType);
      assert.strictEqual(signing.verifyHash(sig, hash, PUB1), true);
      return tools.toHex(hash);
    });

    assert.strictEqual(new Set(hashes).size, hashes.length);

    const one = tools.fromHex(
      '0000000000000000000000000000000000000000000000000000000000000001',
    );
    assert.deepStrictEqual(
      tx.hashForSignature(5, prevOut.output!, Transaction.SIGHASH_ALL),
      one,
    );
    assert.deepStrictEqual(
      tx.hashForSignature(5, prevOut.output!, Transaction.SIGHASH_SINGLE),
      one,
    );
  });

  it('signs and verifies a P2SH 2-of-2 multisig spend', () => {
    const redeem = payments.p2ms({ m: 2, pubkeys: [PUB1, PUB2] });
    const p2sh = payments.p2sh({ redeem });

    const tx = new Transaction();
    tx.time = 1;
    tx.addInput(PREV_TXID, 1);
    tx.addOutput(p2sh.output!, 500n);

    signing.signP2SHMultisig(tx, 0, [PRIV1, PRIV2], redeem.output!);
    assert.strictEqual(signing.verifyP2SHMultisig(tx, 0, p2sh.output!), true);

    const chunks = bscript.decompile(tx.ins[0].script)!;
    assert.strictEqual(chunks.length, 4);
    assert.strictEqual(chunks[0], bscript.OPS.OP_0);
    assert.deepStrictEqual(chunks[3], redeem.output);

    const decoded = Transaction.fromHex(tx.toHex());
    assert.strictEqual(decoded.getId(), tx.getId());
    assert.deepStrictEqual(decoded.ins[0].script, tx.ins[0].script);

    // one key is not enough for 2-of-2
    const tx2 = new Transaction();
    tx2.time = 1;
    tx2.addInput(PREV_TXID, 1);
    tx2.addOutput(p2sh.output!, 500n);
    assert.throws(() =>
      signing.signP2SHMultisig(tx2, 0, [PRIV1], redeem.output!),
    );

    // a tampered tx no longer verifies
    const tampered = tx.clone();
    tampered.time = 2;
    assert.strictEqual(
      signing.verifyP2SHMultisig(tampered, 0, p2sh.output!),
      false,
    );
  });
});
