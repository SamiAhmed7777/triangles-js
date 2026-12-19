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
Object.defineProperty(exports, '__esModule', { value: true });
exports.COIN =
  exports.Transaction =
  exports.opcodes =
  exports.wif =
  exports.signing =
  exports.script =
  exports.payments =
  exports.networks =
  exports.crypto =
  exports.address =
    void 0;
const address = __importStar(require('./address.cjs'));
exports.address = address;
const crypto = __importStar(require('./crypto.cjs'));
exports.crypto = crypto;
const networks = __importStar(require('./networks.cjs'));
exports.networks = networks;
const payments = __importStar(require('./payments/index.cjs'));
exports.payments = payments;
const script = __importStar(require('./script.cjs'));
exports.script = script;
const signing = __importStar(require('./signing.cjs'));
exports.signing = signing;
const wif = __importStar(require('./wif.cjs'));
exports.wif = wif;
/** @hidden */
var ops_js_1 = require('./ops.cjs');
Object.defineProperty(exports, 'opcodes', {
  enumerable: true,
  get: function () {
    return ops_js_1.OPS;
  },
});
var transaction_js_1 = require('./transaction.cjs');
Object.defineProperty(exports, 'Transaction', {
  enumerable: true,
  get: function () {
    return transaction_js_1.Transaction;
  },
});
var signing_js_1 = require('./signing.cjs');
Object.defineProperty(exports, 'COIN', {
  enumerable: true,
  get: function () {
    return signing_js_1.COIN;
  },
});
