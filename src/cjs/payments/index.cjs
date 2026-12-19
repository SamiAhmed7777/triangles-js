'use strict';
Object.defineProperty(exports, '__esModule', { value: true });
exports.p2sh =
  exports.p2pkh =
  exports.p2pk =
  exports.p2ms =
  exports.embed =
    void 0;
const embed_js_1 = require('./embed.cjs');
Object.defineProperty(exports, 'embed', {
  enumerable: true,
  get: function () {
    return embed_js_1.p2data;
  },
});
const p2ms_js_1 = require('./p2ms.cjs');
Object.defineProperty(exports, 'p2ms', {
  enumerable: true,
  get: function () {
    return p2ms_js_1.p2ms;
  },
});
const p2pk_js_1 = require('./p2pk.cjs');
Object.defineProperty(exports, 'p2pk', {
  enumerable: true,
  get: function () {
    return p2pk_js_1.p2pk;
  },
});
const p2pkh_js_1 = require('./p2pkh.cjs');
Object.defineProperty(exports, 'p2pkh', {
  enumerable: true,
  get: function () {
    return p2pkh_js_1.p2pkh;
  },
});
const p2sh_js_1 = require('./p2sh.cjs');
Object.defineProperty(exports, 'p2sh', {
  enumerable: true,
  get: function () {
    return p2sh_js_1.p2sh;
  },
});
