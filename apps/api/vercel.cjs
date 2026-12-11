'use strict';

process.env.VERCEL = process.env.VERCEL || '1';

let cachedHandler;

async function handler(req, res) {
  try {
    if (!cachedHandler) {
      const loaded = require('./dist/vercel.cjs');
      cachedHandler =
        loaded && typeof loaded === 'object' && 'default' in loaded ? loaded.default : loaded;
      if (typeof cachedHandler !== 'function') {
        throw new Error('Compiled API handler did not export a request listener function.');
      }
    }
    return await cachedHandler(req, res);
  } catch (error) {
    console.error('Vercel entrypoint error:', error);
    if (!res.headersSent) {
      const message = error instanceof Error ? error.message : 'API bundle load failed';
      const payload = JSON.stringify({
        success: false,
        error: {
          statusCode: 500,
          code: 'API_ENTRYPOINT_FAILED',
          message,
        },
      });
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(payload);
    }
  }
}

module.exports = handler;
module.exports.default = handler;
