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
exports.encode = encode;
exports.decode = decode;
const networks = __importStar(require('./networks.cjs'));
const bs58check_1 = __importDefault(require('bs58check'));
const tools = __importStar(require('uint8array-tools'));
const v = __importStar(require('valibot'));
/**
 * Encodes a 32-byte private key as a Triangles WIF string.
 *
 * @param privateKey - 32-byte private key.
 * @param network - Network (defaults to Triangles mainnet).
 * @param compressed - Whether the key is the compressed form (default true).
 */
function encode(privateKey, network = networks.triangles, compressed = true) {
  v.parse(v.pipe(v.instance(Uint8Array), v.length(32)), privateKey);
  const payload = new Uint8Array(compressed ? 34 : 33);
  tools.writeUInt8(payload, 0, network.wif);
  payload.set(privateKey, 1);
  if (compressed) tools.writeUInt8(payload, 33, 0x01);
  return bs58check_1.default.encode(payload);
}
/**
 * Decodes a Triangles WIF string.
 *
 * @param wif - Base58check WIF string.
 * @param network - Network (defaults to Triangles mainnet); the version byte must match.
 */
function decode(wif, network = networks.triangles) {
  const payload = bs58check_1.default.decode(wif);
  const version = tools.readUInt8(payload, 0);
  if (version !== network.wif)
    throw new Error(
      'WIF version mismatch: expected ' + network.wif + ', got ' + version,
    );
  if (payload.length === 34 && payload[33] === 0x01) {
    return { version, privateKey: payload.slice(1, 33), compressed: true };
  }
  if (payload.length === 33) {
    return { version, privateKey: payload.slice(1, 33), compressed: false };
  }
  throw new Error('Invalid WIF payload length');
}
