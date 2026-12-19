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
export const triangles: Network = {
  /**
   * The message prefix used for signing Triangles messages. The leading byte
   * is the varstring length of the magic (26 = 0x1a).
   */
  messagePrefix: '\x1aTriangles Signed Message:\n',
  /**
   * BIP32 extended key prefixes. Triangles does not define its own xpub/xprv
   * version bytes, so the BIP32 defaults apply.
   */
  bip32: {
    public: 0x0488b21e,
    private: 0x0488ade4,
  },
  /** P2PKH version byte (0x41). */
  pubKeyHash: 0x41,
  /** P2SH version byte (0x1c). */
  scriptHash: 0x1c,
  /** WIF version byte (0xc1). */
  wif: 0xc1,
};

/**
 * Triangles testnet (`trianglesd -testnet`).
 */
export const testnet: Network = {
  messagePrefix: '\x1aTriangles Signed Message:\n',
  bip32: {
    public: 0x043587cf,
    private: 0x04358394,
  },
  pubKeyHash: 0x6f,
  scriptHash: 0xc4,
  wif: 0xef,
};
