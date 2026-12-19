#!/usr/bin/env node
// Builds a signed P2PKH Triangles transaction and asks a running Triangles node to
// decode it with `decoderawtransaction`. The node must report the same txid, nTime
// and output address — that is the external acceptance check for the serializer.
//
// Usage:
//   TRI_RPC_URL=http://127.0.0.1:19112/ TRI_RPC_USER=... TRI_RPC_PASSWORD=... \
//     node scripts/verify-with-node.mjs
import { Transaction, address, payments, signing } from '../src/esm/index.js';
import * as tools from 'uint8array-tools';

const url = process.env.TRI_RPC_URL;
if (!url) {
  console.error('TRI_RPC_URL is required (e.g. http://127.0.0.1:19112/)');
  process.exit(2);
}

const PRIV = tools.fromHex('11'.repeat(32));
const PREV_TXID = tools.fromHex('ab'.repeat(32));
const TIME = 1797677114;

const prevOut = payments.p2pkh({ pubkey: signing.publicKey(PRIV) });
const tx = new Transaction();
tx.version = 1;
tx.time = TIME;
tx.addInput(PREV_TXID, 0);
tx.addOutput(prevOut.output, 1000000n);
signing.signP2PKH(tx, 0, PRIV, prevOut.output);

const auth = Buffer.from(
  `${process.env.TRI_RPC_USER || ''}:${process.env.TRI_RPC_PASSWORD || ''}`,
).toString('base64');

const res = await fetch(url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Basic ${auth}` },
  body: JSON.stringify({
    jsonrpc: '1.0',
    id: 'triangles-js',
    method: 'decoderawtransaction',
    params: [tx.toHex()],
  }),
});
const json = await res.json();
if (json.error) {
  console.error('node error:', JSON.stringify(json.error));
  process.exit(1);
}

const decoded = json.result;
const checks = [
  ['txid', decoded.txid, tx.getId()],
  ['time', decoded.time, tx.time],
  ['version', decoded.version, tx.version],
  ['locktime', decoded.locktime, tx.locktime],
  ['size', decoded.size, tx.byteLength()],
  [
    'address',
    decoded.vout[0].scriptPubKey.addresses?.[0],
    address.fromOutputScript(tx.outs[0].script),
  ],
];

let ok = true;
for (const [name, nodeValue, localValue] of checks) {
  const pass = nodeValue === localValue;
  if (!pass) ok = false;
  console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}: node=${nodeValue} local=${localValue}`);
}
console.log(`\nnode txid: ${decoded.txid}`);
process.exit(ok ? 0 : 1);
