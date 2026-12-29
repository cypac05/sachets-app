const dns = require('node:dns/promises');
const https = require('node:https');
const http = require('node:http');
const { syncBuiltinESMExports } = require('node:module');

const originalLookup = dns.lookup;
dns.lookup = (hostname, options) => {
  if (hostname === 'directus.example.org') return Promise.resolve([{ address: '93.184.216.34', family: 4 }]);
  if (hostname === 'private.example.org') return Promise.resolve([{ address: '127.0.0.1', family: 4 }]);
  return originalLookup(hostname, options);
};
https.request = (url, options, callback) => http.request({
  hostname: '127.0.0.1',
  port: Number(process.env.TEST_DIRECTUS_PORT),
  path: url.pathname + url.search,
  headers: options.headers,
}, callback);
syncBuiltinESMExports();
