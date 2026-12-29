import { lookup } from 'node:dns/promises';
import { request } from 'node:https';
import { BlockList, isIP } from 'node:net';

const blocked = new BlockList();
for (const [address, prefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24],
  ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15],
  ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
] as [string, number][]) blocked.addSubnet(address, prefix, 'ipv4');

export function directusBase(value: string): string {
  let url: URL;
  try { url = new URL(value); } catch { throw createError({ statusCode: 400, statusMessage: 'Adresse Directus invalide.' }); }
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash ||
      (url.port && url.port !== '443') || isIP(url.hostname) || url.hostname === 'localhost' ||
      url.hostname.endsWith('.localhost') || !url.hostname.includes('.')) {
    throw createError({ statusCode: 400, statusMessage: 'Utilisez une adresse HTTPS publique Directus sans identifiants.' });
  }
  return url.toString().replace(/\/+$/, '');
}

export async function requestDirectus(url: URL, token: string): Promise<{ body: Buffer; contentType: string }> {
  let addresses;
  try { addresses = await lookup(url.hostname, { family: 4, all: true }); } catch {
    throw createError({ statusCode: 502, statusMessage: 'Adresse Directus inaccessible.' });
  }
  if (!addresses.length || addresses.some(({ address }) => blocked.check(address, 'ipv4'))) {
    throw createError({ statusCode: 400, statusMessage: 'L’adresse Directus ne pointe pas vers un serveur public.' });
  }
  const address = addresses[0]!.address;
  return new Promise((resolve, reject) => {
    const req = request(url, {
      family: 4,
      lookup: (_host, _options, callback) => callback(null, address, 4),
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      timeout: 15000,
    }, (res) => {
      if (!res.statusCode || res.statusCode < 200 || res.statusCode >= 300) {
        res.resume();
        reject(createError({ statusCode: 502, statusMessage: `Directus a répondu HTTP ${res.statusCode || 500}.` }));
        return;
      }
      const chunks: Buffer[] = [];
      let size = 0;
      res.on('data', (chunk: Buffer) => {
        size += chunk.length;
        if (size > 20 * 1024 * 1024) req.destroy(new Error('Réponse Directus trop volumineuse.'));
        else chunks.push(chunk);
      });
      res.on('end', () => resolve({ body: Buffer.concat(chunks), contentType: String(res.headers['content-type'] || 'application/octet-stream') }));
      res.on('error', () => reject(createError({ statusCode: 502, statusMessage: 'Réponse Directus interrompue.' })));
    });
    req.on('timeout', () => req.destroy(new Error('Délai dépassé.')));
    req.on('error', () => reject(createError({ statusCode: 502, statusMessage: 'Connexion Directus impossible.' })));
    req.end();
  });
}
