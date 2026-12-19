export interface Output {
    script: Uint8Array;
    value: bigint;
}
export interface Input {
    hash: Uint8Array;
    index: number;
    script: Uint8Array;
    sequence: number;
}
/**
 * Represents a Triangles transaction.
 *
 * Wire format (CTransaction::SerializationOp in the node):
 *   int32  nVersion
 *   uint32 nTime        <- Triangles has no segwit; nTime sits where Bitcoin's
 *                          witness marker would be, so never guess it
 *   varint vin count, vin[]  (hash, index, scriptSig, nSequence)
 *   varint vout count, vout[] (value, scriptPubKey)
 *   uint32 nLockTime
 *
 * The txid is hash256 over exactly those bytes, so nTime is part of the txid.
 */
export declare class Transaction {
    static readonly DEFAULT_SEQUENCE = 4294967295;
    static readonly SIGHASH_ALL = 1;
    static readonly SIGHASH_NONE = 2;
    static readonly SIGHASH_SINGLE = 3;
    static readonly SIGHASH_ANYONECANPAY = 128;
    static readonly SIGHASH_OUTPUT_MASK = 3;
    static readonly SIGHASH_INPUT_MASK = 128;
    static fromBuffer(buffer: Uint8Array, _NO_STRICT?: boolean): Transaction;
    static fromHex(hex: string): Transaction;
    static isCoinbaseHash(buffer: Uint8Array): boolean;
    version: number;
    /** CTransaction::nTime — unix seconds. Part of the txid preimage. */
    time: number;
    locktime: number;
    ins: Input[];
    outs: Output[];
    isCoinbase(): boolean;
    addInput(hash: Uint8Array, index: number, sequence?: number, scriptSig?: Uint8Array): number;
    addOutput(scriptPubKey: Uint8Array, value: bigint): number;
    /** Serialized size in bytes (version + time + ins + outs + locktime). */
    byteLength(): number;
    clone(): Transaction;
    /**
     * Hash transaction for signing a specific input.
     *
     * Triangles uses the original Bitcoin signature-hash algorithm: the
     * transaction is copied, modified per hashType, serialized with nTime and
     * hashed with hash256, then the 4-byte hashType is appended before hashing.
     */
    hashForSignature(inIndex: number, prevOutScript: Uint8Array, hashType: number): Uint8Array;
    getHash(): Uint8Array;
    getId(): string;
    toBuffer(buffer?: Uint8Array, initialOffset?: number): Uint8Array;
    toHex(): string;
    setInputScript(index: number, scriptSig: Uint8Array): void;
    private __toBuffer;
}
