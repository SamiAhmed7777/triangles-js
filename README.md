# triangles-js

Client-side JavaScript/TypeScript library for **Cryptographic Triangles (TRI)**: transaction
building and serialization, address encoding, script/payment helpers and WIF.

Fork of [bitcoinjs-lib](https://github.com/bitcoinjs/bitcoinjs-lib) v7.0.5 (MIT), re-pointed at
Triangles' consensus format. Written in TypeScript; the built JS is committed under `src/`.

Released under the terms of the [MIT LICENSE](LICENSE).

## What differs from bitcoinjs-lib

- **Transaction wire format:** `nVersion`, **`nTime`**, `vin`, `vout`, `nLockTime` — `nTime`
  sits where Bitcoin's witness marker would be, and is part of the txid.
- **P2PKH version byte:** `0x41` (mainnet), `0x6f` (testnet). A mainnet P2PKH address is always
  34 characters.
- **P2SH version byte:** `0x1c` (mainnet), `0xc4` (testnet).
- **WIF version byte:** `0xc1` (mainnet), `0xef` (testnet).
- **Message prefix:** `\x1aTriangles Signed Message:\n`.
- **Units:** `COIN = 1,000,000` (6 decimals); amounts are integer base units.
- **Segwit / taproot / bech32:** none — removed.
- **PSBT:** removed (next layer).
- **Block header hashing:** not implemented. Triangles block hashes use `Hash9` (a 13-stage
  512-bit hash chain), not double-SHA256, so `Block` was removed rather than ship a wrong
  hash. Tx merkle roots are plain double-SHA256 and are supported (`merkle`).
- **ECC:** `@noble/curves` (pure JS, no WASM) powers the `signing` helpers; you can still sign
  externally if you prefer.

## Install / build

```bash
npm install
npm run build     # tsc -> src/esm + src/cjs
npm run unit      # build + mocha
```

## Usage

### Addresses, WIF and units

```js
import { COIN, address, payments, signing, wif } from 'triangles-js';
import * as tools from 'uint8array-tools';

const privateKey = tools.fromHex('11'.repeat(32)); // 32-byte key
const pubkey = signing.publicKey(privateKey);      // compressed (default)

const p = payments.p2pkh({ pubkey });              // TRI address + output script
p.address;                                         // "TYz2E9J7QxMJzbg81dFbhTpBwKqiBTEdEr"
address.toOutputScript(p.address);                 // OP_DUP OP_HASH160 <hash> OP_EQUALVERIFY OP_CHECKSIG
address.fromOutputScript(p.output);

wif.encode(privateKey);                            // mainnet 0xc1, 52 chars
COIN;                                              // 1000000n (6 decimals)
```

### Build, sign and verify a P2PKH spend

```js
import { Transaction, payments, signing } from 'triangles-js';
import * as tools from 'uint8array-tools';

const privateKey = tools.fromHex('11'.repeat(32));
const prevOut = payments.p2pkh({ pubkey: signing.publicKey(privateKey) });
const dest = payments.p2pkh({ hash: tools.fromHex('fc7250a211deddc70ee5a2738de5f07817351cef') });

const tx = new Transaction();
tx.version = 1;
tx.time = Math.floor(Date.now() / 1000);           // CTransaction.nTime
tx.addInput(tools.fromHex('ab'.repeat(32)), 0);    // prevout txid (internal order) + index
tx.addOutput(dest.output, 1000000n);               // 1 TRI in base units

signing.signP2PKH(tx, 0, privateKey, prevOut.output);
signing.verifyP2PKH(tx, 0, prevOut.output);        // true

tx.toHex();                                        // broadcast-ready
tx.getId();                                        // txid
```

### P2SH 2-of-2 multisig

```js
import { Transaction, payments, signing } from 'triangles-js';
import * as tools from 'uint8array-tools';

const keyA = tools.fromHex('11'.repeat(32));
const keyB = tools.fromHex('22'.repeat(32));
const redeem = payments.p2ms({
  m: 2,
  pubkeys: [signing.publicKey(keyA), signing.publicKey(keyB)],
});
const p2sh = payments.p2sh({ redeem });

const tx = new Transaction();
tx.time = Math.floor(Date.now() / 1000);
tx.addInput(tools.fromHex('ab'.repeat(32)), 0);
tx.addOutput(p2sh.output, 500n);

signing.signP2SHMultisig(tx, 0, [keyA, keyB], redeem.output);
signing.verifyP2SHMultisig(tx, 0, p2sh.output);     // true
```

## Test vectors

`test/fixtures/triangles.json` holds real mainnet data pulled from a Triangles node:

- a coinstake transaction: raw hex, `nTime`, txid, and the P2PK pubkey → address mapping
- a full block's raw bytes, its two txids and its merkle root (the txs are parsed and the
  merkle root is recomputed from the parsed txids)

The signed P2PKH transaction in `test/triangles.transaction.spec.ts` was decoded by a running
Triangles node (`decoderawtransaction`): the node reports the same txid, `nTime` and output
address.

## Verify against a node

The signed P2PKH transaction above was decoded by a live Triangles node. To repeat the check
against your own node:

```bash
TRI_RPC_URL=http://127.0.0.1:19112/ TRI_RPC_USER=... TRI_RPC_PASSWORD=... \
  node scripts/verify-with-node.mjs

# or as a mocha test
TRI_RPC_URL=http://127.0.0.1:19112/ TRI_RPC_USER=... TRI_RPC_PASSWORD=... npm run test:node
```

The script builds and signs the tx, calls `decoderawtransaction`, and exits non-zero unless the
node reports the same txid, `nTime`, version, locktime, size and output address. The captured
node response is pinned in `test/fixtures/decoderawtransaction.json`.

## Not in this layer

Approved next layers (operator chose to build the base fork first): **PSBT (BIP174)** and
**BIP38 encrypted private keys**.

Also out of scope here: signmessage, coinselect, hardware-wallet transport, node RPC,
staking/coinstake building, block header hashing (Hash9), regtest harness.

## Provenance

Forked from `bitcoinjs/bitcoinjs-lib` v7.0.5. Upstream tests that depend on Bitcoin network
parameters or on segwit/taproot were removed; the network-independent specs (script, ops,
script number/signature, merkle, bufferutils, crypto, types) are kept and re-pointed at
`triangles-js`.
