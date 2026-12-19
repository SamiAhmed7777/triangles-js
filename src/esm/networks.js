/**
 * Triangles mainnet.
 */
export const triangles = {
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
export const testnet = {
  messagePrefix: '\x1aTriangles Signed Message:\n',
  bip32: {
    public: 0x043587cf,
    private: 0x04358394,
  },
  pubKeyHash: 0x6f,
  scriptHash: 0xc4,
  wif: 0xef,
};
