import * as assert from 'assert';
import { describe, it } from 'mocha';
import { address, networks, payments, wif } from 'triangles-js';
import * as tools from 'uint8array-tools';
import { sha256 } from '@noble/hashes/sha256';

function hash160Of(i: number): Uint8Array {
  return sha256(
    Uint8Array.of(i & 0xff, (i >> 8) & 0xff, (i >> 16) & 0xff),
  ).slice(0, 20);
}

describe('Triangles addresses', () => {
  it('exposes the mainnet parameters read from the node source', () => {
    assert.strictEqual(networks.triangles.pubKeyHash, 0x41);
    assert.strictEqual(networks.triangles.scriptHash, 0x1c);
    assert.strictEqual(networks.triangles.wif, 0xc1);
    assert.strictEqual(
      networks.triangles.messagePrefix,
      '\x1aTriangles Signed Message:\n',
    );
    assert.strictEqual(networks.testnet.pubKeyHash, 0x6f);
    assert.strictEqual(networks.testnet.scriptHash, 0xc4);
    assert.strictEqual(networks.testnet.wif, 0xef);
  });

  it('encodes every mainnet P2PKH hash160 to exactly 34 characters', () => {
    const hashes = [new Uint8Array(20), new Uint8Array(20).fill(0xff)];
    for (let i = 0; i < 2000; ++i) hashes.push(hash160Of(i));

    for (const hash of hashes) {
      const encoded = address.toBase58Check(
        hash,
        networks.triangles.pubKeyHash,
      );
      assert.strictEqual(encoded.length, 34);
      assert.strictEqual(encoded[0], 'T');
      const decoded = address.fromBase58Check(encoded);
      assert.strictEqual(decoded.version, 0x41);
      assert.deepStrictEqual(decoded.hash, hash);
    }
  });

  it('round-trips P2PKH and P2SH output scripts', () => {
    const hash = hash160Of(7);

    const p2pkh = payments.p2pkh({ hash });
    assert.strictEqual(p2pkh.address!.length, 34);
    assert.strictEqual(address.fromOutputScript(p2pkh.output!), p2pkh.address);
    assert.deepStrictEqual(
      address.toOutputScript(p2pkh.address!),
      p2pkh.output,
    );

    const p2sh = payments.p2sh({ hash });
    assert.strictEqual(p2sh.address!.length, 34);
    assert.strictEqual(address.fromOutputScript(p2sh.output!), p2sh.address);
    assert.deepStrictEqual(address.toOutputScript(p2sh.address!), p2sh.output);
    assert.notStrictEqual(p2pkh.address, p2sh.address);
  });

  it('rejects Bitcoin mainnet, bech32 and testnet addresses on mainnet', () => {
    // Bitcoin P2PKH (version 0x00)
    assert.throws(() =>
      address.toOutputScript('1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa'),
    );
    // bech32 is not a Triangles address format
    assert.throws(() =>
      address.toOutputScript('bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4'),
    );
    // testnet P2PKH (version 0x6f) on the mainnet network
    const testnetAddr = address.toBase58Check(
      hash160Of(3),
      networks.testnet.pubKeyHash,
    );
    assert.throws(() => address.toOutputScript(testnetAddr));
    // ...but it is valid when the testnet network is passed explicitly
    assert.ok(address.toOutputScript(testnetAddr, networks.testnet).length > 0);
  });

  it('encodes and decodes WIF with the Triangles version byte', () => {
    const priv = tools.fromHex('11'.repeat(32));

    const compressed = wif.encode(priv);
    assert.strictEqual(compressed.length, 52);
    assert.deepStrictEqual(wif.decode(compressed), {
      version: 0xc1,
      privateKey: priv,
      compressed: true,
    });

    const uncompressed = wif.encode(priv, networks.triangles, false);
    assert.strictEqual(uncompressed.length, 51);
    assert.deepStrictEqual(wif.decode(uncompressed), {
      version: 0xc1,
      privateKey: priv,
      compressed: false,
    });

    const testnetWif = wif.encode(priv, networks.testnet);
    assert.strictEqual(wif.decode(testnetWif, networks.testnet).version, 0xef);
    assert.throws(() => wif.decode(testnetWif));
  });
});
