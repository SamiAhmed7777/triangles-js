import * as assert from 'assert';
import { describe, it } from 'mocha';
import { Transaction, address, payments, signing } from 'triangles-js';
import * as tools from 'uint8array-tools';

// Runs only when a Triangles node RPC is configured:
//   TRI_RPC_URL=http://127.0.0.1:19112/ TRI_RPC_USER=... TRI_RPC_PASSWORD=... npm run test:node
const url = process.env.TRI_RPC_URL;

async function rpc(method: string, params: unknown[]): Promise<any> {
  const auth = Buffer.from(
    `${process.env.TRI_RPC_USER || ''}:${process.env.TRI_RPC_PASSWORD || ''}`,
  ).toString('base64');
  const res = await fetch(url as string, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Basic ${auth}`,
    },
    body: JSON.stringify({
      jsonrpc: '1.0',
      id: 'triangles-js',
      method,
      params,
    }),
  });
  const json: any = await res.json();
  if (json.error) throw new Error(JSON.stringify(json.error));
  return json.result;
}

describe('node acceptance (decoderawtransaction)', function () {
  if (!url) return; // no node configured: nothing to run

  it('the node decodes our signed P2PKH tx with the same txid, nTime and address', async () => {
    const priv = tools.fromHex('11'.repeat(32));
    const prevOut = payments.p2pkh({ pubkey: signing.publicKey(priv) });
    const tx = new Transaction();
    tx.version = 1;
    tx.time = 1797677114;
    tx.addInput(tools.fromHex('ab'.repeat(32)), 0);
    tx.addOutput(prevOut.output!, 1000000n);
    signing.signP2PKH(tx, 0, priv, prevOut.output!);

    const decoded = await rpc('decoderawtransaction', [tx.toHex()]);

    assert.strictEqual(decoded.txid, tx.getId());
    assert.strictEqual(decoded.time, tx.time);
    assert.strictEqual(decoded.version, tx.version);
    assert.strictEqual(decoded.locktime, tx.locktime);
    assert.strictEqual(decoded.size, tx.byteLength());
    assert.strictEqual(
      decoded.vout[0].scriptPubKey.addresses[0],
      address.fromOutputScript(tx.outs[0].script),
    );
  });
});
