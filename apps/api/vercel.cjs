'use strict';

process.env.VERCEL = process.env.VERCEL || '1';

const loaded = require('./dist/vercel.cjs');
const handler =
  loaded && typeof loaded === 'object' && 'default' in loaded ? loaded.default : loaded;

module.exports = handler;
module.exports.default = handler;
