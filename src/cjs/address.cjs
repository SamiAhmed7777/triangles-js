'use strict';
var __createBinding =
  (this && this.__createBinding) ||
  (Object.create
    ? function (o, m, k, k2) {
        if (k2 === undefined) k2 = k;
        var desc = Object.getOwnPropertyDescriptor(m, k);
        if (
          !desc ||
          ('get' in desc ? !m.__esModule : desc.writable || desc.configurable)
        ) {
          desc = {
            enumerable: true,
            get: function () {
              return m[k];
            },
          };
        }
        Object.defineProperty(o, k2, desc);
      }
    : function (o, m, k, k2) {
        if (k2 === undefined) k2 = k;
        o[k2] = m[k];
      });
var __setModuleDefault =
  (this && this.__setModuleDefault) ||
  (Object.create
    ? function (o, v) {
        Object.defineProperty(o, 'default', { enumerable: true, value: v });
      }
    : function (o, v) {
        o['default'] = v;
      });
var __importStar =
  (this && this.__importStar) ||
  function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null)
      for (var k in mod)
        if (k !== 'default' && Object.prototype.hasOwnProperty.call(mod, k))
          __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
  };
var __importDefault =
  (this && this.__importDefault) ||
  function (mod) {
    return mod && mod.__esModule ? mod : { default: mod };
  };
Object.defineProperty(exports, '__esModule', { value: true });
exports.fromBase58Check = fromBase58Check;
exports.toBase58Check = toBase58Check;
exports.fromOutputScript = fromOutputScript;
exports.toOutputScript = toOutputScript;
const networks = __importStar(require('./networks.cjs'));
const payments = __importStar(require('./payments/index.cjs'));
const bscript = __importStar(require('./script.cjs'));
const types_js_1 = require('./types.cjs');
const bs58check_1 = __importDefault(require('bs58check'));
const tools = __importStar(require('uint8array-tools'));
const v = __importStar(require('valibot'));
/**
 * Decodes a base58check encoded Triangles address and returns the version and hash.
 *
 * @param address - The base58check encoded Triangles address to decode.
 * @returns An object containing the version and hash of the decoded address.
 * @throws {TypeError} If the address is too short or too long.
 */
function fromBase58Check(address) {
  const payload = bs58check_1.default.decode(address);
  if (payload.length < 21) throw new TypeError(address + ' is too short');
  if (payload.length > 21) throw new TypeError(address + ' is too long');
  const version = tools.readUInt8(payload, 0);
  const hash = payload.slice(1);
  return { version, hash };
}
/**
 * Converts a hash to a Base58Check-encoded string.
 *
 * @param hash - The hash to be encoded.
 * @param version - The version byte to be prepended to the encoded string.
 * @returns The Base58Check-encoded string.
 */
function toBase58Check(hash, version) {
  v.parse(v.tuple([types_js_1.Hash160bitSchema, types_js_1.UInt8Schema]), [
    hash,
    version,
  ]);
  const payload = new Uint8Array(21);
  tools.writeUInt8(payload, 0, version);
  payload.set(hash, 1);
  return bs58check_1.default.encode(payload);
}
/**
 * Converts an output script to a Triangles address.
 *
 * @param output - The output script as a Buffer.
 * @param network - The Triangles network (optional, defaults to mainnet).
 * @returns The address corresponding to the output script.
 * @throws If the output script has no matching address.
 */
function fromOutputScript(output, network) {
  network = network || networks.triangles;
  try {
    return payments.p2pkh({ output, network }).address;
  } catch (e) {}
  try {
    return payments.p2sh({ output, network }).address;
  } catch (e) {}
  throw new Error(bscript.toASM(output) + ' has no matching Address');
}
/**
 * Converts a Triangles address to its corresponding output script.
 *
 * @param address - The Triangles address to convert.
 * @param network - The Triangles network to use. Defaults to mainnet.
 * @returns The corresponding output script as a Buffer.
 * @throws If the address has an invalid prefix or no matching script.
 */
function toOutputScript(address, network) {
  network = network || networks.triangles;
  let decodeBase58;
  try {
    decodeBase58 = fromBase58Check(address);
  } catch (e) {}
  if (decodeBase58) {
    if (decodeBase58.version === network.pubKeyHash)
      return payments.p2pkh({ hash: decodeBase58.hash }).output;
    if (decodeBase58.version === network.scriptHash)
      return payments.p2sh({ hash: decodeBase58.hash }).output;
  }
  throw new Error(address + ' has no matching Script');
}
