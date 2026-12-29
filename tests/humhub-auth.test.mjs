import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { test } from 'node:test';

test('les API exigent une page HumHub privée avec le repère', async (t) => {
  let mode = 'private';
  const humhub = createServer((req, res) => {
    assert.equal(req.url, '/p/999');
    const member = req.headers.cookie === 'PHPSESSID=member';
    if (mode === 'deleted') return res.writeHead(404).end();
    if (mode === 'unavailable') return res.writeHead(503).end();
    if (mode === 'redirect') return res.writeHead(302, { location: '/login' }).end();
    if (mode === 'public' || (mode === 'private' && member)) {
      return res.writeHead(200).end('ACCES-MEMBRE-OK');
    }
    return res.writeHead(200).end('Page sans accès');
  }).listen(0, '127.0.0.1');
  await once(humhub, 'listening');
  t.after(() => humhub.close());

  const portReservation = createServer().listen(0, '127.0.0.1');
  await once(portReservation, 'listening');
  const port = portReservation.address().port;
  await new Promise((resolve) => portReservation.close(resolve));

  const app = spawn(process.execPath, ['.output/server/index.mjs'], {
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      PORT: String(port),
      HUMHUB_URL: `http://127.0.0.1:${humhub.address().port}`,
      HUMHUB_AUTH_PAGE_PATH: '/p/999',
    },
    stdio: 'ignore',
  });
  t.after(() => app.kill());
  const base = `http://127.0.0.1:${port}`;
  let ready = false;
  for (let i = 0; i < 100; i++) {
    try {
      await fetch(`${base}/api/auth/check`);
      ready = true;
      break;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  assert.ok(ready, 'Le serveur Nuxt doit démarrer');

  const check = async (cookie) => {
    const res = await fetch(`${base}/api/auth/check`, {
      headers: cookie ? { cookie } : {},
    });
    assert.match(res.headers.get('cache-control'), /no-store/);
    return (await res.json()).authenticated;
  };
  assert.equal(await check(), false);
  assert.equal(await check('PHPSESSID=visitor'), false);

  for (const state of ['public', 'deleted', 'unavailable', 'redirect', 'missing']) {
    mode = state;
    assert.equal(await check('PHPSESSID=member'), false, state);
  }

  mode = 'private';
  assert.equal(await check('PHPSESSID=member'), true);
  for (const path of ['/api/catalogue/inconnu', '/api/assets/inconnu/image']) {
    const visitor = await fetch(`${base}${path}`, { headers: { cookie: 'PHPSESSID=visitor' } });
    assert.equal(visitor.status, 401, path);
    assert.match(visitor.headers.get('cache-control'), /no-store/);
    const member = await fetch(`${base}${path}`, { headers: { cookie: 'PHPSESSID=member' } });
    assert.equal(member.status, 404, path);
  }
});
