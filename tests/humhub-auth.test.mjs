import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { mkdtemp, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

test('les API exigent une page HumHub privée avec le repère', async (t) => {
  let mode = 'private';
  let adminMode = 'private';
  const humhub = createServer((req, res) => {
    if (req.url === '/p/998') {
      if (adminMode === 'deleted') return res.writeHead(404).end();
      if (adminMode === 'unavailable') return res.writeHead(503).end();
      if (adminMode === 'public' || (adminMode === 'private' && req.headers.cookie === 'PHPSESSID=admin')) {
        return res.writeHead(200).end('ACCES-ADMIN-OK');
      }
      return res.writeHead(200).end('Page sans accès');
    }
    assert.equal(req.url, '/p/999');
    const member = ['PHPSESSID=member', 'PHPSESSID=admin'].includes(req.headers.cookie);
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

  let directusToken = '';
  const directus = createServer((req, res) => {
    directusToken = req.headers.authorization || '';
    if (req.url.startsWith('/assets/')) {
      res.writeHead(200, { 'content-type': req.url.endsWith('/unsafe') ? 'image/svg+xml' : 'image/png' }).end('image');
    } else {
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({
        data: [
          { id: 1, variety: 'Carotte', published: 'yes', photo: 'image', archived: false, grower: 'Alice', first: 'Marie' },
          { id: 2, variety: 'Chou', published: 'no', photo: 'private', archived: false, grower: 'Bob' },
          { id: 3, variety: 'Radis', published: 'yes', photo: 'unsafe', archived: true, grower: 'Alice', first: 'Jean' },
          { id: 4, variety: 'Persil', published: 'yes', photo: 'other', archived: false, grower: 'Bob' },
        ],
      }));
    }
  }).listen(0, '127.0.0.1');
  await once(directus, 'listening');
  t.after(() => directus.close());

  const dataDir = await mkdtemp(join(tmpdir(), 'sachets-test-'));
  const start = () => spawn(process.execPath, ['.output/server/index.mjs'], {
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      PORT: String(port),
      HUMHUB_URL: `http://127.0.0.1:${humhub.address().port}`,
      HUMHUB_AUTH_PAGE_PATH: '/p/999',
      HUMHUB_ADMIN_PAGE_PATH: '/p/998',
      CATALOGUE_DATA_DIR: dataDir,
      NODE_OPTIONS: '--require=./tests/directus-mock.cjs',
      TEST_DIRECTUS_PORT: String(directus.address().port),
    },
    stdio: 'ignore',
  });
  let app = start();
  t.after(async () => {
    if (app.exitCode === null) {
      app.kill();
      await once(app, 'exit');
    }
    for (const name of ['catalogues.sqlite', 'catalogues.sqlite-journal', 'catalogues.sqlite-wal', 'catalogues.sqlite-shm']) {
      await rm(join(dataDir, name), { force: true });
    }
    await rmdir(dataDir);
  });
  const base = `http://127.0.0.1:${port}`;
  const waitUntilReady = async () => {
    for (let i = 0; i < 100; i++) {
      try {
        await fetch(`${base}/api/auth/check`);
        return;
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }
    assert.fail('Le serveur Nuxt doit démarrer');
  };
  await waitUntilReady();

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

  for (const path of ['/', '/login', '/catalogue/gdm', '/sachets', '/print']) {
    const visitor = await fetch(`${base}${path}`, { redirect: 'manual' });
    assert.ok([301, 302, 303, 307, 308].includes(visitor.status), path);
    assert.match(visitor.headers.get('location'), /^https:\/\/www\.seedroutes\.org\/user\/auth\/login\?/);
  }
  const homepage = await fetch(`${base}/`, { headers: { cookie: 'PHPSESSID=member' }, redirect: 'manual' });
  assert.equal(homepage.status, 200);
  const homepageHtml = await homepage.text();
  assert.match(homepageHtml, /Les outils de Seed Routes/);
  assert.match(homepageHtml, /href="\/sachets"/);
  assert.doesNotMatch(homepageHtml, /href="\/catalogue\//);
  assert.doesNotMatch(homepageHtml, /href="\/admin\/catalogues"/);

  for (const path of ['/api/catalogue/inconnu', '/api/assets/inconnu/image']) {
    const visitor = await fetch(`${base}${path}`, { headers: { cookie: 'PHPSESSID=visitor' } });
    assert.equal(visitor.status, 401, path);
    assert.match(visitor.headers.get('cache-control'), /no-store/);
    const member = await fetch(`${base}${path}`, { headers: { cookie: 'PHPSESSID=member' } });
    assert.equal(member.status, 404, path);
  }

  const checkAdmin = async (cookie) => {
    const res = await fetch(`${base}/api/auth/admin`, {
      headers: cookie ? { cookie } : {},
    });
    assert.match(res.headers.get('cache-control'), /no-store/);
    return (await res.json()).admin;
  };
  assert.equal(await checkAdmin(), false);
  assert.equal(await checkAdmin('PHPSESSID=visitor'), false);
  assert.equal(await checkAdmin('PHPSESSID=member'), false);
  assert.equal(await checkAdmin('PHPSESSID=admin'), true);

  for (const state of ['public', 'deleted', 'unavailable', 'missing']) {
    adminMode = state;
    assert.equal(await checkAdmin('PHPSESSID=admin'), false, state);
  }
  adminMode = 'private';
  assert.equal(await checkAdmin('PHPSESSID=admin'), true);

  const adminApi = `${base}/api/admin/catalogues`;
  const config = {
    slug: 'test', title: 'Catalogue test', api: 'https://directus.example.org', collection: 'accessions',
    map: { id: 'id', variety: 'variety', online: 'published', photo: 'photo' }, languages: ['en'], defaultLanguage: 'en',
    onlyOnline: true, onlineValue: 'yes', excludeArchived: false, categoryColors: false,
    producerFilter: false, singleProducer: false, producerValue: '', token: 'test-secret-token',
  };
  const write = (cookie, body = config, origin = 'https://roots.seedroutes.org') => fetch(adminApi, {
    method: 'POST', headers: { cookie, origin, 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
  assert.equal((await write('PHPSESSID=visitor')).status, 403);
  assert.equal((await write('PHPSESSID=member')).status, 403);
  assert.equal((await write('PHPSESSID=admin', config, 'https://evil.example')).status, 403);
  assert.equal((await write('PHPSESSID=admin', { ...config, api: 'http://127.0.0.1' })).status, 400);
  assert.equal((await write('PHPSESSID=admin')).status, 201);
  assert.equal((await write('PHPSESSID=admin')).status, 409);

  const catalogue = await fetch(`${base}/api/catalogue/test`, { headers: { cookie: 'PHPSESSID=member' } });
  assert.equal(catalogue.status, 200);
  assert.deepEqual((await catalogue.json()).rows.map(row => row.variety), ['Carotte', 'Radis', 'Persil']);
  assert.equal(directusToken, 'Bearer test-secret-token');
  const photo = await fetch(`${base}/api/assets/test/image`, { headers: { cookie: 'PHPSESSID=member' } });
  assert.equal(photo.status, 200);
  assert.equal(photo.headers.get('content-type'), 'image/png');
  assert.equal(await photo.text(), 'image');
  assert.equal((await fetch(`${base}/api/assets/test/private`, { headers: { cookie: 'PHPSESSID=member' } })).status, 404);
  assert.equal((await fetch(`${base}/api/assets/test/unsafe`, { headers: { cookie: 'PHPSESSID=member' } })).status, 415);
  assert.equal((await fetch(`${base}/api/catalogue/test`)).status, 401);

  const sample = await fetch(`${adminApi}/sample`, {
    method: 'POST',
    headers: { cookie: 'PHPSESSID=admin', origin: 'https://roots.seedroutes.org', 'content-type': 'application/json' },
    body: JSON.stringify({ api: 'https://private.example.org', collection: 'accessions', token: '' }),
  });
  assert.equal(sample.status, 400);
  const validSample = await fetch(`${adminApi}/sample`, {
    method: 'POST',
    headers: { cookie: 'PHPSESSID=admin', origin: 'https://roots.seedroutes.org', 'content-type': 'application/json' },
    body: JSON.stringify({ api: 'https://directus.example.org', collection: 'accessions', token: 'sample-token' }),
  });
  assert.equal(validSample.status, 200);
  assert.equal((await validSample.json()).length, 4);
  assert.equal(directusToken, 'Bearer sample-token');

  const thumbnail = (cookie, id) => fetch(`${adminApi}/thumbnail`, {
    method: 'POST',
    headers: { cookie, origin: 'https://roots.seedroutes.org', 'content-type': 'application/json' },
    body: JSON.stringify({ api: 'https://directus.example.org', token: 'photo-token', id }),
  });
  const image = await thumbnail('PHPSESSID=admin', 'image');
  assert.equal(image.headers.get('content-type'), 'image/png');
  assert.equal(await image.text(), 'image');
  assert.equal(directusToken, 'Bearer photo-token');
  assert.equal((await thumbnail('PHPSESSID=member', 'image')).status, 403);
  assert.equal((await thumbnail('PHPSESSID=admin', '..')).status, 400);
  assert.equal((await thumbnail('PHPSESSID=admin', 'unsafe')).status, 415);

  const producers = (cookie, body) => fetch(`${adminApi}/producers`, {
    method: 'POST',
    headers: { cookie, origin: 'https://roots.seedroutes.org', 'content-type': 'application/json' },
    body: JSON.stringify({ api: 'https://directus.example.org', collection: 'accessions', path: 'grower', token: '', ...body }),
  });
  assert.deepEqual(await (await producers('PHPSESSID=admin', { slug: 'test' })).json(), ['Alice', 'Bob']);
  assert.equal(directusToken, 'Bearer test-secret-token');
  await producers('PHPSESSID=admin', { slug: 'test', api: 'https://directus.example.org/autre' });
  assert.equal(directusToken, '');
  assert.equal((await producers('PHPSESSID=member', {})).status, 403);

  let list = await fetch(adminApi, { headers: { cookie: 'PHPSESSID=admin' } });
  const listed = await list.text();
  assert.ok(listed.includes('Catalogue test'));
  assert.ok(!listed.includes('test-secret-token'));
  list = await fetch(`${base}/api/catalogues`, { headers: { cookie: 'PHPSESSID=member' } });
  const publicConfig = await list.text();
  assert.ok(publicConfig.includes('Catalogue test'));
  assert.ok(publicConfig.includes('gdm'));
  assert.ok(!publicConfig.includes('test-secret-token'));
  const adminPage = await fetch(`${base}/admin/catalogues`, { headers: { cookie: 'PHPSESSID=admin' } });
  const adminHtml = await adminPage.text();
  assert.equal(adminPage.status, 200);
  assert.ok(adminHtml.includes('Catalogue test'));
  assert.match(adminHtml, /Choisir un catalogue/);
  assert.match(adminHtml, /value="gdm"/);
  assert.match(adminHtml, /value="volos"/);
  assert.match(adminHtml, /value="rodopis"/);
  assert.match(adminHtml, /value="test"/);
  assert.ok(!adminHtml.includes('test-secret-token'));
  const adminHome = await fetch(`${base}/`, { headers: { cookie: 'PHPSESSID=admin' } });
  const adminHomeHtml = await adminHome.text();
  assert.match(adminHomeHtml, /href="\/admin\/catalogues"/);
  assert.doesNotMatch(adminHomeHtml, /href="\/catalogue\//);
  const memberCataloguePage = await fetch(`${base}/catalogue/test`, { headers: { cookie: 'PHPSESSID=member' } });
  assert.equal(memberCataloguePage.status, 200);
  const changed = { ...config, title: 'Catalogue modifié' };
  delete changed.token;
  assert.equal((await fetch(`${adminApi}/test`, {
    method: 'PUT', headers: { cookie: 'PHPSESSID=admin', origin: 'https://roots.seedroutes.org', 'content-type': 'application/json' }, body: JSON.stringify(changed),
  })).status, 200);
  assert.ok((await (await fetch(adminApi, { headers: { cookie: 'PHPSESSID=admin' } })).text()).includes('Catalogue modifié'));
  await fetch(`${base}/api/catalogue/test`, { headers: { cookie: 'PHPSESSID=member' } });
  assert.equal(directusToken, 'Bearer test-secret-token');
  const filtered = {
    ...changed, map: { ...changed.map, archived: 'archived', grower: 'grower' },
    excludeArchived: true, singleProducer: true, producerValue: 'Alice',
  };
  assert.equal((await fetch(`${adminApi}/test`, {
    method: 'PUT', headers: { cookie: 'PHPSESSID=admin', origin: 'https://roots.seedroutes.org', 'content-type': 'application/json' },
    body: JSON.stringify(filtered),
  })).status, 200);
  const filteredCatalogue = await fetch(`${base}/api/catalogue/test`, { headers: { cookie: 'PHPSESSID=member' } });
  assert.deepEqual((await filteredCatalogue.json()).rows.map(row => row.variety), ['Carotte']);
  assert.equal((await fetch(`${base}/api/assets/test/unsafe`, { headers: { cookie: 'PHPSESSID=member' } })).status, 404);
  assert.equal((await fetch(`${adminApi}/test`, {
    method: 'PUT', headers: { cookie: 'PHPSESSID=admin', origin: 'https://roots.seedroutes.org', 'content-type': 'application/json' },
    body: JSON.stringify({ ...changed, token: 'nouveau-jeton' }),
  })).status, 200);
  await fetch(`${base}/api/catalogue/test`, { headers: { cookie: 'PHPSESSID=member' } });
  assert.equal(directusToken, 'Bearer nouveau-jeton');

  const homonyms = await producers('PHPSESSID=admin', { slug: 'test', firstNamePath: 'first' });
  assert.deepEqual(await homonyms.json(), ['Bob', 'Jean Alice', 'Marie Alice']);
  assert.equal((await fetch(`${adminApi}/test`, {
    method: 'PUT', headers: { cookie: 'PHPSESSID=admin', origin: 'https://roots.seedroutes.org', 'content-type': 'application/json' },
    body: JSON.stringify({
      ...changed, map: { ...changed.map, grower: 'grower', growerFirstName: 'first' },
      singleProducer: true, producerValue: 'Marie Alice',
    }),
  })).status, 200);
  const oneHomonym = await fetch(`${base}/api/catalogue/test`, { headers: { cookie: 'PHPSESSID=member' } });
  assert.deepEqual((await oneHomonym.json()).rows.map(row => row.variety), ['Carotte']);
  app.kill();
  await once(app, 'exit');
  app = start();
  await waitUntilReady();
  assert.ok((await (await fetch(adminApi, { headers: { cookie: 'PHPSESSID=admin' } })).text()).includes('Catalogue modifié'));
  await fetch(`${base}/api/catalogue/test`, { headers: { cookie: 'PHPSESSID=member' } });
  assert.equal(directusToken, 'Bearer nouveau-jeton');
  assert.equal((await fetch(`${adminApi}/test`, {
    method: 'DELETE', headers: { cookie: 'PHPSESSID=admin', origin: 'https://roots.seedroutes.org' },
  })).status, 200);
  const modelApi = `${base}/api/admin/sachet-models`;
  const send = (method, url, cookie, body) => fetch(url, {
    method,
    headers: { cookie, origin: 'https://roots.seedroutes.org', 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  const model = {
    name: 'Sachet', width: 83, height: 145, margins: { top: 3, right: 5, bottom: 5, left: 5 },
    blocks: [{ type: 'text', visible: true, bottom: false, text: '{variete}', size: 16, align: 'center', bold: true, italic: false, uppercase: true, source: 'fixed', src: '' }],
  };
  assert.equal((await send('POST', modelApi, 'PHPSESSID=member', model)).status, 403);
  assert.equal((await send('POST', modelApi, 'PHPSESSID=admin', { ...model, blocks: [{ ...model.blocks[0], src: 'https://evil.example/x.png' }] })).status, 400);
  const createdModel = await send('POST', modelApi, 'PHPSESSID=admin', model);
  assert.equal(createdModel.status, 201);
  const { id } = await createdModel.json();
  assert.equal((await send('PUT', `${modelApi}/${id}`, 'PHPSESSID=admin', { ...model, width: 90 })).status, 200);
  assert.deepEqual((await (await send('GET', modelApi, 'PHPSESSID=admin')).json()).map(item => item.width), [90]);
  assert.match(await (await send('GET', `${base}/admin/sachets`, 'PHPSESSID=admin')).text(), /Coco rose de Vallouise/);
  assert.equal((await send('DELETE', `${modelApi}/${id}`, 'PHPSESSID=admin')).status, 200);
  assert.deepEqual(await (await send('GET', modelApi, 'PHPSESSID=admin')).json(), []);

  const sourceApi = `${base}/api/admin/sachet-sources`;
  const source = { name: 'Impression', api: 'https://directus.example.org', collection: 'lots', token: 'print-token', map: { variete: 'variety' } };
  assert.equal((await send('POST', sourceApi, 'PHPSESSID=member', source)).status, 403);
  assert.equal((await send('GET', sourceApi, 'PHPSESSID=member')).status, 403);
  const createdSource = await send('POST', sourceApi, 'PHPSESSID=admin', source);
  assert.equal(createdSource.status, 201);
  const sourceId = (await createdSource.json()).id;
  assert.ok(!(await (await send('GET', sourceApi, 'PHPSESSID=admin')).text()).includes('print-token'));
  const reuse = { ...source, id: sourceId, token: '' };
  assert.equal((await (await send('POST', `${sourceApi}/scan`, 'PHPSESSID=admin', reuse)).json()).length, 4);
  assert.equal(directusToken, 'Bearer print-token');
  await send('POST', `${sourceApi}/scan`, 'PHPSESSID=admin', { ...reuse, api: 'https://directus.example.org/autre' });
  assert.equal(directusToken, '');
  assert.equal(await (await send('POST', `${sourceApi}/image`, 'PHPSESSID=admin', { ...reuse, file: 'image' })).text(), 'image');
  assert.equal(directusToken, 'Bearer print-token');
  assert.equal((await send('PUT', `${sourceApi}/${sourceId}`, 'PHPSESSID=admin', reuse)).status, 200);
  await send('POST', `${sourceApi}/scan`, 'PHPSESSID=admin', reuse);
  assert.equal(directusToken, 'Bearer print-token');
  assert.equal((await send('DELETE', `${sourceApi}/${sourceId}`, 'PHPSESSID=admin')).status, 200);

  adminMode = 'revoked';
  assert.equal(await checkAdmin('PHPSESSID=admin'), false);
});
