/**
 * Network configurations for Cryptographic Triangles (TRI).
 *
 * Triangles is a Bitcoin-derived chain: base58check addresses only (no segwit,
 * no bech32), 6 decimals (COIN = 1,000,000), and a transaction format that
 * carries an nTime field. Values below are read from the node source:
 * - P2PKH version byte 0x41 (65)
 * - P2SH version byte 0x1c (28)
 * - WIF version byte 0xc1 (193)
 * - signmessage magic "Triangles Signed Message:\n" (varstring, length 0x1a)
 *
 * @packageDocumentation
 */
export interface Network {
    messagePrefix: string;
    bip32: Bip32;
    pubKeyHash: number;
    scriptHash: number;
    wif: number;
}
interface Bip32 {
    public: number;
    private: number;
}
/**
 * Triangles mainnet.
 */
export declare const triangles: Network;
/**
 * Triangles testnet (`trianglesd -testnet`).
 */
export declare const testnet: Network;
export {};
