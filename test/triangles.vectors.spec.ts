import * as assert from 'assert';
import { describe, it } from 'mocha';
import {
  Transaction,
  address,
  crypto as bcrypto,
  payments,
} from 'triangles-js';
import { fastMerkleRoot } from 'triangles-js/src/merkle';
import { BufferReader } from 'triangles-js/src/bufferutils';
import * as tools from 'uint8array-tools';
import fixtures from './fixtures/triangles.json';

describe('Triangles mainnet vectors', () => {
  it('parses and re-serializes a mainnet transaction byte-for-byte', () => {
    const tx = Transaction.fromHex(fixtures.tx.raw);

    assert.strictEqual(tx.version, 1);
    assert.strictEqual(tx.time, fixtures.tx.time);
    assert.strictEqual(tx.getId(), fixtures.tx.txid);
    assert.strictEqual(tx.toHex(), fixtures.tx.raw);
    assert.strictEqual(tx.byteLength(), fixtures.tx.raw.length / 2);
    assert.strictEqual(tx.outs[0].value, 0n);
    assert.strictEqual(tx.outs[1].value, 11960000n);
    assert.strictEqual(tx.outs[2].value, 11965583n);
  });

  it('maps the P2PK output pubkey to its mainnet P2PKH address', () => {
    const pubkey = tools.fromHex(fixtures.tx.pubkey);
    const payment = payments.p2pkh({ pubkey });

    assert.strictEqual(payment.address, fixtures.tx.address);
    assert.strictEqual(
      address.fromOutputScript(payment.output!),
      fixtures.tx.address,
    );
    assert.deepStrictEqual(
      address.toOutputScript(fixtures.tx.address),
      payment.output,
    );
  });

  it('extracts the transactions of a mainnet block and matches the merkle root', () => {
    const raw = tools.fromHex(fixtures.block.raw);
    const reader = new BufferReader(raw);
    reader.offset = 80; // skip the 80-byte header

    const count = Number(reader.readVarInt());
    assert.strictEqual(count, 2);

    const txs: Transaction[] = [];
    for (let i = 0; i < count; ++i) {
      const tx = Transaction.fromBuffer(raw.subarray(reader.offset), true);
      reader.offset += tx.byteLength();
      txs.push(tx);
    }

    assert.deepStrictEqual(
      txs.map(tx => tx.getId()),
      fixtures.block.txids,
    );

    const root = fastMerkleRoot(
      txs.map(tx => tx.getHash()),
      bcrypto.hash256,
    );
    assert.strictEqual(
      tools.toHex(Uint8Array.from(root).reverse()),
      fixtures.block.merkleRoot,
    );
  });
});
