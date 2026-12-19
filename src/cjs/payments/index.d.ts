/**
 * Payment objects for Triangles output types.
 *
 * Triangles script is the original Bitcoin script: P2PK, P2PKH, P2SH
 * multisig and OP_RETURN data outputs. There is no segwit and no taproot, so
 * p2wpkh / p2wsh / p2tr do not exist here.
 *
 * @packageDocumentation
 */
import { Network } from '../networks.js';
import { p2data as embed } from './embed.js';
import { p2ms } from './p2ms.js';
import { p2pk } from './p2pk.js';
import { p2pkh } from './p2pkh.js';
import { p2sh } from './p2sh.js';
export interface Payment {
    name?: string;
    network?: Network;
    output?: Uint8Array;
    data?: Uint8Array[];
    m?: number;
    n?: number;
    pubkeys?: Uint8Array[];
    input?: Uint8Array;
    signatures?: Uint8Array[];
    pubkey?: Uint8Array;
    signature?: Uint8Array;
    address?: string;
    hash?: Uint8Array;
    redeem?: Payment;
    redeemVersion?: number;
}
export type PaymentCreator = (a: Payment, opts?: PaymentOpts) => Payment;
export type PaymentFunction = () => Payment;
export interface PaymentOpts {
    validate?: boolean;
    allowIncomplete?: boolean;
}
export type StackElement = Uint8Array | number;
export type Stack = StackElement[];
export type StackFunction = () => Stack;
export { embed, p2ms, p2pk, p2pkh, p2sh };
